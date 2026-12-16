// =========================== PHOTOBOOTH SAWARNA ===========================
const $ = (s) => document.querySelector(s);
const state = {
  tpl: null, photos: [], bursts: [], cur: 0, busy: false, auto: false,
  stream: null, renderer: null, stickers: [], sel: null,
  qrMode: localStorage.getItem('qrMode') || 'net',
};
const video = document.createElement('video');
video.muted = true; video.playsInline = true;

// ------------------------------ util ------------------------------
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'scr-' + id));
  state.screen = id;
  if (id === 'capture' || id === 'home') Clip.reset(); // rekaman lama tidak terbawa ke sesi lain
  if (id === 'capture') requestAnimationFrame(layoutGuide);
  if (id === 'result') requestAnimationFrame(layoutStickers);
}
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), ms);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function loadImg(src) { return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }

// Suara (dibuat langsung, tanpa file)
let actx;
function beep(freq = 880, dur = 0.12, vol = 0.2) {
  try {
    actx = actx || new AudioContext();
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = freq; o.type = 'sine'; g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
  } catch (e) { /* abaikan */ }
}
function shutter() {
  try {
    actx = actx || new AudioContext();
    const len = actx.sampleRate * 0.18, b = actx.createBuffer(1, len, actx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const s = actx.createBufferSource(), g = actx.createGain(); g.gain.value = 0.5;
    s.buffer = b; s.connect(g).connect(actx.destination); s.start();
  } catch (e) { /* abaikan */ }
}

// ------------------------------ init ------------------------------
async function init() {
  const [logo, logoWhite, logoBadge] = await Promise.all(['assets/logo.png', 'assets/logo-white.png', 'assets/logo-badge.png'].map(loadImg));
  Object.assign(ASSETS, { logo, logoWhite, logoBadge });
  const fonts = ['Pacifico', 'Abril Fatface', 'Anton', 'Bebas Neue', 'Archivo Black', 'Special Elite', 'Lobster', 'DM Serif Display'];
  await Promise.all([
    ...fonts.map((f) => document.fonts.load(`40px "${f}"`)),
    document.fonts.load('40px "Playfair Display"'), document.fonts.load('italic 900 40px "Playfair Display"'),
    document.fonts.load('400 40px Poppins'), document.fonts.load('700 40px Poppins'),
  ]).catch(() => {});

  // grid template
  const grid = $('#tpl-grid');
  for (const t of TEMPLATES) {
    const card = document.createElement('div'); card.className = 'tpl';
    const cv = document.createElement('canvas');
    renderTemplate(t, cv, [], 0.3);
    card.append(cv);
    card.insertAdjacentHTML('beforeend', `<b>${t.name}</b><small>${t.desc}</small>`);
    card.onclick = () => chooseTemplate(t);
    grid.append(card);
  }

  // chip efek & filter
  const chips = (el, list, key) => {
    for (const f of list) {
      const b = document.createElement('button'); b.className = 'chip' + (f.id === 0 ? ' on' : ''); b.textContent = f.name;
      b.onclick = () => { el.querySelectorAll('.chip').forEach((c) => c.classList.remove('on')); b.classList.add('on'); if (state.renderer) state.renderer[key] = f.id; };
      el.append(b);
    }
  };
  chips($('#fx-list'), EFFECTS, 'fx');
  chips($('#flt-list'), FILTERS, 'flt');

  // daftar stiker
  const sl = $('#sticker-list');
  STICKERS.forEach((st) => {
    st.canvas = stickerCanvas(st);
    const b = document.createElement('button');
    if (st.emoji) b.textContent = st.emoji; else { const c = stickerCanvas(st, 68); b.append(c); }
    b.onclick = () => addSticker(st);
    sl.append(b);
  });

  buildBackgrounds();

  try { state.renderer = new FxRenderer($('#gl')); state.renderer.setSource(video); }
  catch (e) { toast('WebGL tidak tersedia: ' + e.message, 6000); }
  loop();
}

// ------------------------------ kamera ------------------------------
async function startCamera(deviceId) {
  if (state.stream) state.stream.getTracks().forEach((t) => t.stop());
  $('#cam-error').hidden = true;
  try {
    const constraints = { audio: false, video: { width: { ideal: 1920 }, height: { ideal: 1080 } } };
    if (deviceId) constraints.video.deviceId = { exact: deviceId };
    state.stream = await navigator.mediaDevices.getUserMedia(constraints);
    video.srcObject = state.stream;
    await video.play();
    await listCameras();
    video.addEventListener('loadedmetadata', layoutGuide, { once: true });
    setTimeout(layoutGuide, 300);
  } catch (e) {
    console.error(e);
    $('#cam-error').hidden = false;
  }
}
async function listCameras() {
  const sel = $('#sel-camera');
  const devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
  const curId = state.stream?.getVideoTracks()[0]?.getSettings().deviceId;
  sel.innerHTML = '';
  devs.forEach((d, k) => {
    const o = document.createElement('option'); o.value = d.deviceId; o.textContent = '📷 ' + (d.label || 'Kamera ' + (k + 1));
    if (d.deviceId === curId) o.selected = true; sel.append(o);
  });
}
$('#sel-camera').onchange = (e) => { localStorage.setItem('cam', e.target.value); startCamera(e.target.value); };
$('#btn-retry-cam').onclick = () => startCamera(localStorage.getItem('cam') || undefined);
$('#chk-mirror').onchange = (e) => { if (state.renderer) state.renderer.mirror = e.target.checked; };

function loop() {
  if (state.screen === 'capture' && state.renderer) {
    if (state.renderer.bgmode && Seg.seg && video.readyState >= 2) {
      try { const m = Seg.run(video); if (m) state.renderer.setMask(m.data, m.w, m.h); } catch (e) { console.error(e); }
    }
    state.renderer.render();
    Clip.tick(state.renderer);
  }
  requestAnimationFrame(loop);
}

// ------------------------------ background ------------------------------
function buildBackgrounds() {
  const list = $('#bg-list');
  BACKGROUNDS.forEach((bg) => {
    const b = document.createElement('button'); b.className = 'bg-item' + (bg.id === 'none' ? ' on' : ''); b.title = bg.name;
    if (bg.draw) { const c = renderBackground(bg, 160, 90); b.append(c); }
    else b.insertAdjacentHTML('beforeend', `<div class="ico">${{ none: '🚫', blur: '💧', upload: '📁' }[bg.id]}</div>`);
    b.insertAdjacentHTML('beforeend', `<span>${bg.name}</span>`);
    b.onclick = () => (bg.id === 'upload' ? $('#bg-file').click() : selectBackground(bg, b));
    bg.btn = b; list.append(b);
  });
  $('#bg-file').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const url = URL.createObjectURL(f), img = await loadImg(url);
    e.target.value = '';
    if (!img) return toast('Gambar tidak bisa dibuka');
    const up = BACKGROUNDS.find((b) => b.id === 'upload'); up.img = img;
    const ico = up.btn.querySelector('.ico, canvas'); const c = renderBackground(up, 160, 90, img); ico.replaceWith(c);
    selectBackground(up, up.btn);
  };
}

