# FMIPA Connect

Portal layanan mahasiswa FMIPA Universitas Negeri Malang:
Info Lomba, Info Beasiswa, Info Pelatihan, Kanal Pengaduan, dan Cari Teman Lomba,
plus panel admin untuk pengurus.

Website ini berupa HTML, CSS, dan JavaScript biasa (tanpa framework), dengan database Supabase.

```
fmipa-connect/
├── index.html            ← situs mahasiswa
├── admin.html            ← panel admin pengurus
├── assets/
│   ├── css/style.css
│   ├── img/logo.svg      ← logo FMIPA Connect (orisinal)
│   ├── img/logo-um.webp  ← logo UM (dari file yang kamu unggah)
│   └── js/
│       ├── config.js     ← ⚙️ pengaturan Supabase & kontak
│       ├── org.js        ← ⚙️ isi beranda: kabinet, visi misi, pengurus, departemen, proker, agenda, prestasi
│       ├── data.js       ← koneksi Supabase + mode demo
│       ├── ui.js         ← komponen tampilan bersama
│       ├── app.js        ← halaman mahasiswa
│       ├── admin.js      ← halaman admin
│       ├── bso-config.js ← ⚙️ daftar sub divisi + pertanyaan formulir pendaftaran
│       └── bso-page.js   ← mesin halaman sub divisi (dipakai bersama)
├── gsc5/, komipa/, …     ← satu folder per sub divisi: index.html, admin.html, app.js
│                           (lihat bagian "Halaman sub divisi")
├── tools/bso-template/   ← cetakan halaman sub divisi baru
├── supabase/schema.sql   ← tabel, keamanan (RLS), dan fungsi database
├── supabase/bso.sql      ← tabel & hak akses sub divisi
├── supabase/bso-umum.sql ← tabel dashboard umum sub divisi
└── supabase/bso/         ← tabel khusus tiap sub divisi (salin dari _template.sql)
```

## Kalau tampilannya polos / berantakan

Itu tandanya `index.html` dibuka sendirian tanpa folder `assets/`, misalnya langsung diklik dari dalam zip atau hanya file itu yang diunggah ke hosting.
Ada dua cara:

1. **Ekstrak zip dulu** (klik kanan → *Extract All*), lalu buka `index.html` dari folder hasil ekstrak. Saat hosting, unggah seluruh isi folder.
2. Pakai versi **satu file** di folder `dist/` (`index.html` dan `admin.html`). CSS, JavaScript, dan logo sudah ada di dalam file, jadi bisa dibuka dari mana saja.
   Kalau kamu mengubah kode, buat ulang versi ini dengan `python tools/build-satu-file.py`.

## Setelah mengubah kode

Di `index.html` dan `admin.html`, setiap file CSS/JS dipanggil dengan `?v=...` (misalnya `style.css?v=20261109b`).
Ganti angka itu setiap kali file CSS/JS diubah supaya browser pengunjung langsung memuat versi baru, bukan versi lama yang tersimpan (GitHub Pages menyimpan cache sekitar 10 menit).
Perubahan lewat Panel Admin → Edit situs tidak perlu langkah ini.

## Mode demo vs mode asli

Selama `SUPABASE_URL` di `assets/js/config.js` masih kosong, website berjalan dalam **mode demo**:
data contoh, tersimpan di browser masing-masing. Akun demo:

| Peran | Email | Kata sandi |
|---|---|---|
| Admin | admin@demo.id | admin123 |
| Mahasiswa | nadia@demo.id / rafi@demo.id / sekar@demo.id | demo123 |

Mode demo cocok untuk presentasi. Untuk dipakai seluruh mahasiswa, sambungkan ke Supabase.

## Menyambungkan ke Supabase (± 15 menit)

