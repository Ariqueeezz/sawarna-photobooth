# Photobooth Sawarna 📸🌊

Aplikasi photobooth offline bertema Pantai Sawarna. Jalan di laptop sendiri (localhost) dan memakai webcam yang terpasang.

## Cara menjalankan
1. Pastikan Node.js sudah terpasang.
2. Klik dua kali `start.bat`, atau jalankan `node server.js --open`.
3. Browser akan terbuka di http://localhost:8080. Izinkan akses kamera.

Hasil foto yang disimpan masuk ke folder `hasil/` (format JPG 1200×1800, siap cetak 4R).

## Fitur
- 11 frame: Sawarna Times (koran), Breaking News (majalah retro), Sunset Squad (sunburst),
  Strip Ombak (4 foto ×2 lembar), Kartu Pos (landscape), Polaroid Pantai, Doodle Sawarna (coretan tangan,
  3 foto ×2 lembar), Tiket Pertunjukan (tiket teater, 4 foto ×2 lembar), Majalah Ikon (2 foto),
  Koran Foto Kita (2 foto), Perangko Sawarna (1 foto — paling pas dengan background "Sunburst Kuning")
- Background virtual (latar di belakang orang diganti otomatis oleh AI, offline): Tirai Merah/Biru, Tirai Lampu,
  Sunset Sawarna, Pantai Siang, Bawah Laut, Retro, Sunburst Kuning, Lampu Pesta, Polos (putih/krem/biru/pink/hitam), Blur,
  atau gambar sendiri
- GIF otomatis: 5 detik terakhir sebelum tiap jepretan direkam, lalu digabung jadi GIF (diputar maju,
  berhenti sebentar di foto jepretan) dengan frame template yang sama seperti fotonya (stiker ikut)
- QR Download: setelah foto jadi, klik "Tampilkan QR" → pengunjung scan pakai HP lalu pilih download Gambar atau GIF
- 14 efek lucu (Muka Gendut, Kepala Mini, Pusaran, Ombak, Kembar, Kaleidoskop, Jelly Goyang, dll.)
- 10 filter warna (Senja, Laut, Jadul, Komik, Pop Art, Thermal, Sketsa, dll.)
- Hitung mundur 3/5/10 detik, mode "Auto semua", pilih kamera (webcam eksternal/DSLR via USB)
- Stiker yang bisa digeser, diperbesar & diputar; simpan, download, dan cetak
- Semua font & aset sudah lokal, jadi tetap jalan tanpa internet

## QR download ke HP
Di jendela QR ada dua mode:

**🌐 Internet (Cloudflare Tunnel):** pengunjung scan pakai kuota HP masing-masing, tanpa sambung Wi-Fi.
- Perlu `bin/cloudflared.exe` (gratis, unduh dari
  https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe,
  simpan sebagai `bin/cloudflared.exe`) dan laptop harus online (tethering HP cukup).
- `start.bat` otomatis membuat link `https://….trycloudflare.com` (berganti tiap dijalankan ulang; QR selalu memakai link terbaru).
- Foto tetap hanya di laptop, tidak diunggah ke cloud. Dari internet hanya halaman download yang bisa dibuka;
  aplikasi photobooth & penyimpanan tetap khusus laptop. Link download berisi kode acak 16 karakter.
- Matikan dengan `node server.js --open --no-tunnel`.

**📶 Wi-Fi Laptop (tanpa internet):** HP pengunjung sambung ke Wi-Fi/hotspot yang sama dengan laptop.
- Salin `wifi.example.json` jadi `wifi.json` lalu isi nama & password hotspot.
  Jendela QR akan menampilkan **QR 1** (sambung Wi-Fi otomatis) dan **QR 2** (download).
- Hotspot dari laptop: *Settings → Network & internet → Mobile hotspot* (samakan nama & password dengan `wifi.json`).
  Hotspot Windows biasanya maksimal ±8 HP sekaligus.
- Saat pertama kali menjalankan server, Windows bisa menanyakan izin firewall untuk Node.js → pilih **Allow** (jaringan Private).

Gambar & GIF tiap sesi tersimpan di folder `hasil/`, dan halaman downloadnya hanya bisa dibuka lewat link acak dari QR.

## Mengubah teks acara
Edit objek `EVENT` di bagian atas `public/templates.js` (nama kelompok, akun IG).

## Tips background virtual
- Pertama kali dipilih, AI butuh beberapa detik untuk dimuat.
- Hasil paling rapi jika cahaya cukup terang dan latar asli tidak terlalu ramai.
- Model AI: MediaPipe Selfie Segmentation (`public/vendor/mediapipe/`), lisensi Apache 2.0.
- Encoder GIF: gifenc (`public/vendor/gifenc/`), lisensi MIT.
- QR code: qrcode-generator (`public/vendor/qrcode/`), lisensi MIT.
