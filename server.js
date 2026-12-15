// Server lokal Photobooth Sawarna — tanpa dependensi, cukup `node server.js`
// HP pengunjung scan QR untuk download hasil:
//  - lewat internet (Cloudflare Tunnel, kalau bin/cloudflared.exe ada & laptop online), atau
//  - lewat Wi-Fi/hotspot yang sama dengan laptop (wifi.json → QR sambung Wi-Fi).
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { exec, spawn } = require('child_process');

const PORT = process.env.PORT || 8080;
const ROOT = path.join(__dirname, 'public');
const OUT = path.join(__dirname, 'hasil');
fs.mkdirSync(OUT, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json',
  '.wasm': 'application/wasm', '.tflite': 'application/octet-stream',
};
// id lama: 6 hex acak, id baru: 16 hex acak (aman walau link bisa dibuka dari internet)
const ID_RE = /^sawarna-[a-z0-9]+-\d{8}-\d{6}-(?:[a-f0-9]{6}|[a-f0-9]{16})$/;
const NO_TUNNEL = process.argv.includes('--no-tunnel') || process.env.TUNNEL === '0';

// Wi-Fi/hotspot laptop untuk QR sambung Wi-Fi (opsional): wifi.json → {"ssid": "...", "password": "..."}
function wifiConfig() {
  try {
    const w = JSON.parse(fs.readFileSync(path.join(__dirname, 'wifi.json'), 'utf8'));
    if (w && typeof w.ssid === 'string' && w.ssid.trim()) return { ssid: w.ssid.trim(), password: String(w.password || '') };
  } catch { /* tidak ada / tidak valid */ }
  return null;
}

// ---- Cloudflare Tunnel (link publik https://xxx.trycloudflare.com) ----
const tunnel = { url: null, status: 'off', proc: null, tries: 0 };
function findCloudflared() {
  const local = path.join(__dirname, 'bin', process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared');
  return fs.existsSync(local) ? local : 'cloudflared'; // fallback: dari PATH
}
function startTunnel() {
  if (NO_TUNNEL) return;
  tunnel.status = 'starting'; tunnel.url = null;
  let proc;
  try {
    proc = spawn(findCloudflared(), ['tunnel', '--no-autoupdate', '--url', `http://localhost:${PORT}`], { windowsHide: true });
  } catch { tunnel.status = 'missing'; return; }
  tunnel.proc = proc;
  const onData = (buf) => {
    const m = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/.exec(buf.toString());
    if (m && !tunnel.url) {
      tunnel.url = m[0]; tunnel.status = 'on'; tunnel.tries = 0;
      console.log(`  🌐 Link internet aktif: ${tunnel.url}  (QR bisa di-scan pakai kuota HP)`);
    }
  };
  proc.stdout.on('data', onData); proc.stderr.on('data', onData);
  proc.on('error', (e) => {
    tunnel.status = e.code === 'ENOENT' ? 'missing' : 'error'; tunnel.url = null;
    if (e.code === 'ENOENT') console.log('  ℹ cloudflared tidak ditemukan → QR hanya lewat Wi-Fi/hotspot. (taruh cloudflared.exe di folder bin/)');
  });
  proc.on('exit', () => {
    if (tunnel.status === 'missing' || shuttingDown) return;
    if (tunnel.url) console.log('  ⚠ Link internet terputus, mencoba lagi…');
    tunnel.url = null; tunnel.status = 'error';
    const wait = Math.min(60, 5 * ++tunnel.tries); // laptop offline? coba terus pelan-pelan
    setTimeout(startTunnel, wait * 1000);
  });
}
let shuttingDown = false;
function shutdown() { shuttingDown = true; try { tunnel.proc && tunnel.proc.kill(); } catch {} process.exit(0); }
process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);