1. Buat akun dan proyek baru di https://supabase.com (paket gratis cukup). Pilih region **Southeast Asia (Singapore)**.
2. Buka **SQL Editor → New query**, salin seluruh isi `supabase/schema.sql`, lalu klik **Run**.
3. Buka **Project Settings → API**, salin **Project URL** dan **anon public key** ke `assets/js/config.js`:
   ```js
   SUPABASE_URL: "https://xxxxx.supabase.co",
   SUPABASE_ANON_KEY: "eyJhbGciOi...",
   ```
   Anon key memang aman ditaruh di situs; keamanan data dijaga oleh aturan RLS di `schema.sql`.
4. **Authentication → URL Configuration**: isi *Site URL* dengan alamat situsmu (misalnya `https://fmipa-connect.netlify.app`).
5. (Opsional) Hanya email kampus yang boleh daftar: isi `EMAIL_DOMAIN_KAMPUS: "um.ac.id"` di config.js,
   dan aktifkan blok nomor 7 di `schema.sql` supaya pembatasan juga berlaku di server.

### Menjadikan pengurus sebagai admin

1. Pengurus mendaftar seperti mahasiswa biasa di situs.
2. Di SQL Editor Supabase jalankan (ganti emailnya):
   ```sql
   insert into public.admins (user_id, peran)
   select id, 'admin' from auth.users where email = 'email.pengurus@students.um.ac.id';
   ```
3. Pengurus membuka `admin.html` dan masuk.

Tetapkan sedikit saja admin yang boleh membaca Kanal Pengaduan (misalnya Ketua BEM dan Kadep Advokesma),
karena laporan kekerasan bersifat sangat rahasia.

## Halaman Sub Divisi

Enam sub divisi punya halaman dan panel admin sendiri, tetapi tetap satu situs, satu database, dan satu akun mahasiswa.
Alamatnya langsung di belakang alamat situs, misalnya `bemfmipa2026.vercel.app/gsc5`:

| Sub divisi | Departemen | Alamat | Panel admin |
|---|---|---|---|
| Science Entrepreneur | Hubeks | `/science-entrepreneur` | `/science-entrepreneur/admin.html` |
| Kharisma | Kesma | `/kharisma` | `/kharisma/admin.html` |
| KOMIPA | Seniora | `/komipa` | `/komipa/admin.html` |
| GSC-5 | Seniora | `/gsc5` | `/gsc5/admin.html` |
| Aswa | Seniora | `/aswa` | `/aswa/admin.html` |
| FS2T | Riskel | `/fs2t` | `/fs2t/admin.html` |

Link ke keenam sub divisi ada di footer situs utama. Semua sub divisi otomatis punya **Pengumuman**, **Pendaftaran anggota** (buka/tutup, terima/tolak, pesan untuk pendaftar, unduh CSV), dan **Pengaturan**.
Mekanisme khusus tiap sub divisi ditulis di `<slug>/app.js` (misalnya `gsc5/app.js`).

### Memasang di Supabase

Jalankan `supabase/bso.sql` di SQL Editor **setelah** `schema.sql`.

### Hak akses bertingkat

| Tingkat | Bisa mengelola | Cara memberi akses |
|---|---|---|
| Admin pusat | Semua sub divisi + situs utama + Kanal Pengaduan | tabel `admins` (lihat di atas) |
| Admin departemen | Semua sub divisi di departemennya (misalnya Kadep Seniora → KOMIPA, GSC-5, Aswa) | `insert into public.bso_admins (user_id, departemen_bem) select id, 'Seniora' from auth.users where email = '...';` |
| Admin sub divisi | Hanya sub divisi itu | `insert into public.bso_admins (user_id, bso) select id, 'gsc5' from auth.users where email = '...';` |

Admin departemen dan admin sub divisi **tidak** bisa membuka panel admin utama, Kanal Pengaduan, atau data sub divisi lain.
Hanya admin pusat yang bisa menambah atau mencabut admin sub divisi.

Akun demo (mode demo): `komipa@demo.id`, `gsc5@demo.id`, `aswa@demo.id`, `kharisma@demo.id`, `fs2t@demo.id`,
`science-entrepreneur@demo.id`, dan `kadep.seniora@demo.id`, semuanya dengan kata sandi `demo123`.

