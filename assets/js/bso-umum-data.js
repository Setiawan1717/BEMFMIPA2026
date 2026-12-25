/* =====================================================================
   FMIPA Connect — LAPISAN DATA dashboard umum sub divisi
   Dua mesin dengan fungsi yang sama (seperti data.js):
   - Supabase : tabel bso_* di supabase/bso-umum.sql (dijaga RLS)
   - Demo     : localStorage browser, aturannya meniru RLS
   Dipakai lewat ctx.umum (lihat bso-umum.js). Tabel: kegiatan, link, berita, kabar, anggota.
   ===================================================================== */
(function () {
  const FC = window.FC;
  const TABEL = {
    kegiatan: { nama: "bso_kegiatan", urut: ["tanggal", true], kolom: ["judul", "jenis", "tanggal", "tanggal_selesai", "jam", "jam_selesai", "format", "tempat", "isi", "link", "publik"], boleh: (r, a) => r.publik || a },
    link: { nama: "bso_link", urut: ["created_at", false], kolom: ["judul", "url", "jenis", "kelompok", "keterangan", "publik"], boleh: (r, a) => r.publik || a },
    berita: { nama: "bso_berita_acara", urut: ["tanggal", false], kolom: ["judul", "jenis", "tanggal", "jam", "jam_selesai", "tempat", "pemimpin", "notulis", "hadir", "undangan", "pembahasan", "hasil", "tindak_lanjut", "status"], boleh: (r, a) => r.status === "selesai" && a },
    kabar: { nama: "bso_kabar", urut: ["created_at", false], kolom: ["judul", "isi", "link", "terkirim", "disematkan"], boleh: (r, a) => r.terkirim && a },
    anggota: { nama: "bso_anggota", urut: ["tingkat", true], kolom: ["nama", "jabatan", "tingkat", "bidang", "prodi", "angkatan", "email", "whatsapp", "foto", "instagram", "urutan", "aktif"], boleh: () => false }
  };
  const saring = (t, item) => { const r = {}; TABEL[t].kolom.forEach((k) => { if (k in item) r[k] = item[k] === "" || item[k] === undefined ? null : item[k]; }); if (r.email) r.email = r.email.toLowerCase(); return r; };
  const jam5 = (r) => { ["jam", "jam_selesai"].forEach((k) => { if (r && r[k]) r[k] = String(r[k]).slice(0, 5); }); return r; };
  const urutkan = (t, rows) => {
    const [k, naik] = TABEL[t].urut;
    const banding = (a, b) => { const x = a[k], y = b[k]; const c = typeof x === "number" && typeof y === "number" ? x - y : String(x || "").localeCompare(String(y || "")); return naik ? c : -c; };
    return rows.sort((a, b) => (t === "kabar" ? (b.disematkan ? 1 : 0) - (a.disematkan ? 1 : 0) : 0) || banding(a, b) || (t === "anggota" ? (a.urutan || 0) - (b.urutan || 0) : String(a.jam || "").localeCompare(String(b.jam || ""))) || a.id - b.id);
  };
  const ringkasAnggota = (rows) => {
    const aktif = urutkan("anggota", rows.filter((a) => a.aktif)), bidang = {};
    aktif.forEach((a) => { if (a.bidang) bidang[a.bidang] = (bidang[a.bidang] || 0) + 1; });
    return { jumlah: aktif.length, bidang, pengurus: aktif.filter((a) => a.tingkat < 4).map(({ nama, jabatan, tingkat, bidang: b, prodi, angkatan, foto, instagram }) => ({ nama, jabatan, tingkat, bidang: b, prodi, angkatan, foto, instagram })) };
  };

  /* ---------------- demo ---------------- */
  function demo(ctx) {
    const KEY = "fc_umum_demo_v1:" + ctx.slug;
    const pad = (n) => String(n).padStart(2, "0");
    const tg = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
    const cap = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString(); };
    function benih() {
      let id = 1;
      const isi = (rows, bawaan) => rows.map((r) => Object.assign({ id: id++, bso: ctx.slug, created_at: cap(-id) }, bawaan, r));
      return {
        profil: {}, tema: null,
        kegiatan: isi([
          { judul: "Contoh: Kegiatan rutin", jenis: "kegiatan", tanggal: tg(-7), jam: "08:00", jam_selesai: "10:00", tempat: "Lokasi kegiatan" },
          { judul: "Contoh: Rapat persiapan", jenis: "rapat", tanggal: tg(2), jam: "16:00", jam_selesai: "17:00", format: "Online", tempat: "Ruang daring", publik: false },
          { judul: "Contoh: Kegiatan utama", jenis: "kegiatan", tanggal: tg(5), jam: "08:00", jam_selesai: "12:00", tempat: "Lokasi kegiatan", isi: "Penjelasan singkat kegiatan." },
          { judul: "Contoh: Rapat rutin", jenis: "rapat", tanggal: tg(9), jam: "16:00", jam_selesai: "17:30", tempat: "Sekretariat", publik: false },
          { judul: "Contoh: Batas kirim laporan", jenis: "tenggat", tanggal: tg(12), jam: "23:59", tempat: "Lewat formulir", publik: false }
        ], { publik: true }),
        link: isi([
          { judul: "Contoh: Formulir pendaftaran kegiatan utama", url: "https://forms.google.com/", jenis: "formulir", kelompok: "Kegiatan utama", keterangan: "Google Form", publik: true },
          { judul: "Contoh: Presensi rapat persiapan", url: "https://forms.google.com/", jenis: "presensi", kelompok: "Rapat", keterangan: "Google Form" },
          { judul: "Contoh: Ruang rapat daring", url: "https://meet.google.com/", jenis: "rapat", kelompok: "Rapat", keterangan: "Google Meet" },
          { judul: "Contoh: Dokumentasi kegiatan rutin", url: "https://drive.google.com/", jenis: "dokumentasi", kelompok: "Kegiatan rutin", keterangan: "Google Drive", publik: true }
        ], { publik: false }),
        berita: isi([
          { judul: "Contoh: Kegiatan rutin", jenis: "kegiatan", tanggal: tg(-7), jam: "08:00", jam_selesai: "10:00", tempat: "Lokasi kegiatan", status: "draf" },
          { judul: "Contoh: Rapat rutin", jenis: "rapat", tanggal: tg(-11), jam: "16:00", jam_selesai: "17:30", tempat: "Sekretariat", pemimpin: "Nama Ketua", notulis: "Nama Sekretaris", hadir: 6, undangan: 8,
            pembahasan: "Persiapan kegiatan utama\nPembagian tugas tiap bidang\nAlur presensi dan laporan", hasil: "Tanggal kegiatan utama disepakati\nPresensi rapat memakai formulir", status: "selesai",
            tindak_lanjut: [{ tugas: "Buat formulir pendaftaran", pj: "Koordinator 1", tenggat: tg(-4), selesai: true }, { tugas: "Kumpulkan laporan", pj: "Sekretaris", tenggat: tg(12), selesai: false }] }
        ], { tindak_lanjut: [] }),
        kabar: isi([
          { judul: "Contoh: Kumpul 30 menit lebih awal", isi: "Seluruh panitia berkumpul di lokasi pukul 07.30.", terkirim: true, disematkan: true },
          { judul: "Contoh: Presensi rapat sekarang lewat tautan", isi: "Isi presensi paling lambat 15 menit setelah rapat dimulai.", terkirim: true },
          { judul: "Contoh: Jadwal bulan depan", isi: "Menunggu hasil evaluasi bulanan.", terkirim: false }
        ], { disematkan: false }),
        anggota: isi([
          { nama: "Contoh: Nama Ketua", jabatan: "Ketua", tingkat: 1 }, { nama: "Contoh: Nama Sekretaris", jabatan: "Sekretaris", tingkat: 2 }, { nama: "Contoh: Nama Bendahara", jabatan: "Bendahara", tingkat: 2 },
          { nama: "Contoh: Koordinator 1", jabatan: "Koordinator Bidang 1", tingkat: 3, bidang: "Bidang 1" }, { nama: "Contoh: Koordinator 2", jabatan: "Koordinator Bidang 2", tingkat: 3, bidang: "Bidang 2" }, { nama: "Contoh: Koordinator 3", jabatan: "Koordinator Bidang 3", tingkat: 3, bidang: "Bidang 3" },
          { nama: "Contoh: Nadia P.", jabatan: "Anggota", bidang: "Bidang 1", email: "nadia@demo.id" }, { nama: "Contoh: Nama Anggota", jabatan: "Anggota", bidang: "Bidang 2" }
        ], { tingkat: 4, prodi: "Prodi", angkatan: 2025, urutan: 0, aktif: true }),
        next: 1000
      };
    }
    let mem = null;
    const db = () => { if (!mem) { try { mem = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* abaikan */ } if (!mem) mem = benih(); } return mem; };
    const simpan = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { throw new Error("Penyimpanan demo di browser ini penuh. Kurangi jumlah atau ukuran foto."); } };
    const klon = (v) => JSON.parse(JSON.stringify(v));
    const adm = () => { if (!ctx.admin) throw new Error("Hanya pengurus sub divisi ini."); };
    const anggota = () => !!(ctx.admin || (ctx.user && db().anggota.some((a) => a.aktif && (a.email || "").toLowerCase() === ctx.user.email.toLowerCase())));
    return {
      async profil() { return klon({ profil: db().profil, tema: db().tema }); },
      async simpanProfil(patch) { adm(); Object.assign(db(), klon(patch)); simpan(); },
      async publik() { return klon(ringkasAnggota(db().anggota)); },
      async sayaAnggota() { return anggota(); },
      async daftar(t) { return klon(urutkan(t, db()[t].filter((r) => ctx.admin || TABEL[t].boleh(r, anggota())))); },
      async simpan(t, item) {
        adm(); const row = saring(t, item);
        if (t === "anggota" && row.email && db().anggota.some((a) => a.email === row.email && a.id !== item.id)) throw new Error("Email itu sudah dipakai anggota lain.");
        let r = item.id && db()[t].find((x) => x.id === item.id);
        if (r) Object.assign(r, row); else { r = Object.assign({ id: db().next++, bso: ctx.slug, created_at: new Date().toISOString() }, row); db()[t].push(r); }
        simpan(); return klon(r);
      },
      async hapus(t, id) { adm(); db()[t] = db()[t].filter((x) => x.id !== id); simpan(); },
      async unggah(blob) { adm(); return new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = () => rej(new Error("Gagal membaca file.")); f.readAsDataURL(blob); }); }
    };
  }

  /* ---------------- Supabase ---------------- */
  function supabase(ctx) {
    const sb = ctx.D.client, slug = ctx.slug;
    const ok = ({ data, error }) => {
      if (!error) return data;
      const m = error.message || "";
      if (/does not exist|schema cache|could not find/i.test(m)) throw new Error("Tabel dashboard belum dipasang. Admin pusat perlu menjalankan supabase/bso-umum.sql di Supabase.");
      if (/bso_anggota_email/i.test(m)) throw new Error("Email itu sudah dipakai anggota lain.");
      if (/row-level security|permission denied|0 rows/i.test(m)) throw new Error("Kamu tidak punya izin untuk tindakan ini.");
      if (/failed to fetch|networkerror/i.test(m)) throw new Error("Tidak bisa terhubung ke server. Periksa koneksi internet.");
      throw new Error(m);
    };
    return {
      async profil() { return ok(await sb.from("bso_profil").select("profil,tema").eq("bso", slug).maybeSingle()) || { profil: {}, tema: null }; },
      async simpanProfil(patch) { ok(await sb.from("bso_profil").upsert(Object.assign({ bso: slug, updated_at: new Date().toISOString() }, patch)).select("bso").single()); },
      async publik() { return ok(await sb.rpc("bso_publik", { p_bso: slug })); },
      async sayaAnggota() { return !!ctx.user && !!ok(await sb.rpc("is_anggota_bso", { p_bso: slug })); },
      async daftar(t) { return urutkan(t, ok(await sb.from(TABEL[t].nama).select("*").eq("bso", slug)).map(jam5)); },
      async simpan(t, item) {
        const row = saring(t, item), q = sb.from(TABEL[t].nama);
        return jam5(ok(await (item.id ? q.update(row).eq("id", item.id).eq("bso", slug) : q.insert(Object.assign(row, { bso: slug }))).select().single()));
      },
      async hapus(t, id) { ok(await sb.from(TABEL[t].nama).delete().eq("id", id).eq("bso", slug).select("id").single()); },
      async unggah(blob) {
        const path = `bso/${slug}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${blob.type.split("/")[1] || "webp"}`;
        ok(await sb.storage.from("media").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" }));
        return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
      }
    };
  }

  window.FC_UMUM_DATA = (ctx) => (ctx.D.mode === "demo" ? demo(ctx) : supabase(ctx));

  /* Isi contoh profil: hanya dipakai di mode demo, selalu ditandai CONTOH */
  window.FC_UMUM_CONTOH = {
    visi: "Visi sub divisi ditulis di sini, satu kalimat tentang tujuan utama selama satu periode.",
    misi: ["Misi pertama sub divisi ditulis di sini.", "Misi kedua sub divisi ditulis di sini.", "Misi ketiga sub divisi ditulis di sini."],
    nilai: [1, 2, 3, 4].map((i) => ({ judul: "Nilai " + i, isi: `Penjelasan singkat nilai ${i}.` })),
    prestasi: ["Juara 1", "Juara 2", "Juara 3", "Penghargaan"].map((p) => ({ peringkat: p, lomba: "Nama Lomba", nama: "Nama Anggota", prodi: "Prodi", tahun: "2027" })),
    sponsor: [1, 2, 3, 4].map((i) => ({ nama: "Mitra " + i, ukuran: i < 3 ? "besar" : "" }))
  };
})();
