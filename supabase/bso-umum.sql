-- =====================================================================
-- FMIPA Connect — Dashboard umum sub divisi
-- (profil, tema & warna, kalender, link kegiatan, berita acara,
--  pengumuman anggota, anggota)
-- Jalankan SETELAH schema.sql dan bso.sql: SQL Editor → New query → tempel → Run.
-- Aman dijalankan ulang. Tidak mengubah atau menghapus tabel lama.
--
-- Satu set tabel untuk semua sub divisi; kolom `bso` = slug sub divisi.
-- Siapa boleh apa (dijaga RLS, bukan hanya tampilan):
--   Pengurus (is_admin_bso)    : mengelola data sub divisinya sendiri saja
--   Anggota  (is_anggota_bso)  : membaca berita acara selesai, pengumuman terkirim,
--                                kegiatan & link khusus anggota
--   Pengunjung                 : profil, tema, kegiatan & link yang ditandai publik,
--                                dan nama pengurus (tanpa email/WhatsApp)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. ANGGOTA
--    Email & WhatsApp hanya bisa dibaca pengurus. Halaman publik memakai
--    fungsi bso_publik() yang tidak menyertakan kontak.
-- ---------------------------------------------------------------------
create table if not exists public.bso_anggota (
  id          bigint generated always as identity primary key,
  bso         text not null references public.bso(slug) on delete cascade,
  nama        text not null check (length(nama) <= 120),
  jabatan     text,
  tingkat     int  not null default 4 check (tingkat between 1 and 4), -- 1 ketua, 2 pengurus inti, 3 koordinator bidang, 4 anggota
  bidang      text,
  prodi       text,
  angkatan    int,
  email       text,           -- email akun FMIPA Connect → membuka halaman khusus anggota
  whatsapp    text,
  foto        text,
  instagram   text,
  urutan      int not null default 0,
  aktif       boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists bso_anggota_bso on public.bso_anggota (bso, tingkat, urutan);
create unique index if not exists bso_anggota_email on public.bso_anggota (bso, lower(email)) where email is not null;

-- Anggota aktif sub divisi ini? Dicocokkan dari email akun yang SUDAH dikonfirmasi.
-- Biarkan "Confirm email" menyala di Supabase (Authentication → Providers → Email),
-- supaya orang tidak bisa mendaftar memakai email anggota lain.
create or replace function public.is_anggota_bso(p_bso text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.is_admin_bso(p_bso) or exists (
    select 1
    from public.bso_anggota a
    join auth.users u on lower(u.email) = lower(a.email)
    where a.bso = p_bso and a.aktif
      and u.id = auth.uid() and u.email_confirmed_at is not null
  );
$$;
grant execute on function public.is_anggota_bso(text) to anon, authenticated;

alter table public.bso_anggota enable row level security;
drop policy if exists "anggota pengurus" on public.bso_anggota;
create policy "anggota pengurus" on public.bso_anggota
  for all using (public.is_admin_bso(bso)) with check (public.is_admin_bso(bso));

-- Data yang aman untuk umum: pengurus (tanpa kontak) dan jumlah anggota
create or replace function public.bso_publik(p_bso text)
returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'jumlah', (select count(*) from public.bso_anggota where bso = p_bso and aktif),
    'bidang', (select coalesce(jsonb_object_agg(bidang, n), '{}'::jsonb)
               from (select bidang, count(*) n from public.bso_anggota
                     where bso = p_bso and aktif and coalesce(bidang, '') <> '' group by bidang) x),
    'pengurus', (select coalesce(jsonb_agg(jsonb_build_object(
                    'nama', nama, 'jabatan', jabatan, 'tingkat', tingkat, 'bidang', bidang,
                    'prodi', prodi, 'angkatan', angkatan, 'foto', foto, 'instagram', instagram)
                    order by tingkat, urutan, id), '[]'::jsonb)
                 from public.bso_anggota where bso = p_bso and aktif and tingkat < 4)
  );
$$;
grant execute on function public.bso_publik(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. PROFIL & TEMA (satu baris per sub divisi)
-- ---------------------------------------------------------------------
create table if not exists public.bso_profil (
  bso         text primary key references public.bso(slug) on delete cascade,
  profil      jsonb not null default '{}'::jsonb check (jsonb_typeof(profil) = 'object' and length(profil::text) < 200000),
  tema        jsonb check (tema is null or (
                jsonb_typeof(tema) = 'object'
                and coalesce(tema->>'latar',   '') ~* '^#[0-9a-f]{6}$'
                and coalesce(tema->>'kartu',   '') ~* '^#[0-9a-f]{6}$'
                and coalesce(tema->>'tombol',  '') ~* '^#[0-9a-f]{6}$'
                and coalesce(tema->>'tulisan', '') ~* '^#[0-9a-f]{6}$')),
  updated_at  timestamptz not null default now()
);
alter table public.bso_profil enable row level security;
drop policy if exists "profil publik" on public.bso_profil;
create policy "profil publik" on public.bso_profil for select using (true);
drop policy if exists "profil pengurus" on public.bso_profil;
create policy "profil pengurus" on public.bso_profil
  for all using (public.is_admin_bso(bso)) with check (public.is_admin_bso(bso));

-- ---------------------------------------------------------------------
-- 3. KALENDER KEGIATAN
--    `jenis` bebas (bawaan: kegiatan, rapat, tenggat, libur); tiap sub divisi
--    bisa menambah jenis lewat umum.jenisKegiatan di bso-config.js.
-- ---------------------------------------------------------------------
create table if not exists public.bso_kegiatan (
  id               bigint generated always as identity primary key,
  bso              text not null references public.bso(slug) on delete cascade,
  judul            text not null,
  jenis            text not null default 'kegiatan',
  tanggal          date not null,
  tanggal_selesai  date,                 -- isi untuk kegiatan/libur beberapa hari
  jam              time,
  jam_selesai      time,
  format           text,                 -- Online / Offline / Hybrid
  tempat           text,
  isi              text,
  link             text check (link is null or link ~* '^https?://'),
  publik           boolean not null default true,
  created_at       timestamptz not null default now(),
  check (tanggal_selesai is null or tanggal_selesai >= tanggal)
);
create index if not exists bso_kegiatan_bso on public.bso_kegiatan (bso, tanggal);
alter table public.bso_kegiatan enable row level security;
drop policy if exists "kegiatan baca" on public.bso_kegiatan;
create policy "kegiatan baca" on public.bso_kegiatan
  for select using (publik or public.is_anggota_bso(bso));
drop policy if exists "kegiatan pengurus" on public.bso_kegiatan;
create policy "kegiatan pengurus" on public.bso_kegiatan
  for all using (public.is_admin_bso(bso)) with check (public.is_admin_bso(bso));

-- ---------------------------------------------------------------------
-- 4. LINK KEGIATAN
-- ---------------------------------------------------------------------
create table if not exists public.bso_link (
  id          bigint generated always as identity primary key,
  bso         text not null references public.bso(slug) on delete cascade,
  judul       text not null,
  url         text not null check (url ~* '^https?://'),
  jenis       text not null default 'lain',   -- formulir, presensi, rapat, dokumentasi, dokumen, grup, lain
  kelompok    text,                           -- contoh: "Kegiatan utama"
  keterangan  text,
  publik      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists bso_link_bso on public.bso_link (bso, created_at desc);
alter table public.bso_link enable row level security;
drop policy if exists "link baca" on public.bso_link;
create policy "link baca" on public.bso_link
  for select using (publik or public.is_anggota_bso(bso));
drop policy if exists "link pengurus" on public.bso_link;
create policy "link pengurus" on public.bso_link
  for all using (public.is_admin_bso(bso)) with check (public.is_admin_bso(bso));

-- ---------------------------------------------------------------------
-- 5. BERITA ACARA (draf hanya untuk pengurus; selesai untuk anggota)
-- ---------------------------------------------------------------------
create table if not exists public.bso_berita_acara (
  id            bigint generated always as identity primary key,
  bso           text not null references public.bso(slug) on delete cascade,
  judul         text not null,
  jenis         text not null default 'rapat' check (jenis in ('rapat','kegiatan')),
  tanggal       date not null,
  jam           time,
  jam_selesai   time,
  tempat        text,
  pemimpin      text,
  notulis       text,
  hadir         int check (hadir >= 0),
  undangan      int check (undangan >= 0),
  pembahasan    text,                               -- satu poin per baris
  hasil         text,                               -- satu poin per baris
  tindak_lanjut jsonb not null default '[]'::jsonb check (jsonb_typeof(tindak_lanjut) = 'array'), -- [{tugas, pj, tenggat, selesai}]
  status        text not null default 'draf' check (status in ('draf','selesai')),
  created_at    timestamptz not null default now()
);
create index if not exists bso_berita_acara_bso on public.bso_berita_acara (bso, tanggal desc);
alter table public.bso_berita_acara enable row level security;
drop policy if exists "berita acara baca" on public.bso_berita_acara;
create policy "berita acara baca" on public.bso_berita_acara
  for select using (status = 'selesai' and public.is_anggota_bso(bso));
drop policy if exists "berita acara pengurus" on public.bso_berita_acara;
create policy "berita acara pengurus" on public.bso_berita_acara
  for all using (public.is_admin_bso(bso)) with check (public.is_admin_bso(bso));

-- ---------------------------------------------------------------------
-- 6. PENGUMUMAN ANGGOTA (internal; terpisah dari bso_pengumuman yang publik)
-- ---------------------------------------------------------------------
create table if not exists public.bso_kabar (
  id          bigint generated always as identity primary key,
  bso         text not null references public.bso(slug) on delete cascade,
  judul       text not null,
  isi         text,
  link        text check (link is null or link ~* '^https?://'),
  terkirim    boolean not null default false,
  disematkan  boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists bso_kabar_bso on public.bso_kabar (bso, created_at desc);
alter table public.bso_kabar enable row level security;
drop policy if exists "kabar baca" on public.bso_kabar;
create policy "kabar baca" on public.bso_kabar
  for select using (terkirim and public.is_anggota_bso(bso));
drop policy if exists "kabar pengurus" on public.bso_kabar;
create policy "kabar pengurus" on public.bso_kabar
  for all using (public.is_admin_bso(bso)) with check (public.is_admin_bso(bso));

-- ---------------------------------------------------------------------
-- 7. FOTO & LOGO: pengurus hanya boleh mengunggah ke media/bso/<slug>/
-- ---------------------------------------------------------------------
drop policy if exists "media pengurus unggah" on storage.objects;
create policy "media pengurus unggah" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and split_part(name, '/', 1) = 'bso' and public.is_admin_bso(split_part(name, '/', 2)));
drop policy if exists "media pengurus hapus" on storage.objects;
create policy "media pengurus hapus" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and split_part(name, '/', 1) = 'bso' and public.is_admin_bso(split_part(name, '/', 2)));