### Dashboard umum sub divisi

Beranda bergaya BEM, Tentang, Kalender, Link Kegiatan, Berita Acara, Pengumuman anggota, panel pengurus, dan **Tema & Warna**. Satu mesin dipakai bersama; aktif hanya di folder yang memuat berkasnya.

| Berkas | Isi |
|---|---|
| `assets/js/bso-umum.js` | halaman publik, menu, kalender, tema |
| `assets/js/bso-umum-data.js` | simpan/baca data (Supabase atau demo) |
| `assets/js/bso-umum-panel.js` | panel pengurus (khusus `admin.html`) |
| `assets/css/bso-umum.css` | gaya halaman publik dan panel |
| `supabase/bso-umum.sql` | tabel `bso_profil`, `bso_kegiatan`, `bso_link`, `bso_berita_acara`, `bso_kabar`, `bso_anggota` (kolom `bso` = slug) dan RLS-nya |

**Database.** Jalankan `supabase/bso-umum.sql` di SQL Editor setelah `schema.sql` dan `bso.sql`. Biarkan *Confirm email* menyala: hak baca anggota dicocokkan dari email akun yang sudah dikonfirmasi.

**Memasang di satu folder** (jangan pakai `buat-bso.py` untuk folder yang punya berkas khusus, karena HTML-nya ditulis ulang):

1. Di `index.html` dan `admin.html`, setelah `bso.css` dan sebelum CSS khusus: `<link rel="stylesheet" href="../assets/css/bso-umum.css?v=20261225a">`
2. Setelah `ui.js` dan sebelum `app.js`: `bso-umum-data.js`, lalu `bso-umum.js`; di `admin.html` tambah `bso-umum-panel.js`.
3. Naikkan `?v=` untuk `bso-config.js` dan `bso-page.js`.

**Setelan** ditulis di entri sub divisi pada `bso-config.js`: `tema`, `umum`, dan isian profil (daftar lengkap di komentar atas berkas itu). Isian yang disimpan pengurus di panel menang atas `bso-config.js`.

**Sambungan di `<slug>/app.js`** (`FC.bsoExt`, semua opsional):

| Nama | Guna |
|---|---|
| `publik: [{ id, judul, sub, menu, penuh, ikon, render(el, ctx) }]` | halaman khusus; tampil di menu dan Beranda. Lebih dari 2 halaman dikumpulkan dalam satu menu |
| `admin: [{ id, judul, ikon, grup, lencana(ctx), render(el, ctx) }]` | menu tambahan di panel; `lencana` mengembalikan angka |
| `beranda(el, ctx)`, `ringkasan(el, ctx)` | bagian tambahan di Beranda dan di Ringkasan panel |
| `kegiatan(ctx)` atau `acara(ctx)` | acara baca-saja untuk Kalender: `[{ judul, tanggal, tanggal_selesai, jam, selesai, tempat, jenis, format, isi, link, href }]` (boleh `async`) |

Id bawaan yang tidak boleh dipakai halaman khusus: publik `tentang program kalender link berita-acara kabar kontak`, panel `ringkasan kalender link berita kabar anggota pendaftaran pengumuman profil tema`.
`ctx.ui` tidak berubah. Tambahan: `ctx.anggota` (benar bila yang masuk adalah anggota) dan `ctx.umum`, misalnya `await ctx.umum.kegiatan()`, `ctx.umum.kalender(el, { rows })`, `await ctx.umum.daftar("link")`. `ctx.umum` tidak ada di folder yang belum memasang dashboard.
Di CSS khusus, pakai variabel warna (`--lime --cream --text --muted --dim --line --line-2 --glass --bg-2 --bg-deep --ink`), jangan kode warna langsung, supaya ikut berganti saat tema diubah.

### Science Entrepreneur: Unit Usaha, member, dan poin SE

