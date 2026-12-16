// =====================================================================
//  BACKGROUND VIRTUAL: latar di belakang orang diganti memakai AI
//  pemisah orang (MediaPipe Selfie Segmentation) yang jalan offline.
// =====================================================================

// ---------- gambar latar (canvas, digambar sesuai rasio kamera) ----------
function bgCurtain(ctx, w, h, base) {
  const [r, g, b] = base;
  const folds = 11;
  for (let x = 0; x < w; x += 2) {
    const t = x / w;
    const f = Math.sin(t * folds * Math.PI * 2) * 0.5 + 0.5;
    const f2 = Math.sin(t * folds * 2.3 * Math.PI * 2 + 1) * 0.5 + 0.5;
    const k = 0.35 + 0.55 * Math.pow(f, 1.6) + 0.1 * f2;
    ctx.fillStyle = `rgb(${r * k | 0},${g * k | 0},${b * k | 0})`;
    ctx.fillRect(x, 0, 2, h);
  }
  // gelap di atas & bawah
  const v = ctx.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, 'rgba(0,0,0,.45)'); v.addColorStop(0.25, 'rgba(0,0,0,0)'); v.addColorStop(0.8, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
  // lampu sorot
  const s = ctx.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, w * 0.55);
  s.addColorStop(0, 'rgba(255,230,200,.28)'); s.addColorStop(1, 'rgba(255,230,200,0)');
  ctx.fillStyle = s; ctx.fillRect(0, 0, w, h);
  // valance (kain atas berlekuk) + rumbai emas
  const n = 6, sw = w / n, vh = h * 0.12;
  for (let i = 0; i < n; i++) {
    const g2 = ctx.createLinearGradient(0, 0, 0, vh + sw * 0.25);
    g2.addColorStop(0, `rgb(${r * 0.5 | 0},${g * 0.5 | 0},${b * 0.5 | 0})`); g2.addColorStop(1, `rgb(${r * 0.9 | 0},${g * 0.9 | 0},${b * 0.9 | 0})`);
    ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(i * sw, 0); ctx.lineTo((i + 1) * sw, 0);
    ctx.lineTo((i + 1) * sw, vh * 0.6); ctx.quadraticCurveTo((i + 0.5) * sw, vh * 1.7, i * sw, vh * 0.6); ctx.fill();
    ctx.strokeStyle = '#e0b34a'; ctx.lineWidth = h * 0.012; ctx.setLineDash([h * 0.006, h * 0.006]);
    ctx.beginPath(); ctx.moveTo((i + 1) * sw, vh * 0.6); ctx.quadraticCurveTo((i + 0.5) * sw, vh * 1.7, i * sw, vh * 0.6); ctx.stroke(); ctx.setLineDash([]);
  }
}

function bgStudio(ctx, w, h, c1, c2) {
  const g = ctx.createRadialGradient(w / 2, h * 0.4, h * 0.1, w / 2, h * 0.5, w * 0.75);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const f = ctx.createLinearGradient(0, h * 0.75, 0, h);
  f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,.12)');
  ctx.fillStyle = f; ctx.fillRect(0, 0, w, h);
}

function bgSunset(ctx, w, h) {
  H.scene(ctx, 0, 0, w, h, { sky1: '#ffcf8a', sky2: '#f59060', sky3: '#d9604f', rock: '#3a2638', ink: '#3a2638', palm: false });
  H.palm(ctx, w * 0.05, h * 1.0, h * 0.32, '#3a2638', 1);
  // pantulan matahari di air
  ctx.fillStyle = 'rgba(255,230,170,.55)';
  for (let k = 0; k < 7; k++) { const y = h * (0.82 + k * 0.025), ww = w * (0.16 - k * 0.015); ctx.fillRect(w * 0.55 - ww / 2, y, ww, h * 0.008); }
  H.palm(ctx, w * 0.95, h * 1.0, h * 0.27, '#3a2638', -1);
  H.gull(ctx, w * 0.75, h * 0.18, h * 0.03, 'rgba(60,30,40,.7)');
}

