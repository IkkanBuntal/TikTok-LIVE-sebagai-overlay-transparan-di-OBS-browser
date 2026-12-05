# TikTok LIVE Chat Overlay

Aplikasi Node.js sederhana untuk menampilkan chat TikTok LIVE sebagai overlay transparan di OBS Studio. Server membaca chat dari LIVE yang ditentukan, lalu mengirim nama pengguna dan isi pesan ke halaman overlay secara real time melalui WebSocket.

## Yang dibutuhkan

- Windows, macOS, atau Linux
- Node.js versi LTS (disarankan) dan npm
- OBS Studio jika ingin menampilkan overlay saat streaming
- Username akun TikTok yang sedang LIVE untuk mode LIVE

## Instalasi

1. Unduh atau clone proyek ini, lalu buka terminal di folder proyek.
2. Pasang dependensi:

   ```sh
   npm install
   ```

3. Jalankan mode tes untuk memastikan overlay berfungsi:

   ```sh
   node server.js test
   ```

4. Buka `http://localhost:3000` di browser. Pesan tes akan muncul setiap dua detik.
5. Hentikan server dengan `Ctrl+C` setelah selesai mencoba.

## Menggunakan chat TikTok LIVE

Jalankan server dengan username akun TikTok yang sedang LIVE (tanpa `@`):

```sh
node server.js username_tiktok
```

Contoh:

```sh
node server.js nama_akun
```

Saat server berhasil berjalan, terminal menampilkan alamat overlay `http://localhost:3000`. Jika koneksi ke LIVE gagal, periksa pesan error di terminal dan pastikan username benar serta akun sedang LIVE.

## Memasang di OBS Studio

1. Jalankan server dengan mode tes atau username LIVE seperti di atas. Biarkan terminal tetap terbuka.
2. Di OBS, pada bagian **Sources**, klik **+** lalu pilih **Browser**.
3. Beri nama sumber, lalu masukkan URL:

   ```text
   http://localhost:3000
   ```

4. Atur lebar dan tinggi sesuai kanvas streaming, misalnya `1920` × `1080`, lalu klik **OK**.
5. Pindahkan dan ubah ukuran sumber di kanvas OBS sesuai kebutuhan.
6. Untuk mengubah tampilan, edit `overlay.html`, lalu refresh sumber Browser di OBS.

Latar overlay transparan. Pesan terbaru tampil di bagian kiri bawah; maksimal 12 pesan ditampilkan sekaligus. Nama pengguna diberi warna merah muda. Badge asli yang dikirim TikTok pada data chat ditampilkan di samping nama (maksimal 5 per pengguna); badge hanya muncul jika tersedia di event tersebut.

## Memasang di TikTok LIVE Studio

TikTok LIVE Studio dapat menolak alamat lokal seperti `localhost` atau `127.0.0.1`. Untuk mencobanya, jalankan server LIVE, lalu di terminal kedua buat URL HTTPS sementara dengan Cloudflare Tunnel:

```sh
cloudflared tunnel --url http://127.0.0.1:3000
```

Masukkan URL `https://...trycloudflare.com` yang muncul di terminal sebagai sumber **Link** di TikTok LIVE Studio. Biarkan server dan tunnel tetap berjalan selama LIVE; hentikan tunnel dengan `Ctrl+C` setelah selesai.

URL tunnel bersifat publik. Siapa pun yang memilikinya dapat melihat overlay dan chat yang ditampilkan, jadi jangan bagikan URL dan jangan biarkan tunnel berjalan saat tidak digunakan.

## Cara kerjanya

- `server.js` menyajikan halaman overlay pada port `3000` dan membuka koneksi WebSocket pada endpoint `/ws`.
- Dalam mode LIVE, `tiktok-live-connector` menerima event chat dari LIVE dan meneruskannya ke overlay.
- Dalam mode `test`, server mengirim chat contoh setiap dua detik tanpa perlu membuka LIVE.
- `overlay.html` menerima pesan dan badge TikTok, lalu menampilkannya tanpa memuat ulang halaman.

## Catatan

- Server hanya mendengarkan pada `127.0.0.1`, sehingga alamat tersebut ditujukan untuk digunakan di komputer yang menjalankan server.
- Koneksi chat LIVE bergantung pada layanan TikTok dan library pihak ketiga `tiktok-live-connector`; perubahan layanan TikTok dapat memengaruhi koneksi.
- Proyek ini hanya menampilkan chat. Proyek tidak mengirim pesan atau mengendalikan akun TikTok.