Jalankan `supabase/bso/science-entrepreneur.sql` di SQL Editor (setelah `schema.sql` dan `bso.sql`).
Produk & harga diubah di `science-entrepreneur/katalog.js`. Alurnya: member/pemesan mengisi form di situs,
bayar manual ke admin SE, lalu admin SE menandai lunas di panel admin (tab **Pesanan** dan **Member**).
Poin (cashback 10%, saldo awal kartu 15.000) hanya berubah lewat fungsi database, tidak bisa diubah langsung dari browser.

### Aturan supaya aman

1. **Pengurus sub divisi hanya mengubah folder `<slug>/` miliknya.** File di `assets/`, `supabase/`, dan `tools/` dipakai bersama; ubah lewat tim IT pusat.
   Isi username GitHub di `.github/CODEOWNERS` lalu nyalakan *Require review from Code Owners* di pengaturan branch `main`.
2. **Tabel khusus sub divisi** dibuat dari `supabase/bso/_template.sql`: nama tabel diawali slug (`gsc5_...`) dan setiap kebijakan RLS memakai `is_admin_bso('<slug>')`.
3. **`service_role` key dan akses SQL Editor Supabase hanya dipegang tim IT pusat.** Pengurus sub divisi cukup memakai panel admin.

### Menambah sub divisi baru

1. Tambahkan entrinya di `assets/js/bso-config.js`.
2. Tambahkan barisnya di `supabase/bso.sql` (bagian 1), lalu jalankan ulang file itu di Supabase.
3. Jalankan `python tools/buat-bso.py <slug>`. Perintah ini membuat folder `<slug>/`; `app.js` yang sudah ada tidak akan ditimpa.
4. Tambahkan link-nya di footer `index.html` (bagian `footer-bso`).

Slug tidak boleh sama dengan folder situs utama (`assets`, `supabase`, `tools`, `dist`).

Setelah mengganti angka `?v=` di `index.html`, jalankan `python tools/buat-bso.py` supaya semua halaman sub divisi ikut memakai versi baru.

## Deploy ke Netlify (gratis)

1. Buka https://app.netlify.com/drop.
2. Seret folder `fmipa-connect` ke halaman itu. Situs langsung online.
3. Ganti nama situs di **Site configuration → Change site name**.
4. Jangan lupa isi alamat situs itu di Supabase (langkah 4 di atas).

Alternatif: GitHub Pages, Vercel, atau hosting cPanel kampus. Cukup unggah semua file apa adanya.

## Mengedit situs tanpa kode (Panel Admin → Edit situs)

Setelah masuk ke `admin.html` sebagai admin, buka bagian **Edit situs** di menu kiri:

| Menu | Yang bisa diubah |
|---|---|
| Tampilan | Nama situs, subjudul, logo situs, logo kampus/organisasi, warna (6 pilihan palet siap pakai atau atur sendiri), huruf judul dan isi |
| Profil Kabinet | Nama organisasi, kabinet, tagline, periode, deskripsi, foto bersama, visi, misi, nilai, angka statistik, label "CONTOH" |
| Beranda | Link video YouTube, program kerja unggulan, kalender kegiatan, prestasi |
| Pengurus Inti | Nama, jabatan, foto, LinkedIn |
| Departemen | Tambah/hapus departemen, foto, deskripsi, fokus, program kerja, anggota + LinkedIn |
| Kontak | WhatsApp, email, Instagram, alamat, Google Maps, kontak Satgas |

Foto otomatis dikecilkan sebelum diunggah. Klik **Simpan perubahan** di bar bawah; perubahan langsung tampil untuk semua pengunjung.
Tombol **Kembalikan seluruh situs ke isi bawaan** mengembalikan semuanya ke isi `org.js`.

Satu-satunya hal yang tetap diatur lewat file adalah koneksi Supabase di `config.js` (cukup sekali saat pemasangan).
File `org.js` sekarang berfungsi sebagai isi bawaan/cadangan.

