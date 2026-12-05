Overlay Chat TikTok LIVE - Portable Windows x64

1. Ekstrak ZIP ini ke folder.
2. Klik dua kali start-hidden.vbs agar panel terbuka tanpa terminal.
   Gunakan start.bat jika ingin melihat log untuk troubleshooting.
3. Masukkan username TikTok LIVE tanpa @, lalu klik Mulai.
   Masukkan "test" untuk mencoba overlay tanpa LIVE.
4. Gunakan bagian Kustomisasi CSS overlay untuk mengubah tampilan chat.
   Tekan Simpan CSS; perubahan langsung terlihat pada overlay.
   Di panduan CSS, unggah PNG dekorasi milik sendiri jika diperlukan.
5. Tunggu status Tunnel menjadi "ready", lalu salin link HTTPS ke sumber
   Link di TikTok LIVE Studio.
6. Untuk OBS, tambahkan sumber Browser dengan alamat http://127.0.0.1:3000.
7. Tekan Hentikan untuk mengakhiri sesi. Tekan Tutup aplikasi untuk menutup
   server sepenuhnya.

Paket ini menyertakan Node.js dan Cloudflare Tunnel; instalasi terpisah tidak
diperlukan. Koneksi internet tetap diperlukan. Link Quick Tunnel bersifat
publik dan sementara, serta berubah tiap sesi. Jangan bagikan link tersebut.
CSS kustom disimpan pada custom.css di folder aplikasi.
Aset PNG dekorasi disimpan pada folder assets di folder aplikasi.

Jika muncul pesan bahwa port sudah digunakan, hentikan aplikasi lain yang
memakai port 3000 atau 3001 sebelum menjalankan paket ini.

Lihat README.md untuk panduan lengkap. Lisensi runtime ada di folder licenses.