async function selectBackground(bg, btn) {
  const r = state.renderer; if (!r) return;
  document.querySelectorAll('.bg-item').forEach((x) => x.classList.toggle('on', x === btn));
  state.bg = bg;
  if (bg.id === 'none') { r.setBackground(0); $('#bg-status').textContent = ''; return; }
  if (!Seg.seg) {
    $('#bg-status').textContent = '⏳ memuat AI…';
    try { await Seg.load(); } catch (e) {
      console.error(e); $('#bg-status').textContent = '⚠ gagal'; toast('AI pemisah background gagal dimuat'); return;
    }
    if (state.bg !== bg) return; // pengguna sudah ganti pilihan
  }
  $('#bg-status').textContent = '';
  r.resetMask();
  if (bg.id === 'blur') r.setBackground(2);
  else {
    const w = video.videoWidth || 1280, h = video.videoHeight || 720;
    r.setBackground(1, renderBackground(bg, w, h, bg.img));
  }
}
// gambar latar ikut menyesuaikan rasio kamera bila kamera berganti
video.addEventListener('resize', () => { if (state.bg && state.bg.id !== 'none' && state.bg.id !== 'blur' && Seg.seg) state.renderer.setBackground(1, renderBackground(state.bg, video.videoWidth, video.videoHeight, state.bg.img)); });