function bgDayBeach(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h * 0.55); g.addColorStop(0, '#4aa3e8'); g.addColorStop(1, '#bfe6fb');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  for (const [cx, cy, s] of [[0.18, 0.16, 1], [0.7, 0.1, 1.3], [0.45, 0.25, 0.8]]) {
    for (const [dx, dy, r] of [[0, 0, 0.05], [0.04, -0.02, 0.06], [0.09, 0, 0.045], [0.045, 0.015, 0.05]]) { ctx.beginPath(); ctx.arc(w * (cx + dx * s), h * (cy + dy * s), h * r * s, 0, 7); ctx.fill(); }
  }
  H.sun(ctx, w * 0.88, h * 0.12, h * 0.07, '#fff3b0');
  H.tanjung(ctx, w * 0.6, h * 0.56, h * 0.32, '#5c6b7d');
  const sea = ctx.createLinearGradient(0, h * 0.52, 0, h * 0.72); sea.addColorStop(0, '#1d79b8'); sea.addColorStop(1, '#3fc1c9');
  ctx.fillStyle = sea; ctx.fillRect(0, h * 0.55, w, h * 0.2);
  H.foamLine(ctx, 0, h * 0.62, w, h * 0.006, w / 6, 'rgba(255,255,255,.6)', h * 0.006);
  ctx.fillStyle = '#f3dcae'; ctx.beginPath(); ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 8) ctx.lineTo(x, h * 0.72 + Math.sin(x / w * 9) * h * 0.012); ctx.lineTo(w, h); ctx.fill();
  H.foamLine(ctx, 0, h * 0.72, w, h * 0.012, w / 4.5, 'rgba(255,255,255,.95)', h * 0.012);
  H.palm(ctx, w * 0.06, h * 1.0, h * 0.34, '#2f6b3a', 1);
  // payung pantai
  ctx.save(); ctx.translate(w * 0.86, h * 0.68);
  ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = h * 0.01; ctx.beginPath(); ctx.moveTo(0, -h * 0.17); ctx.lineTo(h * 0.03, h * 0.2); ctx.stroke();
  const cols = ['#e2483d', '#fff', '#e2483d', '#fff', '#e2483d', '#fff'];
  for (let i = 0; i < 6; i++) { ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.moveTo(0, -h * 0.2); ctx.arc(0, -h * 0.08, h * 0.16, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); ctx.fill(); }
  ctx.restore();
  H.starfish(ctx, w * 0.3, h * 0.9, h * 0.07, '#f08a4b', 20);
  H.shell(ctx, w * 0.7, h * 0.92, h * 0.06, '#f6c3a0', -10);
}

function bgUnderwater(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3fc1d9'); g.addColorStop(1, '#0b3d6e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) { const x = w * (0.05 + i * 0.15); const lg = ctx.createLinearGradient(0, 0, 0, h); lg.addColorStop(0, 'rgba(255,255,255,.18)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w * 0.05, 0); ctx.lineTo(x + w * 0.12, h); ctx.lineTo(x + w * 0.02, h); ctx.fill(); }
  ctx.restore();
  let r = 3; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, 3 + rnd() * h * 0.015, 0, 7); ctx.stroke(); }
  // rumput laut
  for (let i = 0; i < 9; i++) {
    const x = w * (i < 5 ? i * 0.05 : 0.75 + (i - 5) * 0.06); ctx.strokeStyle = i % 2 ? '#2e8b57' : '#3aa76d'; ctx.lineWidth = h * 0.02; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, h); for (let k = 1; k <= 6; k++) ctx.lineTo(x + Math.sin(k + i) * h * 0.03, h - k * h * 0.07); ctx.stroke();
  }
  // ikan
  const fish = (x, y, s, c, dir) => { ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.55, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-s * 0.8, 0); ctx.lineTo(-s * 1.5, -s * 0.5); ctx.lineTo(-s * 1.5, s * 0.5); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 0.5, -s * 0.1, s * 0.15, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s * 0.53, -s * 0.1, s * 0.07, 0, 7); ctx.fill(); ctx.restore(); };
  fish(w * 0.15, h * 0.3, h * 0.05, '#ffb347', 1); fish(w * 0.85, h * 0.4, h * 0.06, '#ff6f91', -1); fish(w * 0.8, h * 0.2, h * 0.035, '#ffe066', -1); fish(w * 0.2, h * 0.6, h * 0.04, '#7bdff2', 1);
  ctx.fillStyle = '#f3dcae'; ctx.beginPath(); ctx.ellipse(w / 2, h * 1.05, w * 0.7, h * 0.12, 0, 0, 7); ctx.fill();
  H.starfish(ctx, w * 0.62, h * 0.96, h * 0.07, '#f08a4b', 10); H.shell(ctx, w * 0.38, h * 0.97, h * 0.05, '#fbe3d0', 15);
}

