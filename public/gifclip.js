// =====================================================================
//  GIF REKAMAN (menyatu dengan sesi foto)
//  Selama di layar kamera, 5 detik terakhir video selalu disimpan.
//  Saat jepret, rekaman 5 detik itu dipakai untuk foto tersebut.
//  GIF memakai frame template yang SAMA dengan foto: semua slot memutar
//  rekamannya bersamaan (maju saja), lalu berhenti sebentar di foto jepretan.
// =====================================================================
const Clip = {
  SECONDS: 5,
  FPS: 8,
  SRC_W: 480,          // lebar rekaman mentah per frame
  SCALE: 0.35,         // GIF = ukuran template x 0.35 (mis. 420x630)
  HOLD: 1500,          // lama berhenti di foto jepretan (ms)
  buf: [], last: 0,

  // dipanggil tiap frame dari loop kamera (setelah renderer.render())
  tick(renderer) {
    const now = performance.now();
    if (now - this.last < 1000 / this.FPS - 4) return;
    this.last = now;
    const src = renderer.canvas;
    if (!src.width) return;
    // buang frame yang lebih tua dari 5 detik; canvasnya dipakai ulang supaya hemat memori
    let c = null;
    while (this.buf.length && (now - this.buf[0].t > this.SECONDS * 1000 || this.buf.length >= this.SECONDS * this.FPS)) c = this.buf.shift().c;
    c = c || document.createElement('canvas');
    c.width = this.SRC_W; c.height = Math.round(this.SRC_W * src.height / src.width);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    this.buf.push({ c, t: now });
  },
  // ambil salinan rekaman 5 detik terakhir
  take() {
    const from = performance.now() - this.SECONDS * 1000;
    return this.buf.filter((f) => f.t >= from).map(({ c: f }) => {
      const c = document.createElement('canvas'); c.width = f.width; c.height = f.height; c.getContext('2d').drawImage(f, 0, 0); return c;
    }).map((c, i, arr) => { c.t = this.buf[this.buf.length - arr.length + i].t; return c; });
  },
  reset() { this.buf = []; },

  // Render semua frame GIF memakai template foto
  // tpl, clips[i] = rekaman foto ke-i, stills[i] = foto jepretan, drawExtra(ctx) untuk stiker
  async encode(tpl, clips, stills, drawExtra, onProgress) {
    const n = Math.max(0, ...clips.map((b) => (b ? b.length : 0)));
    if (!n) throw new Error('tidak ada rekaman');
    const { GIFEncoder, quantize, applyPalette } = await import('./vendor/gifenc/gifenc.mjs');
    const s = this.SCALE, total = n + 1, frames = [];
    // rekaman disejajarkan di akhir: semua slot sampai di momen jepret bersamaan
    for (let k = 0; k < total; k++) {
      const photos = stills.map((p, i) => {
        const b = clips[i];
        if (k === n || !b || !b.length) return p;              // frame terakhir = foto jepretan
        return b[Math.max(0, b.length - n + k)];
      });
      const c = renderTemplate(tpl, document.createElement('canvas'), photos, s);
      if (drawExtra) { const x = c.getContext('2d'); x.save(); x.scale(s, s); drawExtra(x); x.restore(); }
      frames.push(c);
      onProgress && onProgress((k + 1) / (total * 2 + 1));
      await new Promise((r) => setTimeout(r, 0));
    }
    const W = frames[0].width, Hh = frames[0].height, px = W * Hh * 4;
    const pixels = (c) => c.getContext('2d').getImageData(0, 0, W, Hh).data;
    // palet bersama dari beberapa frame
    const picks = [...new Set([0, 0.33, 0.66, 1].map((t) => Math.round(t * (total - 1))))];
    const sample = new Uint8Array(px * picks.length);
    picks.forEach((i, k) => sample.set(pixels(frames[i]), k * px));
    const palette = quantize(sample, 256);
    const gif = GIFEncoder();
    // jeda per frame mengikuti waktu rekaman asli (laptop lambat tetap 5 detik, bukan dipercepat)
    const longest = clips.reduce((a, b) => (b && b.length > (a ? a.length : 0) ? b : a), null);
    const span = longest.length > 1 && longest[0].t != null ? longest[longest.length - 1].t - longest[0].t : 0;
    const delay = span ? Math.min(500, Math.max(40, Math.round(span / (longest.length - 1)))) : Math.round(1000 / this.FPS);
    for (let k = 0; k < total; k++) {
      gif.writeFrame(applyPalette(pixels(frames[k]), palette), W, Hh,
        { palette: k === 0 ? palette : undefined, delay: k === total - 1 ? this.HOLD : delay, repeat: 0 });
      frames[k] = null;
      onProgress && onProgress((total + k + 1) / (total * 2 + 1));
      await new Promise((r) => setTimeout(r, 0));
    }
    gif.finish();
    onProgress && onProgress(1);
    return new Blob([gif.bytes()], { type: 'image/gif' });
  },
};