// Kotak panduan sesuai rasio slot foto yang sedang diambil
function curSlot() { return state.tpl?.slots.find((s) => s.i === state.cur); }
function layoutGuide() {
  const g = $('#guide'), cv = $('#gl'), s = curSlot();
  if (!s || !cv.width) { g.style.display = 'none'; return; }
  const r = cv.getBoundingClientRect(), pr = cv.parentElement.getBoundingClientRect();
  const bw = 6, iw = r.width - bw * 2, ih = r.height - bw * 2;
  const sr = s.w / s.h; let w = iw, h = ih;
  if (iw / ih > sr) w = ih * sr; else h = iw / sr;
  Object.assign(g.style, { display: 'block', width: w + 'px', height: h + 'px', left: (r.left - pr.left + bw + (iw - w) / 2) + 'px', top: (r.top - pr.top + bw + (ih - h) / 2) + 'px' });
}
window.addEventListener('resize', () => { layoutGuide(); layoutStickers(); });

// ------------------------------ alur ------------------------------
function chooseTemplate(t) {
  state.tpl = t; state.photos = new Array(t.count).fill(null); state.bursts = []; state.cur = 0;
  show('capture'); updateShots();
  if (!state.stream) startCamera(localStorage.getItem('cam') || undefined);
}

function updateShots() {
  const n = state.tpl.count, box = $('#shots'); box.innerHTML = '';
  box.style.gridTemplateColumns = `repeat(${Math.min(n, 4)}, 1fr)`;
  for (let k = 0; k < n; k++) {
    const d = document.createElement('div'); d.className = 'shot' + (k === state.cur ? ' cur' : '');
    if (state.photos[k]) { const im = new Image(); im.src = state.photos[k].toDataURL('image/jpeg', 0.6); d.append(im); d.insertAdjacentHTML('beforeend', '<span class="redo">↻ ulang</span>'); }
    else d.textContent = k + 1;
    d.onclick = () => { if (state.busy) return; state.cur = k; updateShots(); layoutGuide(); };
    box.append(d);
  }
  const done = state.photos.filter(Boolean).length;
  $('#cap-title').textContent = `Foto ${Math.min(state.cur + 1, n)} / ${n}`;
  $('#btn-shoot').textContent = done === n ? '✔ Lihat Hasil' : '● Jepret';
}

async function countdown(sec, onLast) {
  const el = $('#countdown');
  for (let k = sec; k > 0; k--) {
    el.textContent = k; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    beep(k === 1 ? 1320 : 880);
    if (k === 1 && onLast) onLast();
    await sleep(1000);
  }
  el.textContent = '';
}