## Isi bawaan (assets/js/org.js)

Beranda (hero, video profil, program unggulan, kalender, prestasi, layanan, kontak) dan halaman **About** (siapa kami, arah gerak/visi misi, struktur kepengurusan, pengurus inti) mengambil isinya dari `assets/js/org.js`:

- **pengurusInti**: nama, jabatan, foto, dan `linkedin` (link profil lengkap). Nama saat ini masih contoh.
- **departemen**: deskripsi, fokus, `proker` (nama + deskripsi, tampil di halaman departemen), dan `anggota` (kepala, wakil, staff, masing-masing dengan foto dan `linkedin`). Halaman tiap departemen terbuka saat kartu departemen di About diklik.
- Tombol LinkedIn yang belum diisi tampil redup selama `TANDAI_CONTOH: true`, dan disembunyikan saat `false`.
- **program**: program kerja unggulan (masih contoh, silakan sesuaikan).
- **agenda**: isi seperti `{ tanggal: "2027-02-14", judul: "Rapat Kerja", tempat: "Aula FMIPA" }` dan kegiatan langsung muncul di kalender.
- **prestasi**: poster ucapan selamat (masih contoh).
- Foto: simpan di `assets/img/` (format .webp atau .jpg, maksimal ±300 KB), lalu isi kolom `foto`, misalnya `foto: "assets/img/pengurus/ketua.webp"`.
- Setelah semua contoh diganti, ubah `TANDAI_CONTOH: true` menjadi `false` supaya label "CONTOH" hilang.

## Yang perlu diganti

Semua ada di `assets/js/config.js`:

- `KONTAK`: nomor WhatsApp, email, Instagram, dan link Google Maps BEM FMIPA.
- `SATGAS.kontak` dan `SATGAS.link`: kontak resmi **Satgas PPK UM** (tampil di halaman laporan kekerasan).
- `LOGO_UM_URL`: taruh file logo resmi UM di `assets/img/` (misalnya `logo-um.png`) lalu isi path-nya.
  Logo akan muncul di samping logo FMIPA Connect.

Lainnya:

- Foto kegiatan untuk bagian "Tentang" di beranda (cari teks `[Ganti dengan foto kegiatan BEM FMIPA`) di `assets/js/app.js`.
- Info lomba, beasiswa, dan pelatihan diisi lewat **Panel Admin → Info**. Data contoh hanya ada di mode demo.

## Cara kerja fitur

**Info Lomba / Beasiswa / Pelatihan**: admin menambah info; mahasiswa memfilter per kategori, mencari,
dan melihat tenggat. Dari detail lomba, mahasiswa bisa langsung membuat lowongan tim untuk lomba itu.

**Kanal Pengaduan**: tiga jenis laporan (kekerasan, penurunan UKT, aspirasi lain). Laporan kekerasan bisa anonim;
nama dan NIM tidak disimpan. Setiap laporan mendapat kode `FC-XXXXXXXX` untuk cek status. Mahasiswa tidak bisa membaca
tabel pengaduan sama sekali; hanya admin. Admin mengubah status, menulis catatan untuk pelapor, dan catatan internal.

**Cari Teman Lomba**: mahasiswa membuat lowongan (lomba, departemen dan peran yang dibutuhkan, jumlah slot).
Mahasiswa lain menggeser kartu ke kanan untuk mendaftar. Pendaftaran masuk ke tab **Lowongan Saya** milik pembuat,
yang bisa menerima atau menolak, lalu menghubungi pendaftar yang diterima lewat WhatsApp.
Nomor WhatsApp hanya terlihat oleh pembuat lowongan yang didaftari.

## Catatan

- Unduh CSV pengaduan di panel admin bekerja di situs yang di-hosting sendiri (tidak di pratinjau claude.ai).
- Poster info lomba memakai URL gambar. Unggah poster ke Supabase Storage atau Google Drive (akses publik), lalu tempel URL-nya.
