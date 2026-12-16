// =====================================================================
//  TEMPLATE FRAME PHOTOBOOTH SAWARNA
//  Semua frame digambar dengan canvas (tanpa file gambar), ukuran cetak
//  4R / 4x6 inci @300dpi = 1200 x 1800 px (atau 1800 x 1200 landscape).
//  Ubah teks acara di objek EVENT di bawah ini.
// =====================================================================
const EVENT = {
  group: 'KKN Desa Sawarna',
  handle: '@kkn.sawarna',
  year: new Date().getFullYear(),
  date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
  dateShort: (() => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}`; })(),
};

const ASSETS = {}; // diisi app.js: logo, logoWhite, logoBadge

const C = {
  ocean: '#3f78b8', navy: '#102a46', sun: '#e8922f', sand: '#f3dcb0', foam: '#eaf3fb',
  red: '#c2412d', cream: '#f8f3e7',
};

// ----------------------------- HELPER GAMBAR -----------------------------
const H = {
  rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  },
  fillRR(ctx, x, y, w, h, r, fill, stroke, lw) {
    H.rr(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
  },
  // Teks serbaguna: o = {font, color, align, base, stroke, sw, shadow:[dx,dy,color], maxW, ls}
  text(ctx, s, x, y, o = {}) {
    ctx.save();
    let font = o.font || '700 40px Poppins';
    ctx.font = font;
    if (o.ls) ctx.letterSpacing = o.ls + 'px';
    if (o.maxW) {
      const w = ctx.measureText(s).width;
      if (w > o.maxW) {
        const m = /(\d+(?:\.\d+)?)px/.exec(font);
        font = font.replace(m[0], (parseFloat(m[1]) * o.maxW / w).toFixed(1) + 'px');
        ctx.font = font;
      }
    }
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.base || 'alphabetic';
    ctx.lineJoin = 'round';
    if (o.shadow) {
      ctx.fillStyle = o.shadow[2];
      if (o.stroke) { ctx.strokeStyle = o.shadow[2]; ctx.lineWidth = o.sw * 2; ctx.strokeText(s, x + o.shadow[0], y + o.shadow[1]); }
      ctx.fillText(s, x + o.shadow[0], y + o.shadow[1]);
    }
    if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = (o.sw || 4) * 2; ctx.strokeText(s, x, y); }
    ctx.fillStyle = o.color || '#000';
    ctx.fillText(s, x, y);
    ctx.restore();
  },
  // Paragraf dibungkus otomatis
  para(ctx, s, x, y, w, lh, font, color, maxLines = 99) {
    ctx.save(); ctx.font = font; ctx.fillStyle = color; ctx.textBaseline = 'top';
    const words = s.split(' '); let line = '', n = 0;
    for (const wd of words) {
      const t = line ? line + ' ' + wd : wd;
      if (ctx.measureText(t).width > w && line) {
        ctx.fillText(line, x, y); y += lh; line = wd; if (++n >= maxLines) { ctx.restore(); return y; }
      } else line = t;
    }
    if (line) { ctx.fillText(line, x, y); y += lh; }
    ctx.restore(); return y;
  },
  rot(ctx, cx, cy, deg, fn) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(deg * Math.PI / 180); fn(); ctx.restore(); },
  shadow(ctx, blur, dy, color = 'rgba(0,0,0,.35)') { ctx.shadowColor = color; ctx.shadowBlur = blur; ctx.shadowOffsetY = dy; ctx.shadowOffsetX = 0; },
  noShadow(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; },

  // Matahari
  sun(ctx, x, y, r, color = C.sun, glow = true) {
    ctx.save();
    if (glow) {
      const g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.8);
      g.addColorStop(0, 'rgba(255,200,120,.55)'); g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, 7); ctx.fill();
    }
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.restore();
  },
  // Gelombang laut berlapis (isi dari garis gelombang ke bawah)
  waves(ctx, x, y, w, h, amp, len, color, phase = 0) {
    ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y + h);
    for (let i = 0; i <= w; i += 6) ctx.lineTo(x + i, y + Math.sin((i / len) * Math.PI * 2 + phase) * amp);
    ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill(); ctx.restore();
  },
  // Garis buih ombak
  foamLine(ctx, x, y, w, amp, len, color, lw, phase = 0) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i <= w; i += 6) { const yy = y + Math.sin((i / len) * Math.PI * 2 + phase) * amp; i ? ctx.lineTo(x + i, yy) : ctx.moveTo(x + i, yy); }
    ctx.stroke(); ctx.restore();
  },
  // Ombak bergulung seperti logo
  curlWave(ctx, x, y, s, color = C.ocean, foam = '#fff') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 100, s / 100);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-60, 40); ctx.bezierCurveTo(-20, 30, 10, 10, 18, -25);
    ctx.bezierCurveTo(25, -60, 0, -75, -15, -60); ctx.bezierCurveTo(-28, -48, -18, -28, -4, -34);
    ctx.bezierCurveTo(4, -38, 6, -48, -2, -52); ctx.bezierCurveTo(30, -55, 52, -20, 40, 10);
    ctx.bezierCurveTo(32, 30, 10, 42, -60, 40); ctx.fill();
    ctx.strokeStyle = foam; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-50, 30); ctx.bezierCurveTo(-10, 24, 18, 6, 26, -20); ctx.stroke();
    ctx.restore();
  },
  // Siluet Tanjung Layar (dua batu karang ikon Sawarna). x = kiri, by = dasar, s = lebar
  tanjung(ctx, x, by, s, color = C.navy) {
    const A = [[0, 0], [0.04, -0.3], [0.09, -0.62], [0.14, -0.86], [0.2, -0.98], [0.26, -1], [0.3, -0.9], [0.31, -0.72], [0.35, -0.6], [0.38, -0.42], [0.43, -0.2], [0.47, 0]];
    const B = [[0.5, 0], [0.53, -0.3], [0.57, -0.5], [0.62, -0.68], [0.68, -0.74], [0.73, -0.7], [0.76, -0.58], [0.8, -0.44], [0.86, -0.32], [0.93, -0.16], [1, 0]];
    const draw = (pts) => {
      ctx.beginPath(); ctx.moveTo(x + pts[0][0] * s, by);
      for (let i = 1; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, bY] = pts[i + 1];
        ctx.quadraticCurveTo(x + ax * s, by + ay * s, x + (ax + bx) / 2 * s, by + (ay + bY) / 2 * s);
      }
      ctx.lineTo(x + pts[pts.length - 1][0] * s, by); ctx.closePath(); ctx.fill();
    };
    ctx.save(); ctx.fillStyle = color; draw(A); draw(B);
    ctx.beginPath(); ctx.ellipse(x + s * 0.48, by, s * 0.55, s * 0.05, 0, Math.PI, 0); ctx.fill();
    ctx.restore();
  },
  // Pohon kelapa
  palm(ctx, x, y, s, color = C.navy, lean = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(lean * s / 100, s / 100);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineCap = 'round';
    ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -80, 40, -150); ctx.stroke();
    for (let i = 0; i < 9; i++) { // ruas batang
      const t = i / 9, px = 10 * 2 * t * (1 - t) + 40 * t * t, py = -80 * 2 * t * (1 - t) - 150 * t * t;
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.moveTo(px - 5, py); ctx.lineTo(px + 5, py - 3); ctx.stroke();
    }
    ctx.strokeStyle = color;
    const top = [40, -150];
    const leaves = [[-95, -150, -60], [-70, -110, -30], [-30, -95, 10], [95, -140, 60], [105, -95, 40], [60, -70, 30], [10, -205, -40]];
    for (const [lx, ly, bend] of leaves) {
      ctx.beginPath(); ctx.moveTo(top[0], top[1]);
      const mx = (top[0] + lx) / 2, my = (top[1] + ly) / 2 - 30;
      ctx.quadraticCurveTo(mx, my - 10, top[0] + lx, top[1] + ly + 150 - 0);
      ctx.quadraticCurveTo(mx + bend * 0.2, my + 20, top[0], top[1] + 4); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(top[0] - 6, top[1] + 10, 7, 0, 7); ctx.arc(top[0] + 8, top[1] + 12, 7, 0, 7); ctx.fill();
    ctx.restore();
  },
  // Kerang
  shell(ctx, x, y, s, color = '#f6b38a', rot = 0, line = '#c77d55') {
    H.rot(ctx, x, y, rot, () => {
      ctx.scale(s / 100, s / 100);
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, 45);
      ctx.bezierCurveTo(-60, 20, -55, -45, 0, -48); ctx.bezierCurveTo(55, -45, 60, 20, 0, 45); ctx.fill();
      ctx.fillRect(-14, 38, 28, 16);
      ctx.strokeStyle = line; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(0, 42); ctx.quadraticCurveTo(i * 10, 0, i * 15, -40 + Math.abs(i) * 4); ctx.stroke(); }
    });
  },
  // Bintang laut
  starfish(ctx, x, y, s, color = '#f08a4b', rot = 0) {
    H.rot(ctx, x, y, rot, () => {
      ctx.scale(s / 100, s / 100); ctx.fillStyle = color; ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 22 : 50;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.lineWidth = 14; ctx.stroke(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(Math.cos(a) * k * 12, Math.sin(a) * k * 12, 3, 0, 7); ctx.fill(); } }
    });
  },
  // Burung camar
  gull(ctx, x, y, s, color = C.navy) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, s / 9); ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(x - s, y); ctx.quadraticCurveTo(x - s / 2, y - s * 0.6, x, y); ctx.quadraticCurveTo(x + s / 2, y - s * 0.6, x + s, y); ctx.stroke(); ctx.restore();
  },
  // Bunga sepatu (hibiscus)
  hibiscus(ctx, x, y, s, petal = '#d8432f', center = '#f5c518') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 100, s / 100);
    ctx.fillStyle = '#2f6b3a';
    for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2 + 0.4); ctx.beginPath(); ctx.ellipse(0, -62, 14, 30, 0, 0, 7); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = petal; ctx.strokeStyle = '#7a1d12'; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      ctx.save(); ctx.rotate(i * 2 * Math.PI / 5); ctx.beginPath();
      ctx.moveTo(0, 0); ctx.bezierCurveTo(-34, -20, -30, -58, 0, -52); ctx.bezierCurveTo(30, -58, 34, -20, 0, 0); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = '#7a1d12'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.fill();
    ctx.fillStyle = center; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
    ctx.restore();
  },
  // Kilau bintang 4 sudut
  sparkle(ctx, x, y, s, color = '#fff') {
    ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s);
    ctx.quadraticCurveTo(x, y, x - s, y); ctx.quadraticCurveTo(x, y, x, y - s); ctx.fill(); ctx.restore();
  },
  // Barcode
  barcode(ctx, x, y, w, h, color = '#111', seed = 7) {
    ctx.save(); ctx.fillStyle = color; let px = x, r = seed;
    while (px < x + w) { r = (r * 9301 + 49297) % 233280; const bw = 2 + (r % 4) * 2; if ((r >> 3) % 3) ctx.fillRect(px, y, bw, h); px += bw + 2 + (r % 3); }
    ctx.restore();
  },
  // Sinar matahari (sunburst)
  rays(ctx, cx, cy, n, colors, R, rot = 0) {
    ctx.save();
    for (let i = 0; i < n; i++) {
      const a0 = rot + i * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R); ctx.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R); ctx.fill();
    }
    ctx.restore();
  },
  checker(ctx, x, y, w, h, sz, c1, c2) {
    ctx.save(); ctx.fillStyle = c1; ctx.fillRect(x, y, w, h); ctx.fillStyle = c2;
    for (let j = 0; j * sz < h; j++) for (let i = 0; i * sz < w; i++) if ((i + j) % 2) ctx.fillRect(x + i * sz, y + j * sz, sz, sz);
    ctx.restore();
  },
  // Butiran kertas / film
  grain(ctx, w, h, alpha = 0.06, seed = 1) {
    const t = document.createElement('canvas'); t.width = t.height = 256;
    const g = t.getContext('2d'), d = g.createImageData(256, 256); let r = seed * 99991;
    for (let i = 0; i < d.data.length; i += 4) { r = (r * 1103515245 + 12345) & 0x7fffffff; const v = r % 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
    ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = ctx.createPattern(t, 'repeat'); ctx.fillRect(0, 0, w, h); ctx.restore();
  },
  // Pinggiran perangko bergerigi
  stamp(ctx, x, y, w, h, color = '#fff', r = 9) {
    ctx.save(); ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = x; i <= x + w; i += r * 2.4) { ctx.beginPath(); ctx.arc(i, y, r, 0, 7); ctx.arc(i, y + h, r, 0, 7); ctx.fill(); }
    for (let j = y; j <= y + h; j += r * 2.4) { ctx.beginPath(); ctx.arc(x, j, r, 0, 7); ctx.arc(x + w, j, r, 0, 7); ctx.fill(); }
    ctx.restore();
  },
  // Cap pos
  postmark(ctx, x, y, r, top, mid, color = 'rgba(40,40,60,.75)') {
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r - 30, 0, 7); ctx.stroke();
    ctx.font = `700 ${r * 0.2}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const chars = top.split(''), span = Math.PI * 1.1, a0 = -Math.PI / 2 - span / 2;
    chars.forEach((ch, i) => { const a = a0 + span * (i + 0.5) / chars.length; ctx.save(); ctx.translate(x + Math.cos(a) * (r - 15), y + Math.sin(a) * (r - 15)); ctx.rotate(a + Math.PI / 2); ctx.fillText(ch, 0, 0); ctx.restore(); });
    ctx.font = `700 ${r * 0.22}px "Special Elite", monospace`; ctx.fillText(mid, x, y + 4);
    ctx.lineWidth = 4;
    for (let k = 0; k < 4; k++) H.foamLine(ctx, x - r - 250, y - 36 + k * 24, 240, 8, 70, color, 4);
    ctx.restore();
  },
  // Kepiting lucu
  crab(ctx, x, y, s, color = '#e2553f') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 100, s / 100); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    for (const sd of [-1, 1]) {
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(sd * 30, 5 + k * 9); ctx.lineTo(sd * 55, 15 + k * 12); ctx.lineTo(sd * 62, 30 + k * 10); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(sd * 30, -10); ctx.lineTo(sd * 52, -32); ctx.stroke();
      ctx.beginPath(); ctx.arc(sd * 58, -44, 16, sd > 0 ? Math.PI * 0.6 : Math.PI * 0.1, sd > 0 ? Math.PI * 2.4 : Math.PI * 1.9); ctx.fill();
      ctx.beginPath(); ctx.moveTo(sd * 12, -18); ctx.lineTo(sd * 14, -38); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(0, 0, 38, 26, 0, 0, 7); ctx.fill();
    for (const sd of [-1, 1]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sd * 14, -42, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(sd * 15, -42, 4, 0, 7); ctx.fill(); }
    ctx.strokeStyle = '#7a1d12'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 2, 10, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.restore();
  },
  // Selotip transparan
  tape(ctx, cx, cy, w, h, deg, color = 'rgba(255,245,200,.7)') {
    H.rot(ctx, cx, cy, deg, () => { ctx.fillStyle = color; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = 'rgba(0,0,0,.05)'; ctx.fillRect(-w / 2, -h / 2, w, 3); });
  },
  // Jejak kaki
  footprint(ctx, x, y, s, deg, color = 'rgba(160,110,60,.25)') {
    H.rot(ctx, x, y, deg, () => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.35, s * 0.6, 0, 0, 7); ctx.fill();
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-s * 0.28 + i * s * 0.14, -s * 0.75 + Math.abs(i - 1) * s * 0.04, s * (i === 0 ? 0.11 : 0.08), 0, 7); ctx.fill(); }
    });
  },
  // Pemandangan mini Sawarna (langit, matahari, Tanjung Layar, ombak)
  scene(ctx, x, y, w, h, opt = {}) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, opt.sky1 || '#ffd08a'); g.addColorStop(0.6, opt.sky2 || '#f59a5a'); g.addColorStop(1, opt.sky3 || '#e7714a');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    H.sun(ctx, x + w * 0.55, y + h * 0.62, h * 0.24, opt.sunColor || '#fff1c4');
    H.gull(ctx, x + w * 0.2, y + h * 0.2, h * 0.05, opt.ink || 'rgba(60,30,40,.7)');
    H.gull(ctx, x + w * 0.29, y + h * 0.27, h * 0.035, opt.ink || 'rgba(60,30,40,.7)');
    H.tanjung(ctx, x + w * 0.38, y + h * 0.78, h * 0.62, opt.rock || '#3b2a3f');
    H.waves(ctx, x, y + h * 0.78, w, h, h * 0.02, w / 4, opt.sea1 || '#3f78b8', 0);
    H.waves(ctx, x, y + h * 0.86, w, h, h * 0.025, w / 3, opt.sea2 || '#2b5d96', 1.5);
    H.foamLine(ctx, x, y + h * 0.84, w, h * 0.012, w / 5, 'rgba(255,255,255,.7)', Math.max(2, h * 0.01));
    if (opt.palm !== false) H.palm(ctx, x + w * 0.08, y + h * 1.02, h * 0.55, opt.ink || '#3b2a3f', 1);
    ctx.restore();
  },
};