async function shootOne() {
  if (!state.renderer || !video.videoWidth) { toast('Kamera belum siap'); return false; }
  // rekaman 5 detik terakhir sebelum jepret dipakai untuk GIF
  $('#rec').hidden = false;
  await countdown(+$('#sel-timer').value);
  shutter();
  const snap = state.renderer.snapshot();
  let frames = null;
  try { frames = Clip.take(); } catch (e) { console.error(e); }
  $('#rec').hidden = true;
  const f = $('#flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  state.photos[state.cur] = snap;
  state.bursts[state.cur] = frames;
  const next = state.photos.findIndex((p) => !p);
  if (next >= 0) state.cur = next;
  updateShots(); layoutGuide();
  return next < 0;
}

async function onShoot(all = false) {
  if (state.busy) return;
  if (state.photos.every(Boolean) && !all) return goResult();
  state.busy = true; $('#btn-shoot').disabled = $('#btn-auto').disabled = true;
  try {
    let finished = false;
    do { finished = await shootOne(); if (!finished && all) await sleep(900); } while (all && !finished);
    if (finished) { await sleep(700); goResult(); }
  } finally {
    state.busy = false; $('#btn-shoot').disabled = $('#btn-auto').disabled = false;
  }
}
$('#btn-shoot').onclick = () => onShoot(false);
$('#btn-auto').onclick = () => { if (state.photos.every(Boolean)) state.photos.fill(null), state.bursts = [], state.cur = 0, updateShots(); onShoot(true); };
$('#btn-cap-back').onclick = () => { if (!state.busy) show('template'); };

// ------------------------------ hasil ------------------------------
function goResult() {
  state.stickers.forEach((s) => s.el.remove()); state.stickers = []; state.sel = null;
  renderTemplate(state.tpl, $('#res'), state.photos, 1);
  $('#save-msg').textContent = '';
  state.saved = null;
  show('result');
  makeGif();
}
$('#btn-res-back').onclick = () => { state.cur = 0; state.photos.fill(null); state.bursts = []; updateShots(); show('capture'); };

// GIF rekaman dibuat di latar belakang saat layar hasil tampil
// GIF memakai frame template yang sama dengan foto (plus stiker)
const stickerSig = () => JSON.stringify(state.stickers.map((s) => [s.x, s.y, s.size, s.rot, STICKERS.indexOf(s.st)]));
function drawStickers(ctx, list = state.stickers) {
  for (const s of list) {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot * Math.PI / 180);
    ctx.drawImage(s.st.canvas, -s.size / 2, -s.size / 2, s.size, s.size); ctx.restore();
  }
}
async function makeGif() {
  const job = (state.gifJob = { sig: stickerSig() });
  const stk = state.stickers.map((x) => ({ ...x }));
  if (state.gifUrl) URL.revokeObjectURL(state.gifUrl);
  state.gifBlob = state.gifUrl = null;
  $('#gif-thumb').removeAttribute('src'); $('#btn-download-gif').disabled = true;
  const st = $('#gif-status'); st.textContent = 'Membuat GIF… 0%';
  try {
    const blob = await Clip.encode(state.tpl, state.bursts, state.photos, (ctx) => drawStickers(ctx, stk), (p) => { if (state.gifJob === job) st.textContent = `Membuat GIF… ${Math.round(p * 100)}%`; });
    if (state.gifJob !== job) return;
    state.gifBlob = blob; state.gifUrl = URL.createObjectURL(blob);
    $('#gif-thumb').src = state.gifUrl; $('#btn-download-gif').disabled = false;
    st.textContent = `GIF siap ✓ (${(blob.size / 1048576).toFixed(1)} MB)`;
  } catch (e) {
    console.error(e); if (state.gifJob === job) st.textContent = '⚠ GIF gagal dibuat';
  } finally { if (state.gifJob === job) job.done = true; }
}
async function waitGif() { const j = state.gifJob; while (j && !j.done) await sleep(150); }
// pastikan GIF sesuai stiker terbaru
async function ensureGif() {
  if (!state.gifJob || state.gifJob.sig !== stickerSig()) makeGif();
  let j; do { j = state.gifJob; await waitGif(); } while (j !== state.gifJob);
}
// buat ulang GIF otomatis setelah stiker berhenti diubah
let gifTimer;
function scheduleGif() {
  clearTimeout(gifTimer);
  gifTimer = setTimeout(() => { if (state.screen === 'result' && state.gifJob && state.gifJob.sig !== stickerSig()) makeGif(); }, 1200);
}

function layoutStickers() {
  const cv = $('#res'), layer = $('#sticker-layer'); if (!state.tpl || !cv.width) return;
  const r = cv.getBoundingClientRect(), pr = cv.parentElement.getBoundingClientRect();
  Object.assign(layer.style, { left: r.left - pr.left + 'px', top: r.top - pr.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  const k = r.width / state.tpl.w;
  for (const s of state.stickers) {
    Object.assign(s.el.style, { left: (s.x - s.size / 2) * k + 'px', top: (s.y - s.size / 2) * k + 'px', width: s.size * k + 'px', height: s.size * k + 'px', transform: `rotate(${s.rot}deg)` });
    s.el.classList.toggle('sel', s === state.sel);
  }
  if (state.screen === 'result') scheduleGif();
}

function addSticker(st) {
  if (!state.tpl) return;
  const el = document.createElement('div'); el.className = 'stk';
  const im = new Image(); im.src = st.canvas.toDataURL(); el.append(im);
  const s = { st, el, x: state.tpl.w / 2 + (Math.random() - 0.5) * 200, y: state.tpl.h / 2 + (Math.random() - 0.5) * 200, size: 240, rot: (Math.random() - 0.5) * 20 };
  state.stickers.push(s); state.sel = s;
  $('#sticker-layer').append(el);
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault(); state.sel = s; layoutStickers();
    el.setPointerCapture(e.pointerId);
    const k = $('#res').getBoundingClientRect().width / state.tpl.w, sx = e.clientX, sy = e.clientY, ox = s.x, oy = s.y;
    const mv = (ev) => { s.x = ox + (ev.clientX - sx) / k; s.y = oy + (ev.clientY - sy) / k; layoutStickers(); };
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
  });
  el.addEventListener('wheel', (e) => { e.preventDefault(); s.size = Math.max(60, Math.min(900, s.size * (e.deltaY < 0 ? 1.08 : 0.92))); layoutStickers(); }, { passive: false });
  el.addEventListener('dblclick', () => removeSticker(s));
  layoutStickers();
}
function removeSticker(s) { s.el.remove(); state.stickers = state.stickers.filter((x) => x !== s); if (state.sel === s) state.sel = null; layoutStickers(); }
$('#st-plus').onclick = () => { if (state.sel) { state.sel.size = Math.min(900, state.sel.size * 1.15); layoutStickers(); } };
$('#st-minus').onclick = () => { if (state.sel) { state.sel.size = Math.max(60, state.sel.size / 1.15); layoutStickers(); } };
$('#st-rot').onclick = () => { if (state.sel) { state.sel.rot += 15; layoutStickers(); } };
$('#st-del').onclick = () => { if (state.sel) removeSticker(state.sel); };

