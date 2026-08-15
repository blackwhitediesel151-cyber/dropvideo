# DropVideo — Render Free

## Deploy langsung ke Render

- New → Web Service
- Connect repo
- Build Command: `npm install`
- Start Command: `npm start`
- Instance: Free

Render Web Service harus listen pada `process.env.PORT`; project ini memakai itu dan bind ke `0.0.0.0`.

### Tidak ada penyimpanan video

Project tidak membuat D1/KV/R2/database/persistent disk dan tidak menulis video ke filesystem.

Alur:
1. `/api/resolve` meminta metadata/direct media URL dari resolver.
2. Browser menerima URL tersebut.
3. Tombol Download membuka `/download`, lalu server mengembalikan HTTP 302 ke direct media URL.
4. File video dikirim dari sumber media ke browser, bukan disimpan di Render.

Catatan: karena redirect menuju domain media eksternal, browser menentukan apakah URL tersebut dibuka inline atau diunduh berdasarkan header dari sumber. Render tidak mem-proxy isi video pada jalur ini.

Render Free memakai filesystem ephemeral dan dapat spin down setelah 15 menit idle. Free service juga memiliki batas outbound bandwidth; lihat dokumentasi Render untuk batas terbaru.

Gunakan hanya untuk konten publik yang memang berhak Anda unduh dan sesuai ketentuan platform/pemilik konten.

## Render settings

Create a **Web Service** on Render.

- Runtime: Node
- Build Command: `npm install`
- Start Command: `npm start`
- Instance: Free
- No environment variables required.

`express` is already included in `package.json`, so Render installs it automatically.