// ------------------------- FOTO PLACEHOLDER (thumbnail) -------------------------
function placeholderPhoto(w, h, hue = 0) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `hsl(${205 + hue},55%,78%)`); g.addColorStop(1, `hsl(${215 + hue},45%,55%)`);
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,.75)';
  const n = 3, s = Math.min(w / (n + 1), h * 0.6);
  for (let i = 0; i < n; i++) {
    const cx = w * (i + 1) / (n + 1), cy = h * 0.55;
    x.beginPath(); x.arc(cx, cy - s * 0.35, s * 0.22, 0, 7); x.fill();
    x.beginPath(); x.ellipse(cx, cy + s * 0.35, s * 0.38, s * 0.32, 0, Math.PI, 0); x.fill();
  }
  return c;
}

// ------------------------------- TEMPLATE -------------------------------
// slot: {x,y,w,h, i: indeks foto, rot: derajat, r: radius sudut}
// ------------------------- HELPER DOODLE (garis tangan) -------------------------
const D = {
  rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); },
  // garis bergelombang kecil seperti digambar tangan
  line(ctx, x1, y1, x2, y2, j, r, move = true) {
    const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.round(L / 40));
    if (move) { ctx.beginPath(); ctx.moveTo(x1 + (r() - 0.5) * j, y1 + (r() - 0.5) * j); }
    for (let i = 1; i <= n; i++) { const t = i / n; ctx.lineTo(x1 + (x2 - x1) * t + (r() - 0.5) * j, y1 + (y2 - y1) * t + (r() - 0.5) * j); }
    if (move) ctx.stroke();
  },
  rect(ctx, x, y, w, h, j, r) {
    ctx.beginPath(); ctx.moveTo(x - 4, y + (r() - 0.5) * j);
    D.line(ctx, x - 4, y, x + w + 3, y, j, r, false); ctx.moveTo(x + w, y - 3);
    D.line(ctx, x + w, y - 3, x + w, y + h + 4, j, r, false); ctx.moveTo(x + w + 4, y + h);
    D.line(ctx, x + w + 4, y + h, x - 3, y + h, j, r, false); ctx.moveTo(x, y + h + 3);
    D.line(ctx, x, y + h + 3, x, y - 4, j, r, false); ctx.stroke();
  },
  circle(ctx, cx, cy, rad, j, r) {
    ctx.beginPath();
    const n = 36, off = r() * 6;
    for (let i = 0; i <= n + 2; i++) { const a = off + (i / n) * Math.PI * 2, rr = rad + (r() - 0.5) * j; i ? ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  },
  wave(ctx, x, y, w, amp, len) {
    ctx.beginPath(); for (let i = 0; i <= w; i += 6) { const yy = y - Math.abs(Math.sin(i / len * Math.PI)) * amp; i ? ctx.lineTo(x + i, yy) : ctx.moveTo(x + i, yy); } ctx.stroke();
  },
  // huruf gelembung, tiap huruf sedikit miring
  letters(ctx, s, cx, y, size, fill, ink, r, sw = 5) {
    ctx.save(); ctx.font = `400 ${size}px "Archivo Black"`; ctx.lineJoin = 'round';
    const ws = [...s].map((ch) => ctx.measureText(ch).width), tot = ws.reduce((a, b) => a + b, 0) - (s.length - 1) * size * 0.04;
    let x = cx - tot / 2;
    [...s].forEach((ch, i) => {
      const a = (r() - 0.5) * 0.22, dy = (r() - 0.5) * size * 0.12;
      ctx.save(); ctx.translate(x + ws[i] / 2, y + dy); ctx.rotate(a);
      ctx.strokeStyle = ink; ctx.lineWidth = sw * 2; ctx.textAlign = 'center';
      ctx.strokeText(ch, 0, 0); ctx.fillStyle = fill; ctx.fillText(ch, 0, 0);
      ctx.restore(); x += ws[i] - size * 0.04;
    });
    ctx.restore();
  },
  badge(ctx, cx, cy, rad, lines, fill, ink, r, txt) {
    ctx.save(); ctx.fillStyle = fill; ctx.strokeStyle = ink; ctx.lineWidth = 4;
    D.circle(ctx, cx, cy, rad, 5, r); ctx.fill(); ctx.stroke();
    lines.forEach((t, i) => H.text(ctx, t, cx, cy - 6 + i * 34 - (lines.length - 1) * 10, { font: '400 32px "Archivo Black"', color: txt || ink, align: 'center', maxW: rad * 1.6 }));
    ctx.restore();
  },
  tag(ctx, x, y, t, align, fill, ink, r) {
    ctx.save(); ctx.font = '400 40px "Bebas Neue"'; ctx.letterSpacing = '2px';
    const w = ctx.measureText(t).width + 30, x0 = align === 'right' ? x - w : x;
    ctx.fillStyle = fill; ctx.fillRect(x0, y - 38, w, 50); ctx.strokeStyle = ink; ctx.lineWidth = 4; D.rect(ctx, x0, y - 38, w, 50, 2.5, r);
    ctx.fillStyle = ink; ctx.fillText(t, x0 + 15, y + 2); ctx.restore();
  },
  sandal(ctx, x, y, s, deg, color, ink, r) {
    H.rot(ctx, x, y, deg, () => {
      ctx.scale(s, s); ctx.lineWidth = 5; ctx.strokeStyle = ink; ctx.lineJoin = 'round';
      ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(0, 0, 36, 70, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 4, 26, 58, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.quadraticCurveTo(-8, -40, 0, -42); ctx.quadraticCurveTo(8, -40, 26, 0); ctx.stroke();
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(0, -42, 6, 0, 7); ctx.fill();
    });
  },
  coconut(ctx, x, y, s, leaf, ink, r) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-10, 150); ctx.quadraticCurveTo(10, 60, -5, -20); ctx.stroke();
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-8 + k * 1.5, 120 - k * 36); ctx.lineTo(8 + k * 1.5, 115 - k * 36); ctx.stroke(); }
    const leaves = [-160, -120, -70, -25, 20];
    for (const a of leaves) {
      ctx.save(); ctx.translate(-5, -20); ctx.rotate(a * Math.PI / 180);
      ctx.fillStyle = leaf; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(45, -35, 105, 0); ctx.quadraticCurveTo(50, 12, 0, 0); ctx.fill(); ctx.stroke();
      for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(i * 20, -i * 2 + 2); ctx.lineTo(i * 20 + 8, -16 + i * 2); ctx.stroke(); }
      ctx.restore();
    }
    ctx.fillStyle = '#fff';
    for (const [cx, cy] of [[-18, -8], [6, -2]]) { ctx.beginPath(); ctx.arc(cx, cy, 11, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  },
  cloud(ctx, cx, cy, rw, rh, r) {
    ctx.beginPath();
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2, bump = 1.16 + r() * 0.06;
      const p0 = [cx + Math.cos(a0) * rw, cy + Math.sin(a0) * rh], p1 = [cx + Math.cos(a1) * rw, cy + Math.sin(a1) * rh];
      if (!i) ctx.moveTo(...p0);
      ctx.quadraticCurveTo(cx + Math.cos(am) * rw * bump * 1.05, cy + Math.sin(am) * rh * bump * 1.1, ...p1);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  },
  smiley(ctx, cx, cy, rad, fill, ink) {
    ctx.save(); ctx.fillStyle = fill; ctx.strokeStyle = ink; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ink; for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + d * rad * 0.32, cy - rad * 0.2, 4, 7, 0, 0, 7); ctx.fill(); }
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy + rad * 0.05, rad * 0.5, 0.25, Math.PI - 0.25); ctx.stroke(); ctx.restore();
  },
  head(ctx, x, y, s, hat, ink, r) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // wajah
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-95, -20); ctx.quadraticCurveTo(-100, 120, 0, 150); ctx.quadraticCurveTo(100, 120, 95, -20); ctx.fill(); ctx.stroke();
    // kupluk
    ctx.fillStyle = hat; ctx.beginPath(); ctx.moveTo(-108, -10); ctx.quadraticCurveTo(-110, -150, 0, -150); ctx.quadraticCurveTo(110, -150, 108, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); H.rr(ctx, -112, -40, 224, 42, 10); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 3; for (let k = -90; k <= 90; k += 22) { ctx.beginPath(); ctx.moveTo(k, -36); ctx.lineTo(k, -4); ctx.stroke(); }
    // kacamata bulat
    ctx.lineWidth = 6; for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(d * 42, 40, 30, 0, 7); ctx.stroke(); ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(d * 42 + 4, 44, 7, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-12, 40); ctx.quadraticCurveTo(0, 32, 12, 40); ctx.stroke();
    // senyum
    ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 92, 22, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.restore();
  },
  burst(ctx, cx, cy, rw, rh, n, fill, ink, r) {
    ctx.save(); ctx.fillStyle = fill; ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, k = i % 2 ? 0.72 : 1 + (r() - 0.5) * 0.22;
      const px = cx + Math.cos(a) * rw * k, py = cy + Math.sin(a) * rh * k; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  },
  surfboard(ctx, x, y, s, deg, ink, r) {
    H.rot(ctx, x, y, deg, () => {
      ctx.scale(s, s); ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.fillStyle = '#161616';
      ctx.beginPath(); ctx.ellipse(0, 0, 34, 120, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -112); ctx.lineTo(0, 112); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-28, 40); ctx.lineTo(28, 30); ctx.moveTo(-30, 56); ctx.lineTo(30, 46); ctx.stroke();
      ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-8, 100); ctx.lineTo(0, 132); ctx.lineTo(8, 100); ctx.stroke();
    });
  },
  beachball(ctx, cx, cy, rad, ink, r) {
    ctx.save(); ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.fillStyle = '#161616';
    D.circle(ctx, cx, cy, rad, 3, r); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 3.5;
    for (const k of [-0.55, 0, 0.55]) { ctx.beginPath(); ctx.ellipse(cx, cy, rad * Math.abs(k || 0.02), rad, 0, -Math.PI / 2, Math.PI / 2, k < 0); ctx.stroke(); }
    ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(cx, cy - rad, rad * 0.14, 0, 7); ctx.fill();
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(cx - rad * 0.4, cy - rad * 0.35, rad * (0.12 + k * 0.08), Math.PI * 1.1, Math.PI * 1.4); ctx.stroke(); }
    ctx.restore();
  },
  // pemandangan Tanjung Layar dari garis kapur
  sceneChalk(ctx, x, y, w, h, ink, r) {
    ctx.save(); ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + w * 0.55, y + h * 0.45, w * 0.16, Math.PI, 0); ctx.stroke();
    for (let k = 0; k < 7; k++) { const a = Math.PI + (k + 0.5) * Math.PI / 7; ctx.beginPath(); ctx.moveTo(x + w * 0.55 + Math.cos(a) * w * 0.2, y + h * 0.45 + Math.sin(a) * w * 0.2); ctx.lineTo(x + w * 0.55 + Math.cos(a) * w * 0.27, y + h * 0.45 + Math.sin(a) * w * 0.27); ctx.stroke(); }
    // dua batu karang
    ctx.lineWidth = 5; ctx.fillStyle = '#161616';
    const rock = (bx, bw, bh) => { ctx.beginPath(); ctx.moveTo(bx, y + h * 0.62); ctx.bezierCurveTo(bx + bw * 0.05, y + h * 0.62 - bh * 0.7, bx + bw * 0.25, y + h * 0.62 - bh, bx + bw * 0.5, y + h * 0.62 - bh); ctx.bezierCurveTo(bx + bw * 0.75, y + h * 0.62 - bh * 0.95, bx + bw * 0.8, y + h * 0.62 - bh * 0.4, bx + bw, y + h * 0.62); ctx.fill(); ctx.stroke(); };
    rock(x + w * 0.12, w * 0.3, h * 0.42); rock(x + w * 0.45, w * 0.32, h * 0.26);
    // garis-garis tekstur batu
    ctx.lineWidth = 2.5; for (let k = 0; k < 6; k++) { const bx = x + w * (0.17 + r() * 0.2), by = y + h * (0.32 + r() * 0.25); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 14, by + 8); ctx.stroke(); }
    // ombak
    ctx.lineWidth = 4;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); for (let i = 0; i <= w; i += 6) { const yy = y + h * (0.66 + k * 0.09) + Math.sin(i / 34 + k) * 6; i ? ctx.lineTo(x + i, yy) : ctx.moveTo(x + i, yy); } ctx.stroke(); }
    // camar
    ctx.lineWidth = 3.5; for (const [gx, gy, gs] of [[0.2, 0.12, 16], [0.32, 0.2, 11]]) { ctx.beginPath(); ctx.moveTo(x + w * gx - gs, y + h * gy); ctx.quadraticCurveTo(x + w * gx - gs / 2, y + h * gy - gs * 0.6, x + w * gx, y + h * gy); ctx.quadraticCurveTo(x + w * gx + gs / 2, y + h * gy - gs * 0.6, x + w * gx + gs, y + h * gy); ctx.stroke(); }
    ctx.restore();
  },
};