function finalImage() {
  const src = $('#res'), out = document.createElement('canvas');
  out.width = src.width; out.height = src.height;
  const ctx = out.getContext('2d'); ctx.drawImage(src, 0, 0);
  drawStickers(ctx);
  return out.toDataURL('image/jpeg', 0.95);
}
function stamp() { return new Date().toISOString().slice(0, 19).replace(/[:T-]/g, ''); }
function downloadUrl(href, name) { const a = document.createElement('a'); a.href = href; a.download = name; a.click(); }
const blobToDataUrl = (b) => new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });

$('#btn-download').onclick = () => downloadUrl(finalImage(), `sawarna-${state.tpl.id}-${stamp()}.jpg`);
$('#btn-download-gif').onclick = async () => { await ensureGif(); if (state.gifUrl) downloadUrl(state.gifUrl, `sawarna-${state.tpl.id}-gif-${stamp()}.gif`); };

// Simpan gambar + GIF ke laptop (folder hasil) lalu tampilkan QR
async function saveSession() {
  const sig = stickerSig();
  if (state.saved && state.saved.sig === sig) return state.saved;
  $('#qr-wait-msg').textContent = 'Menunggu GIF selesai…';
  await ensureGif();
  $('#qr-wait-msg').textContent = 'Menyimpan foto…';
  const body = { template: state.tpl.id, image: finalImage(), gif: state.gifBlob ? await blobToDataUrl(state.gifBlob) : null };
  const r = await fetch('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  let j = null; try { j = await r.json(); } catch { /* bukan server photobooth */ }
  if (!j) throw new Error('server photobooth tidak ditemukan');
  if (!j.ok) throw new Error(j.error);
  state.saved = { sig, ...j };
  return state.saved;
}

function drawQR(cv, text) {
  const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
  const n = qr.getModuleCount(), cell = 10, pad = 4 * cell;
  cv.width = cv.height = n * cell + pad * 2;
  const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#102a46';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) x.fillRect(pad + c * cell, pad + r * cell, cell, cell);
}
// Format standar QR Wi-Fi (dibaca kamera Android & iPhone)
const wifiEsc = (v) => v.replace(/([\;,:"])/g, '\\$1');
const wifiText = (w) => w.password ? `WIFI:T:WPA;S:${wifiEsc(w.ssid)};P:${wifiEsc(w.password)};;` : `WIFI:T:nopass;S:${wifiEsc(w.ssid)};;`;
const escHtml = (v) => v.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let qrCtx = null; // { saved, info }
function renderQR() {
  const { saved, info } = qrCtx;
  const hasNet = !!info.tunnel, mode = hasNet && state.qrMode !== 'wifi' ? 'net' : 'wifi';
  $('#qr-mode').hidden = !hasNet;
  document.querySelectorAll('#qr-mode button').forEach((b) => b.classList.toggle('on', b.dataset.m === mode));
  const warn = (t) => { $('#qr-warn').hidden = !t; $('#qr-warn').textContent = t || ''; };

  let base, wifi = null;
  if (mode === 'net') {
    base = info.tunnel;
    $('#qr-hint').innerHTML = 'Scan pakai kamera HP, <b>pakai kuota/internet apa saja</b>. Di HP ada pilihan <b>Gambar</b> atau <b>GIF</b>.';
    warn('');
  } else {
    base = info.lan || location.origin; wifi = info.wifi;
    $('#qr-hint').innerHTML = wifi
      ? 'Tanpa internet: <b>scan QR 1</b> untuk sambung ke Wi-Fi laptop, lalu <b>scan QR 2</b> untuk download.'
      : 'HP harus tersambung ke <b>Wi-Fi/hotspot yang sama</b> dengan laptop. Di HP ada pilihan <b>Gambar</b> atau <b>GIF</b>.';
    if (!info.lan) warn('⚠ Laptop belum terhubung Wi-Fi/hotspot. Sambungkan laptop & HP ke jaringan yang sama, lalu buka QR lagi.');
    else if (!hasNet && info.tunnelStatus === 'starting') warn('ℹ Link internet sedang disiapkan… tutup lalu buka QR lagi sebentar lagi.');
    else warn('');
  }
  const url = base + saved.path;
  $('#qr-wifi').hidden = !wifi;
  $('.qr-box').classList.toggle('two', !!wifi);
  if (wifi) {
    drawQR($('#qr-canvas-wifi'), wifiText(wifi));
    $('#qr-wifi-cap').innerHTML = `1. Sambung Wi-Fi <b>${escHtml(wifi.ssid)}</b>` + (wifi.password ? `<small>Password: ${escHtml(wifi.password)}</small>` : '');
    $('#qr-dl-cap').innerHTML = '2. Download foto &amp; GIF';
  } else $('#qr-dl-cap').innerHTML = '';
  drawQR($('#qr-canvas'), url);
  $('#qr-url').textContent = url;
}

async function showQR() {
  const m = $('#qr-modal');
  m.hidden = false; $('#qr-codes').hidden = true; $('#qr-mode').hidden = true; $('#qr-wait').hidden = false;
  $('#qr-url').textContent = ''; $('#qr-warn').hidden = true; $('.qr-box').classList.remove('two');
  try {
    const saved = await saveSession();
    let info = {};
    try { info = await (await fetch('/api/info')).json(); } catch (e) { /* abaikan */ }
    qrCtx = { saved, info };
    renderQR();
    $('#qr-wait').hidden = true; $('#qr-codes').hidden = false;
    $('#save-msg').textContent = '✅ Tersimpan di folder hasil/ (' + saved.id + ')';
  } catch (e) {
    console.error(e); $('#qr-wait').hidden = true; $('#qr-warn').hidden = false;
    $('#qr-warn').textContent = '⚠ Gagal menyimpan: ' + e.message + '. QR hanya bisa dipakai kalau start.bat di laptop sedang jalan (jendela hitamnya jangan ditutup), lalu buka http://localhost:8080.';
  }
}
document.querySelectorAll('#qr-mode button').forEach((b) => b.onclick = () => {
  state.qrMode = b.dataset.m; localStorage.setItem('qrMode', b.dataset.m); if (qrCtx) renderQR();
});
$('#btn-qr').onclick = showQR;
$('#btn-qr-close').onclick = () => { $('#qr-modal').hidden = true; };
$('#btn-print').onclick = () => {
  const img = $('#print-img'), landscape = state.tpl.w > state.tpl.h;
  let st = document.getElementById('page-style');
  if (!st) { st = document.createElement('style'); st.id = 'page-style'; document.head.append(st); }
  st.textContent = `@media print { @page { size: ${landscape ? '6in 4in' : '4in 6in'}; margin: 0; } }`;
  img.onload = () => window.print(); img.src = finalImage();
};
$('#btn-done').onclick = () => { state.photos = []; state.bursts = []; state.gifJob = null; $('#qr-modal').hidden = true; show('home'); };

// ------------------------------ navigasi ------------------------------
$('#btn-start').onclick = () => show('template');
document.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => show(b.dataset.go)));
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'SELECT' || e.repeat) return;
  if (e.code === 'Space' || e.code === 'Enter') {
    if (state.screen === 'home') { e.preventDefault(); show('template'); }
    else if (state.screen === 'capture') { e.preventDefault(); onShoot(false); }
  }
  if (e.code === 'Escape') $('#qr-modal').hidden = true;
  if (e.code === 'Delete' && state.screen === 'result' && state.sel) removeSticker(state.sel);
});

// QR butuh server laptop (start.bat). Di hosting statis (mis. Cloudflare Pages) sembunyikan tombolnya.
fetch('/api/info').then((r) => r.json()).then((j) => { if (!j || !('base' in j)) throw 0; })
  .catch(() => { $('#btn-qr').hidden = true; $('#qr-off').hidden = false; });

state.screen = 'home';
init();