function bgSunburst(ctx, w, h) {
  ctx.fillStyle = '#5d7fd8'; ctx.fillRect(0, 0, w, h);
  H.rays(ctx, w / 2, h * 0.55, 24, ['#f59e4c', '#5d7fd8'], w * 1.2, -0.05);
  const rg = ctx.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, h * 0.6); rg.addColorStop(0, 'rgba(255,230,160,.6)'); rg.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
  [[0.08, 0.15, 0.04], [0.9, 0.2, 0.05], [0.15, 0.8, 0.035], [0.86, 0.78, 0.045]].forEach(([x, y, s]) => H.sparkle(ctx, w * x, h * y, h * s, '#fff'));
}

// Sinar kuning seperti latar perangko vintage (pasangan frame Perangko Sawarna)
function bgYellowBurst(ctx, w, h) {
  ctx.fillStyle = '#f6cf3a'; ctx.fillRect(0, 0, w, h);
  H.rays(ctx, w / 2, h * 0.62, 40, ['#fadb63', '#f6cf3a'], Math.hypot(w, h), 0);
  const rg = ctx.createRadialGradient(w / 2, h * 0.62, 0, w / 2, h * 0.62, h * 0.7); rg.addColorStop(0, 'rgba(255,250,215,.55)'); rg.addColorStop(1, 'rgba(255,250,215,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
}

function bgBokeh(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1a1036'); g.addColorStop(1, '#3a1d4f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const cols = ['255,200,120', '255,120,160', '140,200,255', '255,240,180', '200,150,255'];
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i++) {
    const x = rnd() * w, y = rnd() * h, s = h * (0.02 + rnd() * 0.07), c = cols[i % cols.length];
    const rg = ctx.createRadialGradient(x, y, 0, x, y, s); rg.addColorStop(0, `rgba(${c},.55)`); rg.addColorStop(0.8, `rgba(${c},.3)`); rg.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

function bgFairyLights(ctx, w, h) {
  // tirai tipis krem + lampu tumbler
  for (let x = 0; x < w; x += 2) {
    const k = 0.86 + 0.14 * (Math.sin(x / w * 40) * 0.5 + 0.5);
    ctx.fillStyle = `rgb(${250 * k | 0},${238 * k | 0},${220 * k | 0})`; ctx.fillRect(x, 0, 2, h);
  }
  ctx.globalCompositeOperation = 'lighter';
  for (let line = 0; line < 14; line++) {
    const x0 = w * (line + 0.5) / 14;
    for (let k = 0; k < 12; k++) {
      const x = x0 + Math.sin(k * 1.3 + line) * w * 0.006, y = h * (0.04 + k * 0.08 + (line % 2) * 0.03);
      const rg = ctx.createRadialGradient(x, y, 0, x, y, h * 0.03); rg.addColorStop(0, 'rgba(255,210,120,.9)'); rg.addColorStop(0.25, 'rgba(255,190,90,.45)'); rg.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, h * 0.03, 0, 7); ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

const BACKGROUNDS = [
  { id: 'none', name: 'Asli' },
  { id: 'blur', name: 'Blur' },
  { id: 'tirai-merah', name: 'Tirai Merah', draw: (c, w, h) => bgCurtain(c, w, h, [190, 28, 40]) },
  { id: 'tirai-biru', name: 'Tirai Biru', draw: (c, w, h) => bgCurtain(c, w, h, [40, 90, 170]) },
  { id: 'tirai-lampu', name: 'Tirai Lampu', draw: bgFairyLights },
  { id: 'sunset', name: 'Sunset Sawarna', draw: bgSunset },
  { id: 'pantai', name: 'Pantai Siang', draw: bgDayBeach },
  { id: 'laut', name: 'Bawah Laut', draw: bgUnderwater },
  { id: 'retro', name: 'Retro', draw: bgSunburst },
  { id: 'sunburst-kuning', name: 'Sunburst Kuning', draw: bgYellowBurst },
  { id: 'bokeh', name: 'Lampu Pesta', draw: bgBokeh },
  { id: 'putih', name: 'Polos Putih', draw: (c, w, h) => bgStudio(c, w, h, '#ffffff', '#dfe3e8') },
  { id: 'krem', name: 'Polos Krem', draw: (c, w, h) => bgStudio(c, w, h, '#fbf1de', '#e2cfa8') },
  { id: 'biru', name: 'Polos Biru', draw: (c, w, h) => bgStudio(c, w, h, '#cfe6fb', '#7fa9d6') },
  { id: 'pink', name: 'Polos Pink', draw: (c, w, h) => bgStudio(c, w, h, '#ffe1ea', '#f2a7bd') },
  { id: 'hitam', name: 'Polos Hitam', draw: (c, w, h) => bgStudio(c, w, h, '#3a3a40', '#0c0c10') },
  { id: 'upload', name: 'Gambar Sendiri' },
];

function renderBackground(bg, w, h, img) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d');
  if (bg.draw) bg.draw(ctx, w, h);
  else if (img) { // cover-fit gambar upload
    const s = Math.max(w / img.width, h / img.height), iw = img.width * s, ih = img.height * s;
    ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
  }
  return c;
}

// ---------------------- AI pemisah orang (offline) ----------------------
const Seg = {
  seg: null, loading: null, small: document.createElement('canvas'), buf: null, lastTs: 0,
  load() {
    if (this.loading) return this.loading;
    this.loading = (async () => {
      const base = location.origin + '/vendor/mediapipe';
      const { FilesetResolver, ImageSegmenter } = await import('./vendor/mediapipe/vision_bundle.mjs');
      const files = await FilesetResolver.forVisionTasks(base + '/wasm');
      const opts = (delegate) => ({
        baseOptions: { modelAssetPath: base + '/selfie_segmenter.tflite', delegate },
        runningMode: 'VIDEO', outputConfidenceMasks: true, outputCategoryMask: false,
      });
      try { this.seg = await ImageSegmenter.createFromOptions(files, opts('GPU')); }
      catch (e) { console.warn('GPU gagal, pakai CPU', e); this.seg = await ImageSegmenter.createFromOptions(files, opts('CPU')); }
      return true;
    })();
    this.loading.catch(() => { this.loading = null; });
    return this.loading;
  },
  // Kembalikan mask Uint8 (255 = orang) untuk frame video saat ini
  run(video) {
    if (!this.seg || !video.videoWidth) return null;
    const w = 512, h = Math.round(512 * video.videoHeight / video.videoWidth);
    if (this.small.width !== w || this.small.height !== h) { this.small.width = w; this.small.height = h; this.buf = null; }
    this.small.getContext('2d').drawImage(video, 0, 0, w, h);
    let ts = performance.now(); if (ts <= this.lastTs) ts = this.lastTs + 1; this.lastTs = ts;
    let out = null;
    this.seg.segmentForVideo(this.small, ts, (res) => {
      const masks = res.confidenceMasks; if (!masks || !masks.length) return;
      const m = masks[masks.length - 1], f = m.getAsFloat32Array(), mw = m.width, mh = m.height;
      if (!this.buf || this.buf.length !== f.length) this.buf = new Uint8Array(f.length);
      const b = this.buf;
      for (let i = 0; i < f.length; i++) b[i] = (b[i] * 0.35 + f[i] * 255 * 0.65) | 0; // halus antar-frame
      out = { data: b, w: mw, h: mh };
    });
    return out;
  },
};