const TEMPLATES = [
  // ===================================================================
  {
    id: 'koran', name: 'Sawarna Times', desc: 'Gaya koran vintage · 2 foto',
    w: 1200, h: 1800,
    slots: [{ x: 100, y: 478, w: 1000, h: 630, i: 0 }, { x: 100, y: 1262, w: 540, h: 330, i: 1 }],
    bg(ctx, W, Hh) {
      // latar biru malam bertekstur
      const g = ctx.createRadialGradient(W / 2, Hh / 2, 200, W / 2, Hh / 2, 1200);
      g.addColorStop(0, '#1f4f80'); g.addColorStop(1, '#0a1c30'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
      ctx.globalAlpha = 0.08; for (let i = -Hh; i < W; i += 26) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + Hh, Hh); ctx.stroke(); } ctx.globalAlpha = 1;
      // kertas koran
      ctx.save(); H.shadow(ctx, 40, 18, 'rgba(0,0,0,.55)'); ctx.fillStyle = C.cream; ctx.fillRect(70, 120, 1060, 1610); ctx.restore();
      const P = { x: 100, r: 1100 };
      // kepala koran
      H.text(ctx, 'Sawarna Times', P.x, 210, { font: 'italic 900 66px "Playfair Display"', color: C.navy });
      H.fillRR(ctx, P.x, 222, 440, 32, 3, C.red);
      H.text(ctx, 'Abadikan Momen, Jadikan Berita!', P.x + 12, 246, { font: 'italic 700 20px "Playfair Display"', color: '#fff' });
      ctx.strokeStyle = C.navy; ctx.lineWidth = 3; ctx.strokeRect(700, 158, 400, 96);
      H.text(ctx, 'EDISI', 718, 200, { font: '900 italic 30px "Playfair Display"', color: C.navy });
      H.text(ctx, 'KHUSUS', 718, 236, { font: '900 italic 30px "Playfair Display"', color: C.navy });
      H.fillRR(ctx, 860, 168, 228, 76, 4, C.navy);
      H.text(ctx, 'PESONA', 974, 202, { font: '400 30px Anton', color: '#fff', align: 'center', ls: 3 });
      H.text(ctx, 'BANTEN SELATAN', 974, 234, { font: '700 18px Poppins', color: '#f7c56b', align: 'center', ls: 2 });
      // garis tiga warna
      [[C.sun, 0], [C.ocean, 8], ['#2a9d8f', 16]].forEach(([c, o]) => { ctx.fillStyle = c; ctx.fillRect(P.x, 266 + o, 1000, 6); });
      // judul besar
      H.hibiscus(ctx, 160, 365, 78); H.hibiscus(ctx, 1040, 365, 78);
      H.text(ctx, 'SAWARNA', W / 2, 425, { font: '400 150px "Abril Fatface"', color: C.ocean, align: 'center', stroke: C.navy, sw: 3, shadow: [6, 6, C.sun], maxW: 780 });
      // pita biru
      ctx.fillStyle = C.ocean; ctx.fillRect(P.x, 440, 1000, 32);
      ctx.strokeStyle = C.navy; ctx.lineWidth = 2; ctx.strokeRect(P.x, 440, 1000, 32);
      H.text(ctx, 'VOL. 01  ·  NO. 07', P.x + 14, 464, { font: 'italic 700 19px "Playfair Display"', color: '#fff' });
      H.text(ctx, 'TENTANG PANTAI  ↘', W / 2, 464, { font: '700 18px Poppins', color: '#fff', align: 'center', ls: 2 });
      H.text(ctx, EVENT.date.toUpperCase(), P.r - 14, 464, { font: 'italic 700 19px "Playfair Display"', color: '#fff', align: 'right' });
      // bingkai foto utama
      ctx.fillStyle = C.navy; ctx.fillRect(94, 472, 1012, 642);
      // headline bawah
      H.sun(ctx, 128, 1160, 22, C.sun, false); H.tanjung(ctx, 108, 1180, 40, C.navy);
      ctx.fillStyle = C.navy; ctx.fillRect(160, 1132, 3, 64);
      H.text(ctx, 'Sawarna: Surga Tersembunyi', 176, 1160, { font: 'italic 900 34px "Playfair Display"', color: C.navy, maxW: 470 });
      H.text(ctx, 'di Ujung Selatan Banten', 176, 1196, { font: 'italic 900 34px "Playfair Display"', color: C.navy, maxW: 470 });
      ctx.strokeStyle = C.navy; ctx.lineWidth = 2; ctx.strokeRect(670, 1134, 190, 40); ctx.strokeRect(876, 1134, 224, 40);
      H.text(ctx, '- ARSIP KKN -', 765, 1162, { font: 'italic 700 20px "Playfair Display"', color: C.navy, align: 'center' });
      H.text(ctx, 'SPOT FOTO TERBAIK', 988, 1161, { font: '700 17px Poppins', color: C.navy, align: 'center' });
      H.text(ctx, 'Ombak Besar, Senyum Lebih Besar', 670, 1210, { font: 'italic 700 25px "Playfair Display"', color: C.red, maxW: 430 });
      ctx.fillStyle = C.navy; ctx.fillRect(P.x, 1222, 1000, 2);
      ctx.fillStyle = C.navy; ctx.fillRect(96, 1258, 548, 338);
      H.para(ctx, 'Di balik deburan ombak Samudra Hindia, Desa Sawarna di Kecamatan Bayah, Lebak, menyimpan pantai berpasir putih, goa-goa eksotis, dan senja yang sulit dilupakan. Hari ini, kamu jadi bagian dari ceritanya.', P.x, 1608, 540, 21, '15px "Playfair Display"', '#333', 5);
      // kolom kanan: Tanjung Layar
      H.fillRR(ctx, 670, 1240, 430, 36, 3, C.red);
      H.text(ctx, '- Ikon Sawarna: Tanjung Layar -', 885, 1265, { font: 'italic 700 20px "Playfair Display"', color: '#fff', align: 'center' });
      ctx.strokeStyle = C.navy; ctx.lineWidth = 2; ctx.strokeRect(670, 1282, 430, 200);
      H.scene(ctx, 672, 1284, 426, 196);
      H.para(ctx, 'Dua batu karang raksasa yang menjulang seperti layar kapal — saksi bisu jutaan foto liburan, dan kini fotomu juga.', 670, 1492, 430, 20, '14.5px "Playfair Display"', '#333', 3);
      // ubin kecil
      const tiles = [['PANTAI', 'CIANTIR', C.sun], ['GOA', 'LALAY', C.ocean], ['LEGON', 'PARI', '#2a9d8f']];
      tiles.forEach(([a, b, c], k) => {
        const tx = 670 + k * 146;
        H.fillRR(ctx, tx, 1560, 138, 96, 6, c);
        H.text(ctx, a, tx + 69, 1600, { font: '400 26px Anton', color: '#fff', align: 'center', ls: 2 });
        H.text(ctx, b, tx + 69, 1640, { font: '400 32px "Abril Fatface"', color: '#fff', align: 'center' });
      });
      // kaki
      ctx.fillStyle = C.navy; ctx.fillRect(P.x, 1676, 1000, 2);
      H.text(ctx, 'Sawarna Times', P.x, 1708, { font: 'italic 900 26px "Playfair Display"', color: C.red });
      H.text(ctx, '| ' + EVENT.group, P.x + 190, 1706, { font: 'italic 600 18px "Playfair Display"', color: C.navy });
      H.text(ctx, EVENT.handle, P.r, 1706, { font: '700 17px Poppins', color: C.navy, align: 'right' });
      H.grain(ctx, W, Hh, 0.05);
    },
    fg(ctx, W) {
      // klip penjepit
      ctx.save(); H.shadow(ctx, 16, 8);
      const g = ctx.createLinearGradient(0, 40, 0, 170); g.addColorStop(0, '#f2f4f7'); g.addColorStop(0.5, '#a8b0bb'); g.addColorStop(1, '#e3e7ec');
      H.fillRR(ctx, 420, 92, 360, 80, 14, g); ctx.restore();
      H.fillRR(ctx, 470, 40, 260, 70, 30, null, '#c9ced6', 12);
      H.text(ctx, 'SAWARNA', 600, 145, { font: '400 30px Anton', color: '#7d8591', align: 'center', ls: 8 });
      // stempel "harga spesial"
      H.rot(ctx, 1085, 505, 12, () => {
        H.rays(ctx, 0, 0, 24, [C.sun, '#f7c56b'], 86);
        ctx.fillStyle = C.sun; ctx.beginPath(); ctx.arc(0, 0, 64, 0, 7); ctx.fill();
        H.text(ctx, 'HARGA', 0, -14, { font: '400 22px Anton', color: '#fff', align: 'center', ls: 2 });
        H.text(ctx, 'SENYUM!', 0, 20, { font: '400 30px Anton', color: C.navy, align: 'center' });
      });
      H.starfish(ctx, 50, 1765, 100, '#f08a4b', -15);
      H.shell(ctx, 1150, 1765, 80, '#f6b38a', 20);
    },
  },

  // ===================================================================
  {
    id: 'breaking', name: 'Breaking News', desc: 'Sampul majalah retro · 1 foto',
    w: 1200, h: 1800,
    slots: [{ x: 42, y: 372, w: 1116, h: 1276, i: 0 }],
    bg(ctx, W, Hh) {
      const cream = '#ecdfc4', brown = '#4b3a34', rust = '#c4553e', teal = '#3d5a4a';
      ctx.fillStyle = cream; ctx.fillRect(0, 0, W, Hh);
      // kotak kiri atas
      ctx.fillStyle = rust; ctx.fillRect(30, 30, 610, 160);
      H.scene(ctx, 42, 42, 136, 136, { palm: false });
      H.text(ctx, 'OMBAK DI SELATAN!', 410, 108, { font: '400 62px Anton', color: cream, align: 'center', stroke: brown, sw: 2, maxW: 430 });
      H.text(ctx, 'CERITA DARI SAWARNA', 410, 165, { font: '400 32px Anton', color: '#f4d23e', align: 'center', ls: 4, maxW: 430 });
      // kotak kanan atas
      ctx.fillStyle = teal; ctx.fillRect(660, 30, 510, 160);
      H.text(ctx, 'SAWARNA', 915, 115, { font: '400 84px Anton', color: cream, align: 'center', ls: 6 });
      ctx.fillStyle = cream; ctx.fillRect(740, 126, 350, 4);
      H.text(ctx, 'POST  •  SNAP  •  PRINT', 915, 170, { font: '400 30px Anton', color: '#f4d23e', align: 'center', ls: 3 });
      // bar breaking news
      ctx.fillStyle = brown; ctx.fillRect(30, 210, 1140, 130);
      ctx.strokeStyle = cream; ctx.lineWidth = 3; ctx.strokeRect(42, 222, 1116, 106);
      H.text(ctx, 'BREAKING', 70, 312, { font: '400 104px "Archivo Black"', color: cream, maxW: 600 });
      H.sparkle(ctx, 700, 270, 26, cream);
      H.text(ctx, 'NEWS', 735, 312, { font: 'italic 900 112px "Playfair Display"', color: cream });
      // bingkai foto
      ctx.fillStyle = rust; ctx.fillRect(30, 360, 1140, 1300);
      // bar bawah
      ctx.fillStyle = rust; ctx.fillRect(30, 1675, 400, 100);
      H.text(ctx, 'TEMUKAN KAMI', 50, 1720, { font: '400 40px Anton', color: cream });
      H.text(ctx, 'DI TANJUNG LAYAR! ★', 50, 1762, { font: '400 32px Anton', color: '#f4d23e', maxW: 370 });
      H.text(ctx, 'SAWARNA', 552, 1722, { font: '400 54px Anton', color: '#f4d23e', align: 'center', stroke: brown, sw: 3 });
      H.text(ctx, String(EVENT.year), 552, 1765, { font: '400 36px Anton', color: rust, align: 'center', ls: 6 });
      ctx.fillStyle = '#445e83'; ctx.fillRect(675, 1675, 495, 100);
      H.para(ctx, 'DESA SAWARNA, KEC. BAYAH, KAB. LEBAK, PROVINSI BANTEN — ' + EVENT.group.toUpperCase(), 695, 1690, 460, 24, '700 19px Poppins', cream, 3);
    },
    fg(ctx, W, Hh) {
      const cream = '#ecdfc4', brown = '#4b3a34', rust = '#c4553e';
      // oval kecil
      H.fillRR(ctx, 880, 330, 250, 54, 27, '#445e83', rust, 4);
      H.text(ctx, 'BANTEN', 1005, 370, { font: '400 36px Anton', color: cream, align: 'center', ls: 4 });
      // barcode vertikal
      ctx.fillStyle = '#fff'; ctx.fillRect(66, 400, 150, 300);
      H.rot(ctx, 141, 550, 90, () => { H.barcode(ctx, -130, -55, 220, 78, '#111', 21); H.text(ctx, '0' + EVENT.dateShort.replace(/\./g, '') + '2026', -20, 50, { font: '700 22px "Special Elite"', color: '#111', align: 'center', ls: 2 }); });
      // judul besar di atas foto
      const gr = ctx.createLinearGradient(0, 1300, 0, 1660); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,20,10,.55)');
      ctx.fillStyle = gr; ctx.fillRect(42, 1300, 1116, 348);
      H.text(ctx, 'SAWARNA', W / 2, 1560, { font: '400 230px "Archivo Black"', color: cream, align: 'center', stroke: brown, sw: 4, shadow: [10, 10, '#445e83'], maxW: 1080 });
      H.text(ctx, 'Superstars Captured!', 70, 1630, { font: '400 54px "Archivo Black"', color: '#f4d23e', stroke: brown, sw: 4, maxW: 640 });
      H.rot(ctx, 975, 1610, -7, () => {
        ctx.fillStyle = rust; ctx.strokeStyle = '#445e83'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.ellipse(0, 0, 175, 62, 0, 0, 7); ctx.fill(); ctx.stroke();
        H.text(ctx, 'GENERASI EMAS', 0, -6, { font: '400 36px Anton', color: cream, align: 'center' });
        H.text(ctx, 'BANTEN!', 0, 36, { font: '400 36px Anton', color: cream, align: 'center', ls: 4 });
      });
      H.grain(ctx, W, Hh, 0.09, 3);
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(236,210,170,.18)'; ctx.fillRect(0, 0, W, Hh); ctx.restore();
    },
  },

  // ===================================================================
  {
    id: 'squad', name: 'Sunset Squad', desc: 'Retro sunburst ceria · 3 foto',
    w: 1200, h: 1800,
    slots: [
      { x: 92, y: 400, w: 1016, h: 660, i: 0, r: 26 },
      { x: 92, y: 1130, w: 490, h: 330, i: 1, r: 22 },
      { x: 618, y: 1130, w: 490, h: 330, i: 2, r: 22 },
    ],
    bg(ctx, W, Hh) {
      ctx.fillStyle = '#5d7fd8'; ctx.fillRect(0, 0, W, Hh);
      H.rays(ctx, 600, 700, 22, ['#f59e4c', '#5d7fd8'], 1600, -0.07);
      const rg = ctx.createRadialGradient(600, 700, 50, 600, 700, 900); rg.addColorStop(0, 'rgba(255,220,150,.45)'); rg.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, Hh);
      // pelangi di belakang foto
      [['#8fd3f4', 560], ['#f7a8c4', 520], ['#fff3b0', 485]].forEach(([c, r]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(600, 760, r, Math.PI, 0); ctx.fill(); });
      // siluet pantai di kiri-kanan
      H.palm(ctx, 30, 1180, 230, '#2c3e7a', 1); H.palm(ctx, 1175, 1180, 210, '#2c3e7a', -1);
      H.gull(ctx, 150, 120, 26, '#fff'); H.gull(ctx, 205, 160, 18, '#fff'); H.gull(ctx, 1040, 110, 22, '#fff');
      // bingkai kuning
      H.fillRR(ctx, 36, 36, 1128, 1728, 30, null, '#f9d649', 6);
      // pill atas
      H.fillRR(ctx, 330, 66, 540, 64, 32, '#f9d649', '#1e1e2e', 4);
      H.text(ctx, EVENT.group + ' Presents', 600, 110, { font: '700 30px Poppins', color: '#1e1e2e', align: 'center', maxW: 490 });
      // bingkai foto
      H.fillRR(ctx, 80, 388, 1040, 684, 34, '#f9d649', '#1e1e2e', 4);
      // area putih bawah bergelombang
      ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.moveTo(0, Hh); ctx.lineTo(0, 1300);
      for (let x = 0; x <= W; x += 150) ctx.arc(x + 75, 1300, 75, Math.PI, 0);
      ctx.lineTo(W, Hh); ctx.closePath(); ctx.fill();
      H.fillRR(ctx, 80, 1118, 514, 354, 30, '#f9d649', '#1e1e2e', 4);
      H.fillRR(ctx, 606, 1118, 514, 354, 30, '#f9d649', '#1e1e2e', 4);
      // teks bawah
      H.text(ctx, 'BESTIE', 92, 1590, { font: '400 100px "Archivo Black"', color: '#5d7fd8', stroke: '#1e1e2e', sw: 2 });
      H.rot(ctx, 300, 1640, -4, () => { H.fillRR(ctx, -170, -40, 340, 80, 40, '#ec5f48', '#1e1e2e', 4); H.text(ctx, 'APPROVED', 0, 18, { font: '700 46px Poppins', color: '#fff', align: 'center' }); });
      H.text(ctx, 'DI PANTAI', 560, 1555, { font: '400 40px "Archivo Black"', color: '#1e1e2e' });
      H.text(ctx, 'SAWARNA', 560, 1605, { font: '400 40px "Archivo Black"', color: '#ec5f48' });
      H.fillRR(ctx, 860, 1500, 270, 150, 14, '#fff', '#f9d649', 6);
      H.barcode(ctx, 880, 1515, 230, 92, '#111', 5);
      H.text(ctx, '(00)' + EVENT.dateShort.replace(/\./g, '') + '7777' + EVENT.year, 995, 1636, { font: '600 16px Poppins', color: '#111', align: 'center' });
      H.checker(ctx, 0, 1690, W, 110, 55, '#fff', '#111');
    },
    fg(ctx) {
      // judul SUNSET + oval SQUAD
      H.text(ctx, 'SUNSET', 600, 372, { font: '400 196px "Archivo Black"', color: '#ec6a4c', align: 'center', stroke: '#f9d649', sw: 8, shadow: [10, 12, '#1e1e2e'], maxW: 900 });
      H.rot(ctx, 880, 410, -6, () => {
        ctx.fillStyle = '#f9d649'; ctx.strokeStyle = '#1e1e2e'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(0, 0, 175, 58, 0, 0, 7); ctx.fill(); ctx.stroke();
        H.text(ctx, 'SQUAD', 0, 22, { font: 'italic 900 64px "Playfair Display"', color: '#1e1e2e', align: 'center' });
      });
      H.text(ctx, 'EXCLUSIVE', 120, 1405, { font: '400 46px "Archivo Black"', color: '#f9d649', stroke: '#1e1e2e', sw: 3 });
      H.text(ctx, 'DROP!', 120, 1450, { font: '400 46px "Archivo Black"', color: '#f9d649', stroke: '#1e1e2e', sw: 3 });
      [[70, 300, 34, '#fff'], [1120, 330, 40, '#fff'], [1150, 1090, 60, '#f9d649'], [70, 1110, 46, '#f9d649'], [600, 1095, 26, '#fff'], [1130, 1520, 22, '#f9d649']].forEach(([x, y, s, c]) => { H.sparkle(ctx, x, y, s + 4, '#1e1e2e'); H.sparkle(ctx, x, y, s, c); });
      if (ASSETS.logoBadge) { ctx.save(); H.shadow(ctx, 14, 6); ctx.drawImage(ASSETS.logoBadge, 1000, 990, 150, 150); ctx.restore(); }
    },
  },

  // ===================================================================
  {
    id: 'strip', name: 'Strip Ombak', desc: 'Photo strip klasik · 4 foto (2 lembar)',
    w: 1200, h: 1800,
    slots: (() => { const s = []; for (const ox of [0, 600]) for (let k = 0; k < 4; k++) s.push({ x: ox + 50, y: 262 + k * 345, w: 500, h: 320, i: k, r: 6 }); return s; })(),
    bg(ctx, W, Hh) {
      for (const ox of [0, 600]) {
        ctx.save(); ctx.translate(ox, 0);
        const g = ctx.createLinearGradient(0, 0, 0, Hh);
        g.addColorStop(0, '#fde2b4'); g.addColorStop(0.18, '#f7b98a'); g.addColorStop(0.5, '#86b6e0'); g.addColorStop(1, '#2d64a3');
        ctx.fillStyle = g; ctx.fillRect(0, 0, 600, Hh);
        H.sun(ctx, 470, 120, 80, '#fbd27d');
        H.gull(ctx, 90, 70, 18, '#7b4a3a'); H.gull(ctx, 130, 95, 12, '#7b4a3a');
        if (ASSETS.logo) { const lw = 420, lh = lw * ASSETS.logo.height / ASSETS.logo.width; ctx.save(); H.shadow(ctx, 0, 0); ctx.drawImage(ASSETS.logo, 300 - lw / 2, 38, lw, lh); ctx.restore(); }
        for (let k = 0; k < 4; k++) { ctx.save(); H.shadow(ctx, 18, 6, 'rgba(0,0,0,.3)'); H.fillRR(ctx, 40, 252 + k * 345, 520, 340, 12, '#fff'); ctx.restore(); }
        H.waves(ctx, 0, 1660, 600, 200, 12, 150, '#3f78b8', 0);
        H.waves(ctx, 0, 1700, 600, 200, 10, 120, '#24538c', 2);
        H.foamLine(ctx, 0, 1690, 600, 8, 100, 'rgba(255,255,255,.8)', 4, 1);
        H.text(ctx, 'Sawarna · ' + EVENT.dateShort, 300, 1770, { font: '400 40px Pacifico', color: '#fff', align: 'center', shadow: [0, 3, 'rgba(0,0,0,.3)'] });
        ctx.restore();
      }
    },
    fg(ctx, W, Hh) {
      for (const ox of [0, 600]) {
        H.starfish(ctx, ox + 548, 1600, 64, '#f08a4b', 18);
        H.shell(ctx, ox + 46, 1640, 54, '#f6c3a0', -20);
      }
      ctx.save(); ctx.setLineDash([14, 12]); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(600, 0); ctx.lineTo(600, Hh); ctx.stroke(); ctx.restore();
    },
  },

  // ===================================================================
  {
    id: 'postcard', name: 'Kartu Pos', desc: 'Salam dari Sawarna · 2 foto (landscape)',
    w: 1800, h: 1200,
    slots: [{ x: 84, y: 84, w: 940, h: 1032, i: 0 }, { x: 1508, y: 98, w: 194, h: 194, i: 1 }],
    bg(ctx, W, Hh) {
      ctx.fillStyle = '#f3e6cc'; ctx.fillRect(0, 0, W, Hh);
      // pinggiran airmail
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Hh); ctx.rect(26, 26, W - 52, Hh - 52); ctx.clip('evenodd');
      for (let i = -Hh; i < W + Hh; i += 70) { ctx.fillStyle = (i / 70) % 2 ? '#c2412d' : '#3f78b8'; ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 35, 0); ctx.lineTo(i + 35 - Hh, Hh); ctx.lineTo(i - Hh, Hh); ctx.fill(); }
      ctx.restore();
      // foto utama: bingkai putih
      ctx.save(); H.shadow(ctx, 20, 8, 'rgba(0,0,0,.25)'); ctx.fillStyle = '#fff'; ctx.fillRect(66, 66, 976, 1068); ctx.restore();
      // perangko
      ctx.save(); H.shadow(ctx, 8, 4, 'rgba(0,0,0,.2)'); H.stamp(ctx, 1490, 80, 230, 300, '#fff', 8); ctx.restore();
      ctx.fillStyle = '#e7f0f8'; ctx.fillRect(1502, 92, 206, 276);
      H.text(ctx, 'INDONESIA', 1605, 330, { font: '400 26px Anton', color: C.ocean, align: 'center', ls: 3 });
      H.text(ctx, 'Rp ' + EVENT.year, 1605, 358, { font: '700 20px Poppins', color: C.red, align: 'center' });
      // judul
      H.text(ctx, 'Salam dari', 1095, 520, { font: '400 76px Pacifico', color: C.sun, shadow: [3, 4, 'rgba(0,0,0,.15)'] });
      ctx.save(); ctx.font = '400 168px "Abril Fatface"';
      const tw = ctx.measureText('SAWARNA').width, sc = Math.min(1, 640 / tw);
      ctx.translate(1095, 700); ctx.scale(sc, sc);
      ctx.lineJoin = 'round'; ctx.strokeStyle = C.navy; ctx.lineWidth = 16; ctx.strokeText('SAWARNA', 8, 8); ctx.fillStyle = C.navy; ctx.fillText('SAWARNA', 8, 8);
      const tg = ctx.createLinearGradient(0, -140, 0, 0); tg.addColorStop(0, '#fbd27d'); tg.addColorStop(0.45, '#f08a4b'); tg.addColorStop(0.55, '#3f78b8'); tg.addColorStop(1, '#24538c');
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 10; ctx.strokeText('SAWARNA', 0, 0); ctx.fillStyle = tg; ctx.fillText('SAWARNA', 0, 0);
      ctx.restore();
      H.text(ctx, 'PANTAI · GOA · TANJUNG LAYAR · SENJA', 1095, 760, { font: '700 22px Poppins', color: C.navy, ls: 3, maxW: 640 });
      // baris alamat
      const lines = ['Untuk: kamu yang belum ke sini', 'Jl. Pantai Tanjung Layar', 'Desa Sawarna, Kec. Bayah', 'Lebak — Banten  🌊'];
      lines.forEach((t, k) => {
        const y = 840 + k * 62;
        ctx.fillStyle = 'rgba(16,42,70,.45)'; ctx.fillRect(1095, y + 10, 640, 2);
        H.text(ctx, t, 1100, y, { font: '400 32px "Special Elite"', color: '#2a3550', maxW: 630 });
      });
      H.scene(ctx, 1095, 1088 - 50, 640, 80, { palm: false });
      ctx.strokeStyle = C.navy; ctx.lineWidth = 2; ctx.strokeRect(1095, 1038, 640, 80);
      H.text(ctx, EVENT.group, 1715, 1106, { font: '400 28px Pacifico', color: '#fff', align: 'right', shadow: [0, 2, 'rgba(0,0,0,.4)'] });
    },
    fg(ctx) {
      H.postmark(ctx, 1420, 290, 92, 'SAWARNA · BANTEN', EVENT.dateShort);
      H.tape(ctx, 110, 90, 200, 54, -32); H.tape(ctx, 1000, 1110, 200, 54, -32);
      H.tape(ctx, 1000, 90, 200, 54, 32);
      H.gull(ctx, 1600, 470, 24); H.gull(ctx, 1655, 445, 16);
      H.starfish(ctx, 1000, 1000, 90, '#f08a4b', 12);
    },
  },

  // ===================================================================
  {
    id: 'polaroid', name: 'Polaroid Pantai', desc: 'Polaroid di atas pasir · 3 foto',
    w: 1200, h: 1800,
    slots: [
      { x: 110, y: 360, w: 440, h: 440, i: 0, rot: -6 },
      { x: 650, y: 740, w: 440, h: 440, i: 1, rot: 5 },
      { x: 140, y: 1180, w: 440, h: 440, i: 2, rot: -3 },
    ],
    captions: ['Tanjung Layar', 'Ombak & Tawa', 'Sunset Squad'],
    bg(ctx, W, Hh) {
      // pasir
      const g = ctx.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, '#f6e2bc'); g.addColorStop(1, '#e9c993');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
      let r = 7; for (let i = 0; i < 2600; i++) { r = (r * 16807) % 2147483647; const x = r % W; r = (r * 16807) % 2147483647; const y = r % Hh; ctx.fillStyle = i % 3 ? 'rgba(170,120,60,.18)' : 'rgba(255,255,255,.5)'; ctx.fillRect(x, y, 3, 3); }
      // laut di atas
      const sg = ctx.createLinearGradient(0, 0, 0, 320); sg.addColorStop(0, '#1d5e9e'); sg.addColorStop(1, '#4fb3c8');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 280);
      for (let x = W; x >= 0; x -= 10) ctx.lineTo(x, 280 + Math.sin(x / 90) * 18 + Math.sin(x / 37) * 6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(79,179,200,.35)'; ctx.beginPath(); ctx.moveTo(0, 280);
      for (let x = 0; x <= W; x += 10) ctx.lineTo(x, 300 + Math.sin(x / 90 + 1) * 20); ctx.lineTo(W, 260); ctx.lineTo(0, 260); ctx.fill();
      H.foamLine(ctx, 0, 284, W, 14, 180, 'rgba(255,255,255,.9)', 7);
      H.foamLine(ctx, 0, 200, W, 8, 140, 'rgba(255,255,255,.35)', 4, 2);
      H.foamLine(ctx, 0, 120, W, 6, 120, 'rgba(255,255,255,.25)', 3, 1);
      if (ASSETS.logoWhite) { const lw = 360, lh = lw * ASSETS.logoWhite.height / ASSETS.logoWhite.width; ctx.save(); H.shadow(ctx, 12, 4, 'rgba(0,30,60,.5)'); ctx.drawImage(ASSETS.logoWhite, 70, 40, lw, lh); ctx.restore(); }
      H.text(ctx, 'Kenangan', 1130, 110, { font: '400 64px Pacifico', color: '#fff', align: 'right', shadow: [0, 4, 'rgba(0,40,80,.4)'] });
      H.text(ctx, 'Liburan Seru Kita', 1130, 175, { font: '700 30px Poppins', color: '#fff', align: 'right', ls: 2 });
      // jejak kaki
      for (let k = 0; k < 9; k++) H.footprint(ctx, 760 + k * 40 + (k % 2) * 30, 1780 - k * 70, 34, 20 + (k % 2) * 10);
      // kartu polaroid
      for (const s of this.slots) {
        H.rot(ctx, s.x + s.w / 2, s.y + s.h / 2, s.rot, () => {
          ctx.save(); H.shadow(ctx, 24, 12, 'rgba(80,50,20,.4)'); ctx.fillStyle = '#fffdf8'; ctx.fillRect(-s.w / 2 - 28, -s.h / 2 - 28, s.w + 56, s.h + 150); ctx.restore();
        });
      }
      // dekorasi kanan atas
      H.sun(ctx, 870, 470, 70, '#f7b35a');
      H.tanjung(ctx, 760, 590, 230, '#5a6f8a');
      H.palm(ctx, 1110, 640, 170, '#4b6b3c', -1);
    },
    fg(ctx) {
      this.slots.forEach((s, k) => {
        H.rot(ctx, s.x + s.w / 2, s.y + s.h / 2, s.rot, () => {
          H.text(ctx, this.captions[k], 0, s.h / 2 + 80, { font: '400 40px Pacifico', color: '#2c4a6e', align: 'center', maxW: s.w });
        });
      });
      H.tape(ctx, 330, 330, 160, 46, -10); H.tape(ctx, 870, 712, 160, 46, 8); H.tape(ctx, 360, 1150, 160, 46, 4);
      H.starfish(ctx, 700, 1520, 110, '#f08a4b', 14);
      H.shell(ctx, 880, 1560, 100, '#f6c3a0', -18);
      H.crab(ctx, 1010, 1660, 110);
      H.shell(ctx, 640, 1700, 70, '#fbe3d0', 30);
      H.text(ctx, EVENT.dateShort, 1130, 1440, { font: '400 54px Pacifico', color: 'rgba(150,100,50,.45)', align: 'right' });
      H.text(ctx, EVENT.group, 1130, 1490, { font: '700 24px Poppins', color: 'rgba(110,70,30,.6)', align: 'right' });
    },
  },
  // ===================================================================
  //  DOODLE: dua strip gaya coretan tangan (kiri terang, kanan papan tulis)
  {
    id: 'doodle', name: 'Doodle Sawarna', desc: 'Coretan tangan · 3 foto (2 lembar)',
    w: 1200, h: 1800,
    slots: (() => {
      const s = [], ys = [176, 590, 1004], rl = [-1.6, 1.3, -1.1], rr = [1.2, -1.4, 1.5], xl = [62, 82, 58], xr = [72, 58, 80];
      for (let k = 0; k < 3; k++) s.push({ x: xl[k], y: ys[k], w: 460, h: 345, i: k, rot: rl[k] });
      for (let k = 0; k < 3; k++) s.push({ x: 600 + xr[k], y: ys[k], w: 460, h: 345, i: k, rot: rr[k] });
      return s;
    })(),
    blue: '#2747b5', orange: '#ec7a2a', ink: '#141414', paper: '#f6f2ea', chalk: '#f2f0ea',
    bg(ctx, W, Hh) {
      const { blue, orange, ink, paper } = this, r = D.rng(11);
      // ---- kiri: kertas berkotak, sebagian kotak diwarnai ----
      ctx.fillStyle = paper; ctx.fillRect(0, 0, 600, Hh);
      const cs = 75;
      for (let y = 0; y < Hh; y += cs) for (let x = 0; x < 600; x += cs) {
        const v = r();
        if (v < 0.13) { ctx.fillStyle = blue; ctx.fillRect(x + 3, y + 3, cs - 6, cs - 6); }
        else if (v < 0.22) { ctx.fillStyle = orange; ctx.fillRect(x + 3, y + 3, cs - 6, cs - 6); }
      }
      ctx.strokeStyle = 'rgba(20,20,20,.55)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      for (let x = cs; x < 600; x += cs) D.line(ctx, x, 0, x, Hh, 2.5, r);
      for (let y = cs; y < Hh; y += cs) D.line(ctx, 0, y, 600, y, 2.5, r);
      // ---- kanan: papan tulis hitam dengan noda kapur ----
      ctx.fillStyle = '#161616'; ctx.fillRect(600, 0, 600, Hh);
      const r2 = D.rng(5);
      for (let k = 0; k < 140; k++) {
        ctx.strokeStyle = `rgba(255,255,255,${0.015 + r2() * 0.04})`; ctx.lineWidth = 20 + r2() * 60;
        const x = 600 + r2() * 600, y = r2() * Hh, a = r2() * Math.PI;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 120, y + Math.sin(a) * 60); ctx.stroke();
      }
      // ---- bingkai foto: kertas putih + garis tangan ----
      for (const s of this.slots) {
        H.rot(ctx, s.x + s.w / 2, s.y + s.h / 2, s.rot, () => {
          ctx.fillStyle = '#fff'; ctx.fillRect(-s.w / 2 - 16, -s.h / 2 - 16, s.w + 32, s.h + 32);
        });
      }
    },
    fg(ctx, W, Hh) {
      const { blue, orange, ink, chalk } = this, r = D.rng(3);
      // garis bingkai foto
      for (const s of this.slots) {
        const dark = s.x >= 600;
        H.rot(ctx, s.x + s.w / 2, s.y + s.h / 2, s.rot, () => {
          ctx.strokeStyle = dark ? '#fff' : ink; ctx.lineWidth = dark ? 5 : 7; ctx.lineCap = 'round';
          D.rect(ctx, -s.w / 2 - 16, -s.h / 2 - 16, s.w + 32, s.h + 32, 3, r);
          if (!dark) { ctx.lineWidth = 3; D.rect(ctx, -s.w / 2, -s.h / 2, s.w, s.h, 1.5, r); }
          else { ctx.lineWidth = 2.5; D.rect(ctx, -s.w / 2 - 9, -s.h / 2 - 9, s.w + 18, s.h + 18, 3, r); }
        });
      }

      // =================== STRIP KIRI (terang) ===================
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 600, Hh); ctx.clip();
      // lencana bulat kiri atas
      D.badge(ctx, 92, 70, 78, ['PANTAI', 'SAWARNA'], '#fff', ink, r);
      // sandal jepit di atas
      D.sandal(ctx, 330, 82, 1, -18, orange, ink, r);
      D.sandal(ctx, 445, 96, 1, 14, blue, ink, r);
      // label di antara foto 1 & 2
      D.tag(ctx, 548, 556, 'SUNSET CHASER', 'right', '#fff', ink, r);
      // pohon kelapa doodle
      D.coconut(ctx, 535, 975, 0.75, orange, ink, r);
      // tanggal miring
      H.rot(ctx, 98, 975, -12, () => {
        ctx.fillStyle = ink; ctx.fillRect(-90, -38, 190, 70);
        H.text(ctx, EVENT.dateShort, 5, 14, { font: '400 48px "Bebas Neue"', color: '#fff', align: 'center', ls: 3 });
      });
      // label foto 2 & 3
      D.tag(ctx, 548, 1385, 'OMBAK & PASIR', 'right', '#fff', ink, r);
      // gelembung awan + tulisan besar
      ctx.save(); ctx.fillStyle = '#fff'; ctx.strokeStyle = ink; ctx.lineWidth = 6;
      D.cloud(ctx, 235, 1592, 215, 160, r); ctx.restore();
      D.letters(ctx, "IT'S", 225, 1505, 50, blue, ink, r);
      D.letters(ctx, 'SAWARNA', 232, 1597, 62, blue, ink, r);
      D.letters(ctx, 'DAY!', 240, 1685, 70, blue, ink, r);
      D.smiley(ctx, 62, 1700, 36, orange, ink);
      // kepala doodle dengan kupluk oranye
      D.head(ctx, 515, 1690, 0.68, orange, ink, r);
      // ombak kecil coretan
      ctx.strokeStyle = blue; ctx.lineWidth = 5; D.wave(ctx, 20, 1795, 560, 10, 70);
      ctx.restore();

      // =================== STRIP KANAN (papan tulis) ===================
      ctx.save(); ctx.translate(600, 0); ctx.beginPath(); ctx.rect(0, 0, 600, Hh); ctx.clip();
      H.text(ctx, EVENT.group.toUpperCase() + ',', 40, 72, { font: '400 30px "Special Elite"', color: chalk, maxW: 360 });
      H.rot(ctx, 175, 118, -3, () => {
        ctx.fillStyle = chalk; ctx.fillRect(-140, -32, 280, 60);
        H.text(ctx, EVENT.date.toUpperCase(), 0, 14, { font: '400 40px "Bebas Neue"', color: '#161616', align: 'center', maxW: 260, ls: 1 });
      });
      D.badge(ctx, 520, 70, 70, ['TANJUNG', 'LAYAR'], 'rgba(0,0,0,0)', chalk, r, chalk);
      // tulisan vertikal di sisi
      H.rot(ctx, 30, 400, -90, () => H.text(ctx, 'PANTAI SAWARNA', 0, 10, { font: '400 30px "Bebas Neue"', color: chalk, align: 'center', ls: 4 }));
      H.rot(ctx, 572, 400, 90, () => H.text(ctx, 'LEBAK · BANTEN', 0, 10, { font: '400 30px "Bebas Neue"', color: chalk, align: 'center', ls: 4 }));
      // ledakan + papan selancar (garis kapur)
      ctx.strokeStyle = chalk; ctx.lineWidth = 4;
      D.burst(ctx, 470, 548, 62, 40, 11, '#161616', chalk, r);
      D.surfboard(ctx, 120, 560, 1, -28, chalk, r);
      // tahun besar bergaya garis
      H.rot(ctx, 140, 1000, -6, () => {
        H.text(ctx, String(EVENT.year), 0, 0, { font: '400 100px Anton', color: '#161616', align: 'center', stroke: chalk, sw: 3 });
      });
      // bola pantai
      D.beachball(ctx, 520, 600 + 330, 50, chalk, r);
      D.beachball(ctx, 505, 1385, 70, chalk, r);
      // bawah: ledakan bicara + pemandangan kapur Tanjung Layar
      ctx.save(); ctx.strokeStyle = chalk; ctx.lineWidth = 3;
      D.sceneChalk(ctx, 0, 1430, 300, 370, chalk, r); ctx.restore();
      D.burst(ctx, 420, 1615, 172, 140, 14, '#161616', chalk, r);
      D.letters(ctx, "IT'S", 405, 1560, 36, '#161616', chalk, r, 3);
      D.letters(ctx, 'SAWARNA', 420, 1628, 44, '#161616', chalk, r, 3);
      D.letters(ctx, 'DAY!!', 428, 1690, 50, '#161616', chalk, r, 3);
      ctx.restore();

    },
  },
  // ===================================================================
  //  TIKET PERTUNJUKAN: dua tiket teater merah, 4 foto
  {
    id: 'tiket', name: 'Tiket Pertunjukan', desc: 'Tiket teater merah · 4 foto (2 lembar)',
    w: 1200, h: 1800,
    slots: (() => { const s = []; for (const ox of [0, 600]) for (let k = 0; k < 4; k++) s.push({ x: ox + 72, y: 330 + k * 268, w: 456, h: 252, i: k }); return s; })(),
    red: '#6d0f15', cream: '#f8ecdd',
    bg(ctx, W, Hh) {
      const { red, cream } = this;
      ctx.fillStyle = red; ctx.fillRect(0, 0, W, Hh);
      ctx.fillStyle = 'rgba(0,0,0,.12)'; for (let x = 0; x < W; x += 40) ctx.fillRect(x, 0, 18, Hh);
      for (const ox of [0, 600]) {
        ctx.save(); ctx.translate(ox, 0);
        const x0 = 34, y0 = 40, w = 532, h = 1720;
        ctx.fillStyle = cream; ctx.fillRect(x0, y0, w, h);
        // gigitan tepi tiket (warna latar)
        ctx.fillStyle = red;
        for (let y = y0 + 70; y < y0 + h - 50; y += 46) for (const x of [x0, x0 + w]) { ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.fill(); }
        for (const [x, y] of [[x0, y0], [x0 + w, y0], [x0, y0 + h], [x0 + w, y0 + h]]) { ctx.beginPath(); ctx.arc(x, y, 34, 0, 7); ctx.fill(); }
        // garis tepi dalam
        ctx.strokeStyle = red; ctx.lineWidth = 3; ctx.strokeRect(x0 + 26, y0 + 22, w - 52, h - 44);
        ctx.lineWidth = 1.5; ctx.strokeRect(x0 + 34, y0 + 30, w - 68, h - 60);
        // bintang & judul
        const star = (cx, cy, r) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); };
        star(300, 104, 20); star(268, 112, 11); star(332, 112, 11);
        H.text(ctx, 'Sawarna Show', 300, 196, { font: '400 74px Lobster', color: red, align: 'center', maxW: 440 });
        // tabel kursi
        const ty = 222, tb = 318, L = 76, R = 524;
        ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(L, ty); ctx.lineTo(R, ty); ctx.moveTo(L, tb - 6); ctx.lineTo(R, tb - 6);
        ctx.moveTo(180, ty); ctx.lineTo(180, tb - 6); ctx.moveTo(282, ty); ctx.lineTo(282, tb - 6); ctx.moveTo(282, 270); ctx.lineTo(R, 270); ctx.stroke();
        H.text(ctx, 'Baris', 128, 252, { font: '400 26px "DM Serif Display"', color: red, align: 'center' });
        H.text(ctx, 'S1', 128, 302, { font: '400 46px "DM Serif Display"', color: red, align: 'center' });
        H.text(ctx, 'Sesi', 231, 252, { font: '400 26px "DM Serif Display"', color: red, align: 'center' });
        H.text(ctx, '0' + (ox ? 2 : 1), 231, 302, { font: '400 46px "DM Serif Display"', color: red, align: 'center' });
        H.text(ctx, EVENT.date, 403, 258, { font: '400 28px "DM Serif Display"', color: red, align: 'center', maxW: 226 });
        H.text(ctx, '17.30 WIB', 403, 302, { font: '400 30px "DM Serif Display"', color: red, align: 'center', ls: 2 });
        // bingkai foto
        for (let k = 0; k < 4; k++) { ctx.fillStyle = red; ctx.fillRect(66, 324 + k * 268, 468, 264); }
        // kaki tiket
        ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(L, 1408); ctx.lineTo(R, 1408); ctx.moveTo(L, 1462); ctx.lineTo(R, 1462); ctx.stroke();
        H.text(ctx, 'SIMPAN MOMEN TERBAIK  ★  SIMPAN MOMEN TERBAIK', 300, 1446, { font: '400 30px "Bebas Neue"', color: red, align: 'center', maxW: 440, ls: 1 });
        ctx.font = 'italic 900 92px "Playfair Display"'; const w1 = ctx.measureText('kkn').width;
        ctx.font = '700 84px Poppins'; const w2 = ctx.measureText('sawarna.').width, sc = Math.min(1, 430 / (w1 + w2 + 6)), sx = 300 - (w1 + w2 + 6) * sc / 2;
        ctx.save(); ctx.translate(sx, 1600); ctx.scale(sc, sc); ctx.fillStyle = red;
        ctx.font = 'italic 900 92px "Playfair Display"'; ctx.fillText('kkn', 0, 0);
        ctx.font = '700 84px Poppins'; ctx.fillText('sawarna.', w1 + 6, 0); ctx.restore();
        H.text(ctx, 'Pantai Sawarna · Lebak, Banten', 300, 1665, { font: '400 24px Poppins', color: red, align: 'center' });
        ctx.restore();
      }
    },
    fg() {},
  },

  // ===================================================================
  //  MAJALAH IKON: sampul majalah hijau-kuning, 2 foto
  {
    id: 'ikon', name: 'Majalah Ikon', desc: 'Sampul majalah hijau ceria · 2 foto',
    w: 1200, h: 1800,
    slots: [{ x: 50, y: 300, w: 1100, h: 730, i: 0 }, { x: 320, y: 1090, w: 560, h: 350, i: 1 }],
    G: '#1f4f25', Y: '#f8d63a', bgc: '#5aaa58',
    bg(ctx, W, Hh) {
      ctx.fillStyle = this.bgc; ctx.fillRect(0, 0, W, Hh); H.grain(ctx, W, Hh, 0.04, 4);
      const { G, Y } = this;
      H.text(ctx, '•  KKN SAWARNA PRESENT  •', 600, 72, { font: '400 40px "DM Serif Display"', color: G, align: 'center', ls: 2 });
      // label kiri
      ['LIBURAN', 'KE PANTAI,', 'PULANGNYA', 'GOSONG?'].forEach((t, k) => {
        ctx.font = '700 40px Poppins'; const w = ctx.measureText(t).width + 30;
        ctx.fillStyle = Y; ctx.fillRect(18, 1098 + k * 66, Math.min(w, 290), 54);
        H.text(ctx, t, 32, 1140 + k * 66, { font: '700 40px Poppins', color: G, maxW: 262 });
      });
      // label kanan
      H.text(ctx, 'WARGA UJUNG', 1170, 1128, { font: 'italic 900 34px "Playfair Display"', color: Y, align: 'right' });
      H.text(ctx, 'BANTEN', 1170, 1166, { font: 'italic 900 34px "Playfair Display"', color: Y, align: 'right' });
      ctx.fillStyle = Y; ctx.fillRect(915, 1184, 255, 5);
      H.text(ctx, 'PALING HITS', 1170, 1226, { font: '700 30px Poppins', color: Y, align: 'right' });
      H.text(ctx, 'SE-SAWARNA', 1170, 1260, { font: '700 30px Poppins', color: Y, align: 'right' });
      // kotak gambar karang
      ctx.fillStyle = Y; ctx.fillRect(915, 1290, 270, 170);
      ctx.save(); ctx.beginPath(); ctx.rect(915, 1290, 270, 170); ctx.clip();
      H.sun(ctx, 1125, 1340, 28, '#e8692f', false); H.tanjung(ctx, 945, 1432, 150, G); H.waves(ctx, 915, 1428, 270, 40, 5, 60, G);
      ctx.restore();
      // pita judul bawah
      ctx.fillStyle = Y; ctx.fillRect(400, 1500, 800, 110);
      H.text(ctx, 'MADJALAH SAWARNA', 790, 1580, { font: 'italic 900 76px "Playfair Display"', color: G, align: 'center', maxW: 740 });
      // label bawah kiri
      [['OGAH PULANG', 1676], ['BETAH DI PANTAI', 1732]].forEach(([t, y]) => {
        ctx.font = '700 32px Poppins'; const w = ctx.measureText(t).width + 26;
        ctx.fillStyle = Y; ctx.fillRect(40, y - 38, w, 48); H.text(ctx, t, 53, y, { font: '700 32px Poppins', color: G });
      });
      H.barcode(ctx, 420, 1645, 420, 110, G, 3);
      ['TREN:', 'BERGAYA', 'BANTEN'].forEach((t, k) => H.text(ctx, t, 1165, 1676 + k * 38, { font: 'italic 900 34px "Playfair Display"', color: G, align: 'right' }));
    },
    fg(ctx) {
      const { G, Y } = this;
      // perforasi tepi foto seperti perangko
      for (const s of this.slots) {
        ctx.fillStyle = this.bgc;
        for (let x = s.x + 16; x < s.x + s.w; x += 30) for (const y of [s.y, s.y + s.h]) { ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); }
        for (let y = s.y + 16; y < s.y + s.h; y += 30) for (const x of [s.x, s.x + s.w]) { ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); }
      }
      // judul menimpa tepi atas foto
      H.text(ctx, 'Ikon Sawarna!', 600, 300, { font: '400 168px "Abril Fatface"', color: Y, align: 'center', stroke: G, sw: 6, shadow: [8, 9, G], maxW: 1110 });
      H.sparkle(ctx, 492, 140, 26, Y);
      // bunga di sudut foto besar
      H.hibiscus(ctx, 62, 975, 80, '#e8692f', '#f5c518'); H.hibiscus(ctx, 120, 1040, 54, '#f39a3a', '#f5c518');
      H.hibiscus(ctx, 1140, 950, 84, '#e8692f', '#f5c518'); H.hibiscus(ctx, 1080, 1018, 54, '#f39a3a', '#f5c518');
      // pil "TAMPIL KECE"
      ctx.save(); ctx.fillStyle = '#f3ecc6'; ctx.strokeStyle = G; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(600, 1040, 225, 62, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
      H.text(ctx, 'TAMPIL KECE', 600, 1064, { font: '400 64px "Archivo Black"', color: Y, align: 'center', stroke: G, sw: 4, maxW: 400 });
      // ledakan "ANAK PANTAI"
      ctx.save(); ctx.fillStyle = Y; ctx.strokeStyle = G; ctx.lineWidth = 5; ctx.beginPath();
      for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16, rr = i % 2 ? 92 : 128; ctx.lineTo(200 + Math.cos(a) * rr, 1520 + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      H.text(ctx, 'ANAK', 200, 1508, { font: '400 46px "DM Serif Display"', color: G, align: 'center' });
      H.text(ctx, 'PANTAI', 200, 1556, { font: '400 46px "DM Serif Display"', color: G, align: 'center' });
    },
  },

  // ===================================================================
  //  KORAN "FOTO KITA": koran edisi khusus, 2 foto
  {
    id: 'fotokita', name: 'Koran Foto Kita', desc: 'Koran edisi khusus · 2 foto',
    w: 1200, h: 1800,
    slots: [{ x: 60, y: 440, w: 1080, h: 640, i: 0 }, { x: 60, y: 1235, w: 610, h: 470, i: 1 }],
    bg(ctx, W, Hh) {
      ctx.fillStyle = '#ecebe6'; ctx.fillRect(0, 0, W, Hh); H.grain(ctx, W, Hh, 0.05, 8);
      const ink = '#2a2a2a';
      ctx.fillStyle = ink; ctx.fillRect(60, 68, 400, 3); ctx.fillRect(740, 68, 400, 3);
      for (const [cx, sym] of [[160, 360], [1040, 840]]) {
        H.text(ctx, 'SPECIAL', cx, 122, { font: 'italic 900 34px "Playfair Display"', color: '#555', align: 'center' });
        H.text(ctx, 'EDITION', cx, 158, { font: 'italic 900 34px "Playfair Display"', color: '#555', align: 'center' });
        ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sym, 130, 18, 0, 7); ctx.stroke();
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(sym - Math.cos(a) * 10, 130 - Math.sin(a) * 10); ctx.lineTo(sym + Math.cos(a) * 10, 130 + Math.sin(a) * 10); ctx.stroke(); }
      }
      if (ASSETS.logo) { const lw = 280, lh = lw * ASSETS.logo.height / ASSETS.logo.width; ctx.drawImage(ASSETS.logo, 600 - lw / 2, 40, lw, lh); }
      ctx.fillStyle = ink; ctx.fillRect(60, 204, 1080, 7); ctx.fillRect(60, 218, 1080, 2);
      // judul tiga warna
      const words = [['FOTO', '#c8321f'], ['KITA', '#151515'], ['SAWARNA', '#1d3a8a']];
      ctx.font = '400 170px Anton'; const gap = 34, tw = words.reduce((a, [t]) => a + ctx.measureText(t).width, 0) + gap * 2, sc = Math.min(1, 1080 / tw);
      ctx.save(); ctx.translate(600 - tw * sc / 2, 400); ctx.scale(sc, sc); let x = 0;
      for (const [t, c] of words) { ctx.fillStyle = c; ctx.fillText(t, x, 0); x += ctx.measureText(t).width + gap; }
      ctx.restore();
      // kotak label
      ctx.fillStyle = '#fff'; ctx.fillRect(60, 1120, 610, 78); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.strokeRect(60, 1120, 610, 78);
      const parts = [['KAMU OMBAK', '#1d3a8a'], [' & ', '#222'], ['AKU PASIR', '#e09a16']];
      ctx.font = '400 58px "Bebas Neue"'; const pw = parts.reduce((a, [t]) => a + ctx.measureText(t).width, 0), ps = Math.min(1, 570 / pw);
      ctx.save(); ctx.translate(365 - pw * ps / 2, 1180); ctx.scale(ps, ps); let px = 0;
      for (const [t, c] of parts) { ctx.fillStyle = c; ctx.fillText(t, px, 0); px += ctx.measureText(t).width; } ctx.restore();
      // paragraf
      H.para(ctx, 'Foto Kita Sawarna mengingatkan bahwa kenangan terbaik tidak harus sempurna. Kadang, foto yang sedikit berantakan justru jadi bukti kita benar-benar hadir: tertawa, mengejar ombak, dan menikmati senja bersama.',
        715, 1118, 425, 40, '400 28px "DM Serif Display"', '#222');
      // kotak "now playing"
      ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.strokeRect(715, 1460, 425, 245);
      const g = ctx.createLinearGradient(735, 0, 1120, 0); g.addColorStop(0, '#1d3a8a'); g.addColorStop(1, '#e8edf7');
      ctx.fillStyle = g; ctx.fillRect(735, 1480, 385, 58);
      H.text(ctx, 'NOW PLAYING:', 750, 1524, { font: '400 42px "Bebas Neue"', color: '#fff', ls: 1 });
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(1090, 1509, 20, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(1083, 1498); ctx.lineTo(1099, 1509); ctx.lineTo(1083, 1520); ctx.fill();
      H.text(ctx, 'DEBUR OMBAK - KKN SAWARNA', 745, 1598, { font: '400 40px "Bebas Neue"', color: '#111', maxW: 370 });
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(765, 1656, 21, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ecebe6'; ctx.lineWidth = 3; for (const [r0, a] of [[13, 0.5], [8, 0.45]]) { ctx.beginPath(); ctx.arc(765, 1666, r0, Math.PI + a, -a); ctx.stroke(); }
      ctx.fillStyle = '#111'; let rr = 5;
      for (let bx = 800; bx < 1120; bx += 11) { rr = (rr * 9301 + 49297) % 233280; const bh = 8 + (rr % 40); ctx.fillRect(bx, 1656 - bh / 2, 6, bh); }
      ctx.fillStyle = ink; ctx.fillRect(60, 1735, 1080, 7); ctx.fillRect(60, 1749, 1080, 2);
    },
    fg(ctx) {
      ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
      for (const s of this.slots) ctx.strokeRect(s.x, s.y, s.w, s.h);
      H.text(ctx, 'Ombak Tak Pernah Bohong', 600, 470, { font: '400 92px Lobster', color: '#fff', align: 'center', stroke: '#1d3a8a', sw: 4, maxW: 1100 });
      H.starfish(ctx, 70, 1070, 120, '#f08a4b', 16);
      H.shell(ctx, 1132, 1060, 120, '#f6c3a0', -24);
    },
  },

  // ===================================================================
  //  PERANGKO: perangko vintage, 1 foto (cocok dengan background "Sunburst Kuning")
  {
    id: 'perangko', name: 'Perangko Sawarna', desc: 'Perangko vintage · 1 foto',
    w: 1200, h: 1800,
    slots: [{ x: 600 - 278, y: 990 - 398, w: 556, h: 796, i: 0, rot: -2 }],
    paper: '#e9e2d3',
    stamps: [
      { cx: 345, cy: 1090, w: 620, h: 840, rot: -12, frame: '#f2c632', inner: '#2f6b47', ray: '#3d7d55', ink: '#c9481f', title: 'Ombak', caption: 'TANJUNG LAYAR' },
      { cx: 860, cy: 1130, w: 620, h: 840, rot: 11, frame: '#f2c632', inner: '#d2402b', ray: '#e0573a', ink: '#c9481f', title: 'Senja', caption: 'PASIR PUTIH' },
      { cx: 600, cy: 990, w: 680, h: 920, rot: -2, frame: '#2747a8', inner: '#f6cf3a', ray: '#fadb63', ink: '#e8b21f', title: 'Pantai Sawarna', caption: '' },
    ],
    // satu perangko: kertas berlubang + bingkai + isi (digambar ke canvas sendiri lalu disimpan)
    stampCanvas(st, scene) {
      const c = document.createElement('canvas'); c.width = st.w; c.height = st.h; const x = c.getContext('2d');
      x.fillStyle = '#f7f2e6'; x.fillRect(0, 0, st.w, st.h);
      x.fillStyle = st.frame; x.fillRect(20, 20, st.w - 40, st.h - 40);
      x.save(); x.beginPath(); x.rect(62, 62, st.w - 124, st.h - 124); x.clip();
      x.fillStyle = st.inner; x.fillRect(0, 0, st.w, st.h);
      H.rays(x, st.w / 2, st.h * 0.55, 36, [st.ray, st.inner], st.h, 0);
      if (scene) { H.sun(x, st.w * 0.6, st.h * 0.5, st.w * 0.16, '#f7e7a0', false); H.tanjung(x, st.w * 0.22, st.h * 0.8, st.w * 0.5, 'rgba(20,15,15,.45)'); H.waves(x, 0, st.h * 0.8, st.w, st.h, 8, st.w / 3, 'rgba(20,15,15,.45)'); }
      x.restore();
      x.globalCompositeOperation = 'destination-out';
      for (let px = 0; px <= st.w; px += 30) for (const py of [0, st.h]) { x.beginPath(); x.arc(px, py, 11, 0, 7); x.fill(); }
      for (let py = 0; py <= st.h; py += 30) for (const px of [0, st.w]) { x.beginPath(); x.arc(px, py, 11, 0, 7); x.fill(); }
      return c;
    },
    // ornamen di atas isi perangko (koordinat tengah perangko)
    stampOverlay(ctx, st) {
      const w = st.w, h = st.h, ix = w / 2 - 62, iy = h / 2 - 62;
      ctx.save(); ctx.strokeStyle = '#f7f2e6'; ctx.lineWidth = 3; ctx.strokeRect(-w / 2 + 52, -h / 2 + 52, w - 104, h - 104);
      // ukiran sudut
      ctx.strokeStyle = st.ink; ctx.lineCap = 'round'; ctx.lineWidth = 7;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const cx = sx * (ix - 48), cy = sy * (iy - 48);
        ctx.beginPath(); for (let t = 0; t < Math.PI * 3.2; t += 0.15) { const r = 4 + t * 6; const px = cx + sx * Math.cos(t) * r, py = cy + sy * Math.sin(t) * r; t ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx * ix, cy + sy * 30); ctx.quadraticCurveTo(sx * (ix - 10), sy * (iy - 140), sx * (ix - 4), sy * (iy - 200)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + sx * 30, sy * iy); ctx.quadraticCurveTo(sx * (ix - 140), sy * (iy - 10), sx * (ix - 200), sy * (iy - 4)); ctx.stroke();
      }
      // tahun di pita atas
      H.text(ctx, String(EVENT.year), -w / 2 + 92, -h / 2 + 48, { font: '400 24px "DM Serif Display"', color: '#fff', align: 'center' });
      H.text(ctx, String(EVENT.year), w / 2 - 92, -h / 2 + 48, { font: '400 24px "DM Serif Display"', color: '#fff', align: 'center' });
      // tulisan samping
      for (const sx of [-1, 1]) H.rot(ctx, sx * (w / 2 - 41), 0, sx * 90, () => H.text(ctx, 'S A W A R N A', 0, 9, { font: '400 26px "DM Serif Display"', color: '#fff', align: 'center' }));
      // judul atas
      ctx.font = '400 40px "DM Serif Display"'; const tw = Math.min(w * 0.7, ctx.measureText(st.title).width + 60);
      H.fillRR(ctx, -tw / 2, -h / 2 + 82, tw, 62, 31, st.frame, '#f7f2e6', 3);
      H.text(ctx, st.title, 0, -h / 2 + 126, { font: '400 40px "DM Serif Display"', color: '#fff', align: 'center', maxW: tw - 30 });
      // bunga kecil
      ctx.strokeStyle = '#f29ac0'; ctx.lineWidth = 5;
      for (const sx of [-1, 1]) { const fx = sx * (ix - 46), fy = iy - 120; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(fx - Math.cos(a) * 16, fy - Math.sin(a) * 16); ctx.lineTo(fx + Math.cos(a) * 16, fy + Math.sin(a) * 16); ctx.stroke(); } }
      // pita bawah
      const cap = st.caption || (EVENT.group.toUpperCase() + ' ' + EVENT.year);
      ctx.font = '400 30px "DM Serif Display"'; const bw = Math.min(w * 0.78, ctx.measureText(cap).width + 60);
      ctx.fillStyle = st.frame; ctx.fillRect(-bw / 2, h / 2 - 140, bw, 58); ctx.strokeStyle = '#f7f2e6'; ctx.lineWidth = 3; ctx.strokeRect(-bw / 2 + 6, h / 2 - 134, bw - 12, 46);
      H.text(ctx, cap, 0, h / 2 - 100, { font: '400 30px "DM Serif Display"', color: '#fff', align: 'center', maxW: bw - 30 });
      ctx.restore();
    },
    bg(ctx, W, Hh) {
      ctx.fillStyle = this.paper; ctx.fillRect(0, 0, W, Hh); H.grain(ctx, W, Hh, 0.06, 2);
      ctx.strokeStyle = 'rgba(120,100,70,.08)'; ctx.lineWidth = 2;
      for (let y = 20; y < Hh; y += 14) { ctx.beginPath(); ctx.moveTo(0, y); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y + Math.sin(x / 90 + y) * 3); ctx.stroke(); }
      const green = '#1e4a30';
      H.text(ctx, 'Salam dari', 600, 120, { font: '400 40px "DM Serif Display"', color: '#3a3a30', align: 'center' });
      H.text(ctx, 'SAWARNA', 560, 320, { font: '400 200px "DM Serif Display"', color: green, align: 'center', maxW: 960 });
      H.rot(ctx, 905, 345, -8, () => H.text(ctx, 'Banten', 0, 0, { font: '400 120px Pacifico', color: green, align: 'center', stroke: this.paper, sw: 5 }));
      if (!this._cache) this._cache = this.stamps.map((st, k) => this.stampCanvas(st, k < 2));
      this.stamps.forEach((st, k) => {
        H.rot(ctx, st.cx, st.cy, st.rot, () => {
          H.shadow(ctx, 16, 8, 'rgba(60,40,20,.3)'); ctx.drawImage(this._cache[k], -st.w / 2, -st.h / 2); H.noShadow(ctx);
          if (k < 2) this.stampOverlay(ctx, st);
        });
      });
      H.text(ctx, 'SUKSES SELALU KKN SAWARNA', 60, 1740, { font: '400 40px "Bebas Neue"', color: '#2a2a22', ls: 2 });
      if (ASSETS.logo) { const lw = 200, lh = lw * ASSETS.logo.height / ASSETS.logo.width; ctx.drawImage(ASSETS.logo, 1140 - lw, 1752 - lh, lw, lh); }
    },
    fg(ctx) {
      const st = this.stamps[2];
      H.rot(ctx, st.cx, st.cy, st.rot, () => this.stampOverlay(ctx, st));
    },
  },
];