function stamp() {
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

// Alamat IP laptop di jaringan lokal (untuk QR)
function lanAddresses() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family !== 'IPv4' || a.internal) continue;
      if (/vmware|virtualbox|vethernet|hyper-v|wsl|docker|loopback/i.test(name)) continue;
      out.push(a.address);
    }
  }
  const score = (ip) => (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : ip.startsWith('172.') ? 2 : 3);
  return out.sort((a, b) => score(a) - score(b));
}

function readBody(req, limit = 60 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size > limit) { reject(new Error('file terlalu besar')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString()));
    req.on('error', reject);
  });
}
function decodeData(dataUrl, kinds) {
  const m = /^data:image\/(png|jpeg|gif);base64,(.+)$/.exec(dataUrl || '');
  if (!m || !kinds.includes(m[1])) throw new Error('format gambar tidak valid');
  return Buffer.from(m[2], 'base64');
}
function json(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); }

// Halaman download untuk HP
function downloadPage(id) {
  const hasJpg = fs.existsSync(path.join(OUT, id + '.jpg'));
  const hasGif = fs.existsSync(path.join(OUT, id + '.gif'));
  if (!hasJpg && !hasGif) return null;
  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Foto Sawarna</title><style>
@font-face{font-family:Pacifico;src:url(/assets/fonts/pacifico.woff2)}
@font-face{font-family:Poppins;font-weight:700;src:url(/assets/fonts/poppins-700.woff2)}
@font-face{font-family:Poppins;font-weight:400;src:url(/assets/fonts/poppins-400.woff2)}
body{margin:0;font-family:Poppins,sans-serif;background:linear-gradient(180deg,#fbe2b8,#f6c993 25%,#9cc5e6 65%,#3f78b8);min-height:100vh;color:#102a46;text-align:center}
.wrap{max-width:520px;margin:auto;padding:22px 16px 40px}
.logo{width:150px}
h1{font-family:Pacifico;font-weight:400;color:#fff;text-shadow:0 3px 0 #3f78b8;margin:4px 0 14px;font-size:34px}
.tabs{display:flex;gap:8px;justify-content:center;margin-bottom:14px}
.tabs button{font:700 16px Poppins;border:0;border-radius:999px;padding:10px 22px;background:rgba(255,255,255,.7);color:#102a46}
.tabs button.on{background:#e8922f;color:#fff}
.card{background:#fff;border-radius:18px;padding:12px;box-shadow:0 10px 30px rgba(16,42,70,.25)}
.card img{width:100%;border-radius:8px;display:block}
.dl{display:block;margin:14px 0 6px;padding:15px;border-radius:999px;background:#3f78b8;color:#fff;font-weight:700;font-size:18px;text-decoration:none;box-shadow:0 5px 0 #2a5689}
.hint{font-size:13px;opacity:.8;margin:6px 0 0}
[hidden]{display:none!important}
</style></head><body><div class="wrap">
<img class="logo" src="/assets/logo.png" alt="Sawarna"><h1>Foto Kamu!</h1>
${hasJpg && hasGif ? '<div class="tabs"><button class="on" data-t="jpg">📸 Gambar</button><button data-t="gif">🎞 GIF</button></div>' : ''}
${hasJpg ? `<div class="pane" id="p-jpg"><div class="card"><img src="/hasil/${id}.jpg" alt="Foto"></div><a class="dl" href="/hasil/${id}.jpg?dl=1" download>⬇ Download Gambar</a></div>` : ''}
${hasGif ? `<div class="pane" id="p-gif" ${hasJpg ? 'hidden' : ''}><div class="card"><img src="/hasil/${id}.gif" alt="GIF"></div><a class="dl" href="/hasil/${id}.gif?dl=1" download>⬇ Download GIF</a></div>` : ''}
<p class="hint">Kalau tombol download tidak jalan, tekan lama gambarnya lalu pilih "Simpan gambar".</p>
<p class="hint">Terima kasih sudah mampir ke Pantai Sawarna 🌊</p>
</div><script>
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('.pane').forEach(p=>p.hidden=p.id!=='p-'+b.dataset.t)});
</script></body></html>`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let p;
  try { p = decodeURIComponent(url.pathname); } catch { res.writeHead(400); return res.end(); }

  // Dari internet (lewat tunnel) hanya boleh buka halaman download & file pendukungnya.
  // Aplikasi photobooth & API simpan tetap khusus laptop/jaringan lokal.
  if (req.headers['cf-connecting-ip'] || req.headers['cf-ray']) {
    const ok = req.method === 'GET' && (p.startsWith('/d/') || p.startsWith('/hasil/') || p.startsWith('/assets/') || p === '/favicon.ico');
    if (!ok) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Tidak ditemukan'); }
  }

  // Alamat untuk QR
  if (req.method === 'GET' && p === '/api/info') {
    const ips = lanAddresses();
    const lan = ips[0] ? `http://${ips[0]}:${PORT}` : null;
    return json(res, 200, {
      port: PORT, ips, lan, tunnel: tunnel.url, tunnelStatus: tunnel.status,
      base: tunnel.url || lan, wifi: wifiConfig(),
    });
  }

  // Simpan satu sesi (gambar + GIF) → id untuk QR
  if (req.method === 'POST' && p === '/api/session') {
    try {
      const body = JSON.parse(await readBody(req));
      if (!body.image && !body.gif) throw new Error('tidak ada file');
      const tpl = String(body.template || 'foto').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || 'foto';
      const id = `sawarna-${tpl}-${stamp()}-${crypto.randomBytes(8).toString('hex')}`;
      if (body.image) fs.writeFileSync(path.join(OUT, id + '.jpg'), decodeData(body.image, ['jpeg']));
      if (body.gif) fs.writeFileSync(path.join(OUT, id + '.gif'), decodeData(body.gif, ['gif']));
      console.log('Tersimpan:', id, body.gif ? '(+GIF)' : '');
      return json(res, 200, { ok: true, id, path: '/d/' + id });
    } catch (e) { return json(res, 400, { ok: false, error: e.message }); }
  }

  // Halaman download
  if (req.method === 'GET' && p.startsWith('/d/')) {
    const id = p.slice(3);
    const html = ID_RE.test(id) ? downloadPage(id) : null;
    if (!html) { res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end('<h2 style="font-family:sans-serif;text-align:center">Foto tidak ditemukan 😢</h2>'); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(html);
  }

  // File hasil (hanya nama file sesi yang valid)
  if (req.method === 'GET' && p.startsWith('/hasil/')) {
    const name = p.slice(7), m = /^(.+)\.(jpg|gif)$/.exec(name);
    if (!m || !ID_RE.test(m[1])) { res.writeHead(404); return res.end(); }
    return fs.readFile(path.join(OUT, name), (err, data) => {
      if (err) { res.writeHead(404); return res.end(); }
      const h = { 'Content-Type': MIME['.' + m[2]] };
      if (url.searchParams.has('dl')) h['Content-Disposition'] = `attachment; filename="${name}"`;
      res.writeHead(200, h); res.end(data);
    });
  }

  // File statis aplikasi
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const url = `http://localhost:${PORT}`;
  console.log(`\n  Photobooth Sawarna jalan di ${url}`);
  const ips = lanAddresses();
  if (ips.length) console.log(`  Untuk HP (Wi-Fi/hotspot yang sama): http://${ips[0]}:${PORT}`);
  else console.log('  ⚠ Laptop belum terhubung Wi-Fi/hotspot.');
  const w = wifiConfig();
  if (w) console.log(`  📶 QR Wi-Fi: ${w.ssid}`);
  if (NO_TUNNEL) console.log('  ℹ Link internet dimatikan (--no-tunnel).');
  else console.log('  🌐 Menyiapkan link internet (Cloudflare Tunnel)…');
  console.log(`  Hasil foto disimpan di: ${OUT}\n  Tekan Ctrl+C untuk berhenti.\n`);
  if (process.argv.includes('--open')) exec(`start "" "${url}"`);
  startTunnel();
});
