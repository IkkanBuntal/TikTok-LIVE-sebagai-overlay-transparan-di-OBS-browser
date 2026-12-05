# TikTok LIVE Chat Overlay

Aplikasi Node.js sederhana untuk menampilkan chat TikTok LIVE sebagai overlay transparan di OBS Studio. Server membaca chat dari LIVE yang ditentukan, lalu mengirim nama pengguna dan isi pesan ke halaman overlay secara real time melalui WebSocket.

## Yang dibutuhkan

- Windows, macOS, atau Linux
- Node.js versi LTS (disarankan) dan npm
- OBS Studio jika ingin menampilkan overlay saat streaming
- Username akun TikTok yang sedang LIVE untuk mode LIVE

## Instalasi dan cara pakai cepat (Windows)

Launcher ini membuka panel kontrol lokal di browser. Untuk versi portable tanpa instalasi, lihat bagian **Membuat ZIP portable Windows** di bawah.

1. Pasang [Node.js versi LTS](https://nodejs.org/) jika belum ada.
2. Unduh ZIP proyek dari GitHub dan ekstrak, atau clone repo ini. Buka folder proyek.
3. Klik kanan folder, pilih **Open in Terminal**, lalu pasang dependensi satu kali:

   ```sh
   npm install
   ```

4. Pasang Cloudflare Tunnel (`cloudflared`) agar dapat membuat link HTTPS sementara:

   ```powershell
   winget install --id Cloudflare.cloudflared
   ```

   Quick Tunnel gratis dan tidak memerlukan akun Cloudflare. Jika sudah terpasang di lokasi standar Windows `C:\Program Files (x86)\cloudflared\cloudflared.exe`, aplikasi akan menemukannya otomatis.
5. Klik dua kali `start-hidden.vbs` agar panel terbuka tanpa jendela terminal. Gunakan `start.bat` atau `npm start` bila ingin melihat log untuk troubleshooting. Panel kontrol terbuka di `http://127.0.0.1:3001`.
6. Masukkan username TikTok yang sedang LIVE (tanpa `@`), lalu tekan **Mulai**. Untuk mencoba tanpa LIVE, masukkan `test`.
7. Tunggu status **Tunnel: ready** dan link HTTPS tampil. Tekan **Salin link**, lalu masukkan link tersebut ke sumber **Link** di TikTok LIVE Studio.
8. Biarkan aplikasi tetap berjalan selama digunakan. Tekan **Hentikan** untuk mengakhiri sesi LIVE; tekan **Tutup aplikasi** untuk mematikan server dan tunnel sepenuhnya.

Jika `cloudflared` dipasang di lokasi lain, atur variabel lingkungan `CLOUDFLARED_PATH` ke lokasi file executable-nya. Jika tombol Mulai menampilkan error `spawn cloudflared ENOENT`, pasang Cloudflare Tunnel atau atur variabel tersebut.

Jika port `3000` atau `3001` sedang dipakai aplikasi lain, hentikan aplikasi itu terlebih dahulu. Atau, tentukan port lain saat menjalankan aplikasi, misalnya di PowerShell: `$env:OVERLAY_PORT=3100; $env:CONTROL_PORT=3101; npm start`.

## Kustomisasi CSS lewat panel

Di panel kontrol, tulis aturan CSS pada bagian **Kustomisasi CSS overlay**, lalu tekan **Simpan CSS**. Perubahannya langsung diterapkan pada overlay yang sedang terbuka, termasuk sumber overlay di TikTok LIVE Studio. Buka **Selector yang didukung dan contoh CSS** untuk melihat contoh yang bisa dimasukkan ke editor.

```css
.msg { background: #fdf8e2; color: #5c4632; border-radius: 12px; }
.user { color: #8b5e3c; }
#chat { gap: 10px; }
```

Selector overlay yang tersedia: `.msg` (kartu dan teks pesan), `.user` (nama pengguna), `#chat` (posisi/jarak), `.badges`, `.badge`, dan `.badge-label` (badge TikTok). Elemen dekoratif dapat dibuat dengan `::before`/`::after`, dan animasi dengan `@keyframes`. Panel menyediakan contoh sederhana, contoh bunga emoji bergerak, serta unggah gambar PNG transparan (maksimal 2 MB). Setelah mengunggah, contoh CSS di panel memakai `/assets/decoration.png`. File aset disimpan lokal di folder `assets` dan akan ikut dimasukkan ke ZIP portable jika tersedia. Link tunnel bersifat publik; jangan unggah gambar pribadi.

CSS kustom tersimpan pada `custom.css` di folder aplikasi dan tetap berlaku setelah aplikasi dimulai ulang. Tekan **Reset ke bawaan** untuk menghapus aturan kustom. CSS ini tidak dimasukkan ke Git; saat membuat ZIP portable, aturan lokal akan ikut disertakan jika file `custom.css` tersedia.

## Menggunakan ZIP portable di laptop lain

ZIP portable Windows x64 berisi runtime Node.js, dependensi, dan `cloudflared.exe`. Di laptop tujuan, ekstrak ZIP lalu klik dua kali `start-hidden.vbs` untuk menjalankan aplikasi tanpa terminal. Gunakan `start.bat` bila perlu melihat log. Tombol **Tutup aplikasi** di panel menutup server tersembunyi dengan aman. Node.js dan Cloudflare Tunnel tidak perlu dipasang terpisah. Laptop tetap perlu Windows 64-bit dan koneksi internet. Link Quick Tunnel baru dibuat setiap sesi dan bersifat publik/sementara.

## Membuat ZIP portable Windows

Di komputer pembuat, pastikan Node.js/npm dan Cloudflare Tunnel sudah terpasang, lalu jalankan:

```powershell
npm run portable:win
```

File `dist\TikTokChatOverlay-Windows-x64.zip` akan dibuat. ZIP ini menyertakan lisensi runtime dan tunnel di folder `licenses`, serta mempertahankan file lisensi dependensi di `node_modules`.

## Menjalankan overlay

Panel kontrol menjalankan overlay lokal di `http://127.0.0.1:3000`. Gunakan alamat ini sebagai sumber Browser di OBS.

Mode `test` atau username LIVE bisa dijalankan dari panel kontrol. Cara lama dari terminal juga masih didukung:

```sh
node server.js test
node server.js nama_akun
```

Jika memakai cara lama ini, server menyediakan overlay di `http://127.0.0.1:3000` tanpa panel kontrol dan tanpa tunnel otomatis.

## Memasang overlay di OBS Studio

1. Jalankan server dengan mode tes atau username LIVE seperti di atas. Biarkan terminal tetap terbuka.
2. Di OBS, pada bagian **Sources**, klik **+** lalu pilih **Browser**.
3. Beri nama sumber, lalu masukkan URL:

   ```text
   http://localhost:3000
   ```

4. Atur lebar dan tinggi sesuai kanvas streaming, misalnya `1920` × `1080`, lalu klik **OK**.
5. Pindahkan dan ubah ukuran sumber di kanvas OBS sesuai kebutuhan.
6. Untuk mengubah tampilan, gunakan editor CSS di panel kontrol; perubahan diterapkan langsung ke overlay yang tersambung.

Latar overlay transparan. Pesan terbaru tampil di bagian kiri bawah; maksimal 12 pesan ditampilkan sekaligus. Nama pengguna diberi warna merah muda. Badge asli yang dikirim TikTok pada data chat ditampilkan di samping nama (maksimal 5 per pengguna); badge hanya muncul jika tersedia di event tersebut.

## Memasang di TikTok LIVE Studio

Panel kontrol membuat Cloudflare Quick Tunnel secara otomatis. Masukkan URL `https://...trycloudflare.com` yang ditampilkan sebagai sumber **Link** di TikTok LIVE Studio. URL tunnel bersifat publik dan sementara: siapa pun yang memilikinya dapat membuka overlay serta melihat chat yang ditampilkan. Jangan bagikan link; tekan **Hentikan** setelah selesai. Link baru akan dibuat saat aplikasi dijalankan kembali.

## Cara kerjanya

- `server.js` menyajikan halaman overlay pada port `3000` dan membuka koneksi WebSocket pada endpoint `/ws`.
- Panel kontrol berjalan lokal pada port `3001`; port ini tidak diteruskan ke tunnel. Tunnel hanya diarahkan ke overlay pada port `3000`.
- Dalam mode LIVE, `tiktok-live-connector` menerima event chat dari LIVE dan meneruskannya ke overlay.
- Dalam mode `test`, server mengirim chat contoh setiap dua detik tanpa perlu membuka LIVE.
- `overlay.html` menerima chat, badge, dan perubahan CSS dari panel kontrol melalui WebSocket.

## Catatan

- Server dan panel kontrol hanya mendengarkan pada `127.0.0.1`; panel kontrol tidak diekspos melalui tunnel.
- Koneksi chat LIVE bergantung pada layanan TikTok dan library pihak ketiga `tiktok-live-connector`; perubahan layanan TikTok dapat memengaruhi koneksi.
- Proyek ini hanya menampilkan chat. Proyek tidak mengirim pesan atau mengendalikan akun TikTok.