// Jumlah foto unik yang perlu diambil
for (const t of TEMPLATES) t.count = Math.max(...t.slots.map((s) => s.i)) + 1;

// Gambar foto ke slot (crop otomatis agar penuh)
function drawCover(ctx, img, s) {
  const iw = img.width, ih = img.height, sr = s.w / s.h, ir = iw / ih;
  let sx = 0, sy = 0, sw = iw, sh = ih;
  if (ir > sr) { sw = ih * sr; sx = (iw - sw) / 2; } else { sh = iw / sr; sy = (ih - sh) / 2; }
  ctx.save();
  if (s.rot) { ctx.translate(s.x + s.w / 2, s.y + s.h / 2); ctx.rotate(s.rot * Math.PI / 180); ctx.translate(-(s.x + s.w / 2), -(s.y + s.h / 2)); }
  if (s.r) H.rr(ctx, s.x, s.y, s.w, s.h, s.r); else { ctx.beginPath(); ctx.rect(s.x, s.y, s.w, s.h); }
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, s.x, s.y, s.w, s.h);
  ctx.restore();
}

// Render template lengkap. photos = array canvas (boleh null -> placeholder)
function renderTemplate(tpl, canvas, photos = [], scale = 1) {
  canvas.width = Math.round(tpl.w * scale); canvas.height = Math.round(tpl.h * scale);
  const ctx = canvas.getContext('2d');
  ctx.save(); ctx.scale(scale, scale);
  tpl.bg(ctx, tpl.w, tpl.h);
  H.noShadow(ctx);
  for (const s of tpl.slots) {
    const img = photos[s.i] || placeholderPhoto(Math.round(s.w / 2), Math.round(s.h / 2), s.i * 25);
    drawCover(ctx, img, s);
  }
  tpl.fg(ctx, tpl.w, tpl.h);
  ctx.restore();
  return canvas;
}

