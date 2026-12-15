// =====================================================================
//  GIF BOOMERANG (menyatu dengan sesi foto)
//  Di detik terakhir hitung mundur tiap jepretan, kamera merekam burst
//  singkat. GIF memakai frame template yang SAMA dengan foto: semua slot
//  foto bergerak maju-mundur bersamaan (stiker ikut tampil).
// =====================================================================
const Boom = {
  FRAMES: 9, INTERVAL: 85, DELAY: 70,
  SRC_W: 640,          // lebar rekaman mentah per frame
  SCALE: 0.4,          // GIF = ukuran template x 0.4 (mis. 480x720)

  // Rekam satu burst (~0,75 detik) dari canvas kamera (sudah berisi efek & background)
  async record(renderer) {
    const frames = [];
    for (let k = 0; k < this.FRAMES; k++) {
      const t0 = performance.now();
      renderer.render();
      const src = renderer.canvas, c = document.createElement('canvas');
      c.width = this.SRC_W; c.height = Math.round(this.SRC_W * src.height / src.width);
      c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
      frames.push(c);
      await new Promise((r) => setTimeout(r, Math.max(0, this.INTERVAL - (performance.now() - t0))));
    }
    return frames;
  },

  // Render semua frame GIF memakai template foto
  // tpl, bursts[i] = frame rekaman foto ke-i, stills[i] = foto jepretan, drawExtra(ctx) untuk stiker
  async encode(tpl, bursts, stills, drawExtra, onProgress) {
    const n = Math.max(0, ...bursts.map((b) => (b ? b.length : 0)));
    if (!n) throw new Error('tidak ada rekaman');
    const { GIFEncoder, quantize, applyPalette } = await import('./vendor/gifenc/gifenc.mjs');
    const s = this.SCALE, frames = [];
    for (let k = 0; k < n; k++) {
      const photos = stills.map((p, i) => { const b = bursts[i]; return b && b.length ? b[Math.min(k, b.length - 1)] : p; });
      const c = renderTemplate(tpl, document.createElement('canvas'), photos, s);
      if (drawExtra) { const x = c.getContext('2d'); x.save(); x.scale(s, s); drawExtra(x); x.restore(); }
      frames.push(c);
      onProgress && onProgress((k + 1) / (n * 2 + 1));
      await new Promise((r) => setTimeout(r, 0));
    }
    const W = frames[0].width, Hh = frames[0].height, px = W * Hh * 4;
    const pixels = (c) => c.getContext('2d').getImageData(0, 0, W, Hh).data;
    // palet bersama dari beberapa frame
    const picks = [...new Set([0, 0.5, 1].map((t) => Math.round(t * (n - 1))))];
    const sample = new Uint8Array(px * picks.length);
    picks.forEach((i, k) => sample.set(pixels(frames[i]), k * px));
    const palette = quantize(sample, 256);
    const idx = [];
    for (let k = 0; k < n; k++) {
      idx.push(applyPalette(pixels(frames[k]), palette));
      onProgress && onProgress((n + k + 1) / (n * 2 + 1));
      await new Promise((r) => setTimeout(r, 0));
    }
    // maju lalu mundur
    const order = [...idx.keys(), ...[...idx.keys()].reverse().slice(1, -1)];
    const gif = GIFEncoder();
    order.forEach((i, k) => gif.writeFrame(idx[i], W, Hh, { palette: k === 0 ? palette : undefined, delay: this.DELAY, repeat: 0 }));
    gif.finish();
    onProgress && onProgress(1);
    return new Blob([gif.bytes()], { type: 'image/gif' });
  },
};
