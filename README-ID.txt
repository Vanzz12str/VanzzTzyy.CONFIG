VANZZ TZYY - PANDUAN SINGKAT

Isi paket:
- index.html, style.css, app.js: website katalog + dashboard owner.
- config.js: tempat URL dan anon/public key Supabase.
- supabase.sql: tabel, keamanan RLS, bucket gambar, dan penghitung klik.
- Jangan pernah memasukkan service_role key ke website.

LANGKAH AKTIVASI
1. Buat project di https://supabase.com (minta bantuan orang tua/wali untuk akun/pembayaran bila diperlukan).
2. Buka Project Settings > API. Salin Project URL dan anon/public key.
3. Isi dua nilai di config.js. Jangan gunakan service_role/secret key.
4. Buka SQL Editor > New query. Salin seluruh isi supabase.sql, lalu Run.
5. Buka Authentication > Users > Add user. Buat email dan password owner. Matikan public sign-ups di Authentication settings agar orang lain tidak bebas mendaftar.
6. Setelah user dibuat, salin UID user tersebut.
7. Kembali ke SQL Editor dan jalankan:
   insert into public.owner_users (user_id) values ('GANTI-DENGAN-UID-OWNER');
   Ganti teks di dalam tanda kutip dengan UID asli.
8. Uji lokal atau unggah semua file website ke layanan hosting statis (misalnya Netlify).
9. Setelah situs online, buka tombol Owner dan login memakai akun yang dibuat.

PENTING:
- Jangan bagikan password atau UID owner ke publik.
- Jangan pernah menaruh service_role key di config.js.
- Kategori Terpopuler otomatis diurutkan berdasarkan jumlah klik pada tombol "Buka link".
  Angka ini adalah jumlah klik, bukan konfirmasi unduhan selesai.
- Tombol Buka link membuka tautan yang kamu masukkan. Pastikan tautan aman dan kamu punya izin membagikannya.
- Domain piyoconfig.my.id belum dibeli/diaktifkan. Setelah punya domain, atur DNS/domain custom di layanan hosting.
- Kartu produk dan statistik baru muncul setelah Supabase dikonfigurasi dan owner mengunggah konten.


CATATAN AKUN OWNER:
- Username tampilan yang diminta: Vanzz Owner.
- Supabase Auth menggunakan alamat email + password, bukan username saja.
- Buat user melalui Authentication > Users di project milikmu.
- Jangan menaruh password di file website, chat, atau SQL publik.
- Password yang pernah dikirim melalui chat sebaiknya diganti dengan password baru yang unik.
- Setelah akun dibuat, masukkan UID akun ke tabel public.owner_users sesuai petunjuk di atas.