// ------------------------------- STIKER -------------------------------
const STICKERS = [
  ...['😎', '🕶️', '👑', '🎩', '🧢', '🌺', '🥥', '🌴', '🏄', '🐠', '🦀', '🐚', '⭐', '💖', '😂', '🤪', '🥳', '🔥', '✌️', '🌞', '🌊', '⛱️', '🍉', '🎉'].map((e) => ({ emoji: e })),
  { draw: (c, s) => H.sun(c, s / 2, s / 2, s * 0.32, C.sun) },
  { draw: (c, s) => H.starfish(c, s / 2, s / 2, s * 0.85, '#f08a4b', 10) },
  { draw: (c, s) => H.shell(c, s / 2, s / 2, s * 0.8, '#f6b38a', 0) },
  { draw: (c, s) => H.crab(c, s / 2, s * 0.58, s * 0.62) },
  { draw: (c, s) => H.hibiscus(c, s / 2, s / 2, s * 0.6) },
  { draw: (c, s) => { H.sun(c, s * 0.55, s * 0.55, s * 0.28, C.sun, false); H.tanjung(c, s * 0.1, s * 0.82, s * 0.8, C.navy); H.waves(c, 0, s * 0.8, s, s, 4, s / 3, C.ocean); } },
  { draw: (c, s) => H.palm(c, s * 0.3, s * 0.95, s * 0.45, '#2f6b3a') },
  { draw: (c, s) => H.curlWave(c, s * 0.55, s * 0.6, s * 0.8, C.ocean) },
  { draw: (c, s) => { if (ASSETS.logo) { const w = s * 0.95, h = w * ASSETS.logo.height / ASSETS.logo.width; c.drawImage(ASSETS.logo, (s - w) / 2, (s - h) / 2, w, h); } } },
  { draw: (c, s) => { if (ASSETS.logoBadge) c.drawImage(ASSETS.logoBadge, s * 0.05, s * 0.05, s * 0.9, s * 0.9); } },
  { draw: (c, s) => { H.fillRR(c, s * 0.05, s * 0.3, s * 0.9, s * 0.4, s * 0.2, '#ec5f48', '#1e1e2e', 4); H.text(c, 'HALO!', s / 2, s * 0.59, { font: `700 ${s * 0.22}px "Archivo Black"`, color: '#fff', align: 'center' }); } },
  { draw: (c, s) => { c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 5; c.beginPath(); c.ellipse(s / 2, s * 0.42, s * 0.44, s * 0.3, 0, 0, 7); c.moveTo(s * 0.3, s * 0.66); c.lineTo(s * 0.22, s * 0.9); c.lineTo(s * 0.45, s * 0.7); c.fill(); c.stroke(); H.text(c, 'Seru!!', s / 2, s * 0.5, { font: `400 ${s * 0.2}px Pacifico`, color: '#3f78b8', align: 'center' }); } },
];

function stickerCanvas(st, size = 240) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  if (st.emoji) { x.font = `${size * 0.8}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(st.emoji, size / 2, size * 0.54); }
  else st.draw(x, size);
  return c;
}
