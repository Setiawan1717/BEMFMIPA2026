/* =====================================================================
   FMIPA Connect — PANEL PENGURUS dashboard umum sub divisi (admin.html)
   Dimuat setelah bso-umum.js dan sebelum bso-page.js.

   Halaman khusus sub divisi masuk lewat <slug>/app.js:
     FC.bsoExt.admin = [{ id, judul, render(el, ctx), ikon, grup, lencana(ctx) }]
     FC.bsoExt.ringkasan = (el, ctx) => { … }   → bagian tambahan di Ringkasan
   ===================================================================== */
(function () {
  const FC = window.FC, E = FC.esc, I = FC.icon, U = window.FC_UMUM, A = U.alat, SET = A.SET;
  let app, ctx, H, db, tab = "", urutan = 0;
  const segarkan = () => { const k = A.konteks(); ctx = k.ctx; H = k.H; db = k.db; };
  const profilTersimpan = () => A.konteks().profil;

  /* =================================================================
     FORMULIR: dibuat dari daftar isian
     { k, l, tipe: teks|panjang|tanggal|jam|bulan|url|email|angka|pilih|cek|gambar|daftar|rincian, wajib, hint, opsi, kolom, lebar }
     ================================================================= */
  let nomor = 0;
  const TIPE = { teks: "text", tanggal: "date", jam: "time", url: "url", email: "email", angka: "number", wa: "tel" };
  function isian(k, nilai) {
    const id = "f" + ++nomor, v = nilai === null || nilai === undefined ? "" : nilai, tk = `data-k="${E(k.k)}" data-tipe="${k.tipe || "teks"}"`;
    const label = `<label for="${id}">${E(k.l)}${k.wajib ? ' <span class="req">*</span>' : ""}</label>`, hint = k.hint ? `<span class="hint">${E(k.hint)}</span>` : "";
    const kelas = `field${k.lebar === "setengah" ? "" : " span-2"}`;
    if (k.tipe === "cek") return `<label class="check span-2" ${tk}><input type="checkbox" id="${id}" ${v ? "checked" : ""}><span>${E(k.l)}${hint ? "<br>" + hint : ""}</span></label>`;
    if (k.tipe === "panjang") return `<div class="${kelas}" ${tk}>${label}<textarea id="${id}" placeholder="${E(k.contoh || "")}">${E(v)}</textarea>${hint}</div>`;
    if (k.tipe === "pilih") return `<div class="${kelas}" ${tk}>${label}<select id="${id}">${k.opsi.map(([o, t]) => `<option value="${E(o)}"${String(o) === String(v) ? " selected" : ""}>${E(t)}</option>`).join("")}</select>${hint}</div>`;
    if (k.tipe === "gambar") return `<div class="field span-2" ${tk} data-nilai="${E(v)}"><span class="label">${E(k.l)}</span><div class="um-gbr"><span class="um-gbr-prev">${gambarPrev(v)}</span><div><label class="btn btn-ghost btn-sm"><input type="file" class="sr-only" id="${id}" accept="image/png,image/jpeg,image/webp" aria-label="Unggah ${E(k.l)}">${I("camera")} Unggah gambar</label><button class="btn btn-ghost btn-sm" type="button" data-hapus-gbr${v ? "" : " hidden"}>Hapus gambar</button>${hint}</div></div></div>`;
    if (k.tipe === "daftar" || k.tipe === "rincian") return `<div class="field span-2" ${tk}><span class="label">${E(k.l)}</span>${hint}<div class="um-baris">${(Array.isArray(v) ? v : []).map((x) => barisIsian(k, x)).join("")}</div><button class="btn btn-ghost btn-sm um-tambah" type="button" data-tambah>${I("plus")} ${E(k.tambah || "Tambah")}</button></div>`;
    return `<div class="${kelas}" ${tk}>${label}<input id="${id}" type="${TIPE[k.tipe || "teks"] || "text"}" value="${E(v)}" placeholder="${E(k.contoh || "")}"${k.tipe === "angka" ? ' min="0"' : ""}>${hint}</div>`;
  }
  const gambarPrev = (v) => { const u = FC.imgUrl(v); return u ? `<img src="${E(u)}" alt="">` : I("camera"); };
  const barisIsian = (k, x) => k.tipe === "daftar"
    ? `<div class="um-item satu"><input type="text" value="${E(x || "")}" aria-label="${E(k.l)}">${tombolBaris}</div>`
    : `<div class="um-item"><div class="form-grid two">${k.kolom.map((c) => isian(c, (x || {})[c.k])).join("")}</div>${tombolBaris}</div>`;
  const tombolBaris = `<div class="um-item-aksi"><button class="ic-mini" type="button" data-naik aria-label="Naikkan urutan">${I("up")}</button><button class="ic-mini" type="button" data-buang aria-label="Hapus baris ini">${I("trash")}</button></div>`;
  const petak = (el) => [...el.children].filter((x) => x.dataset && x.dataset.k);

  function formulir(form, kolom, nilai) {
    const wadah = form.querySelector("[data-isian]");
    wadah.innerHTML = kolom.map((k) => isian(k, (nilai || {})[k.k])).join("");
    const definisi = (box) => { // cari definisi kolom untuk kotak bertingkat
      const induk = box.parentNode.closest("[data-k]");
      return (induk ? definisi(induk).kolom : kolom).find((k) => k.k === box.dataset.k);
    };
    wadah.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.matches("[data-tambah]")) { const box = b.closest("[data-k]"), br = box.querySelector(".um-baris"); br.insertAdjacentHTML("beforeend", barisIsian(definisi(box))); const f = br.lastElementChild.querySelector("input, textarea, select"); if (f) f.focus(); }
      if (b.matches("[data-buang]")) b.closest(".um-item").remove();
      if (b.matches("[data-naik]")) { const it = b.closest(".um-item"); if (it.previousElementSibling) { it.previousElementSibling.before(it); b.focus(); } }
      if (b.matches("[data-hapus-gbr]")) pasangGbr(b.closest("[data-k]"), "");
    });
    const pasangGbr = (box, v) => { box.dataset.nilai = v; box.querySelector(".um-gbr-prev").innerHTML = gambarPrev(v); box.querySelector("[data-hapus-gbr]").hidden = !v; };
    wadah.addEventListener("change", async (e) => {
      if (e.target.type !== "file" || !e.target.files[0]) return;
      const box = e.target.closest("[data-k]"), file = e.target.files[0]; e.target.value = "";
      if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return FC.toast("Pakai gambar PNG, JPG, atau WebP.", "err");
      box.classList.add("um-muat");
      try { pasangGbr(box, await db.unggah(await FC.compressImage(file, ctx.D.mode === "demo" ? 640 : 1400))); } catch (x) { FC.toast(x.message, "err"); } finally { box.classList.remove("um-muat"); }
    });
    const salah = (box, pesan) => { const x = new Error(pesan); x.kotak = box; return x; };
    function ambilKotak(el, defs) {
      const o = {};
      petak(el).forEach((box) => {
        const k = defs.find((x) => x.k === box.dataset.k), t = k.tipe || "teks"; let v;
        if (t === "cek") v = box.querySelector("input").checked;
        else if (t === "gambar") v = box.dataset.nilai || "";
        else if (t === "daftar") v = [...box.querySelectorAll(".um-item > input")].map((i) => i.value.trim()).filter(Boolean);
        else if (t === "rincian") v = [...box.querySelector(".um-baris").children].map((it) => [it, ambilKotak(it.querySelector(".form-grid"), k.kolom.map((c) => Object.assign({}, c, { wajib: false })))])
          .filter(([, r]) => k.kolom.some((c) => c.tipe !== "cek" && c.tipe !== "pilih" && A.isi(r[c.k])))
          .map(([it, r]) => { const krg = k.kolom.find((c) => c.wajib && !A.isi(r[c.k])); if (krg) throw salah(it, `${k.l}: "${krg.l}" wajib diisi.`); return Object.fromEntries(Object.entries(r).filter(([, x]) => A.isi(x) && x !== false)); });
        else {
          v = box.querySelector("input, textarea, select").value.trim();
          if (t === "url" && v) { if (!/^[a-z]+:/i.test(v)) v = "https://" + v; if (!FC.safeUrl(v)) throw salah(box, `"${k.l}" harus berupa tautan yang benar, contoh https://contoh.com`); }
          if (t === "email" && v && !/^\S+@\S+\.\S+$/.test(v)) throw salah(box, `"${k.l}" belum berupa alamat email yang benar.`);
          if (t === "angka") { if (v && !/^\d+$/.test(v)) throw salah(box, `"${k.l}" harus berupa angka.`); v = v === "" ? null : Number(v); }
          if (k.angka) v = Number(v);
        }
        if (k.wajib && !A.isi(v)) throw salah(box, `"${k.l}" wajib diisi.`);
        o[k.k] = v;
      });
      return o;
    }
    return { ambil: () => ambilKotak(wadah, kolom) };
  }
  // Jalankan simpan, tampilkan pesan salah di dalam formulir
  async function kirim(form, f, simpan) {
    const err = form.querySelector("[data-err]"); err.hidden = true;
    try { await FC.busy(form.querySelector("[type=submit]"), async () => simpan(f.ambil())); return true; }
    catch (x) {
      err.textContent = x.message; err.hidden = false;
      const i = x.kotak && x.kotak.querySelector("input, textarea, select"); if (i) i.focus(); else err.scrollIntoView({ block: "nearest" });
      return false;
    }
  }
  function modalForm(judul, kolom, nilai, simpan, opt) {
    opt = opt || {};
    const d = FC.openModal(`<h2>${E(judul)}</h2><form style="margin-top:18px" novalidate><div class="form-grid two" data-isian></div><p class="error-text" data-err role="alert" hidden></p>
      <div class="modal-actions"><button class="btn btn-primary" type="submit">Simpan</button><button class="btn btn-ghost" type="button" data-close>Batal</button>${opt.hapus ? `<button class="btn btn-danger" type="button" data-hapus style="margin-left:auto">${I("trash")} Hapus</button>` : ""}</div></form>`, { wide: true, label: judul });
    const form = d.querySelector("form"), f = formulir(form, kolom, nilai);
    form.onsubmit = async (e) => { e.preventDefault(); if (await kirim(form, f, simpan)) { FC.closeModal(); FC.toast("Tersimpan."); gambarTab(); } };
    if (opt.hapus) d.querySelector("[data-hapus]").onclick = opt.hapus;
  }
  async function hapus(t, item, nama) {
    if (!(await FC.confirm(`Hapus ${nama}?`, `"${item.judul || item.nama}" akan hilang permanen.`, "Hapus"))) return;
    try { await db.hapus(t, item.id); FC.toast("Dihapus."); gambarTab(); } catch (e) { FC.toast(e.message, "err"); }
  }
  async function ubahCepat(t, item, patch, pesan) {
    try { await db.simpan(t, Object.assign({}, item, patch)); FC.toast(pesan); gambarTab(); } catch (e) { FC.toast(e.message, "err"); }
  }

  /* ---------- definisi isian ---------- */
  const setengah = "setengah";
  const F_KEGIATAN = () => [
    { k: "judul", l: "Nama kegiatan", wajib: true },
    { k: "jenis", l: "Jenis", tipe: "pilih", opsi: A.JENIS.map((j) => [j.id, j.label]), lebar: setengah },
    { k: "format", l: "Format", tipe: "pilih", opsi: [["", "Tidak ditentukan"], ["Offline", "Offline"], ["Online", "Online"], ["Hybrid", "Hybrid"]], lebar: setengah },
    { k: "tanggal", l: "Tanggal", tipe: "tanggal", wajib: true, lebar: setengah },
    { k: "tanggal_selesai", l: "Sampai tanggal", tipe: "tanggal", hint: "Isi kalau lebih dari satu hari.", lebar: setengah },
    { k: "jam", l: "Jam mulai", tipe: "jam", lebar: setengah }, { k: "jam_selesai", l: "Jam selesai", tipe: "jam", lebar: setengah },
    { k: "tempat", l: "Tempat" }, { k: "isi", l: "Keterangan", tipe: "panjang" }, { k: "link", l: "Tautan", tipe: "url", contoh: "https://" },
    { k: "publik", l: "Tampilkan di halaman publik", tipe: "cek", hint: "Kalau tidak dicentang, hanya anggota yang bisa melihatnya." }
  ];
  const JENIS_LINK = [["formulir", "Formulir"], ["presensi", "Presensi"], ["rapat", "Ruang rapat daring"], ["dokumentasi", "Dokumentasi"], ["dokumen", "Dokumen"], ["grup", "Grup chat"], ["lain", "Lainnya"]];
  const F_LINK = [
    { k: "judul", l: "Nama link", wajib: true }, { k: "url", l: "Alamat link", tipe: "url", wajib: true, contoh: "https://" },
    { k: "jenis", l: "Jenis", tipe: "pilih", opsi: JENIS_LINK, lebar: setengah }, { k: "kelompok", l: "Kelompok", contoh: "Contoh: Kegiatan utama", lebar: setengah },
    { k: "keterangan", l: "Keterangan", contoh: "Contoh: Google Form, ditutup 15 Januari" }, { k: "publik", l: "Tampilkan untuk umum", tipe: "cek", hint: "Kalau tidak dicentang, hanya anggota yang bisa melihatnya." }
  ];
  const F_BERITA = [
    { k: "judul", l: "Judul", wajib: true, contoh: "Contoh: Rapat rutin" },
    { k: "jenis", l: "Jenis", tipe: "pilih", opsi: [["rapat", "Rapat"], ["kegiatan", "Kegiatan"]], lebar: setengah }, { k: "tanggal", l: "Tanggal", tipe: "tanggal", wajib: true, lebar: setengah },
    { k: "jam", l: "Jam mulai", tipe: "jam", lebar: setengah }, { k: "jam_selesai", l: "Jam selesai", tipe: "jam", lebar: setengah }, { k: "tempat", l: "Tempat" },
    { k: "pemimpin", l: "Pemimpin", lebar: setengah }, { k: "notulis", l: "Notulis", lebar: setengah }, { k: "hadir", l: "Jumlah hadir", tipe: "angka", lebar: setengah }, { k: "undangan", l: "Jumlah undangan", tipe: "angka", lebar: setengah },
    { k: "pembahasan", l: "Pembahasan", tipe: "panjang", hint: "Satu poin per baris." }, { k: "hasil", l: "Hasil", tipe: "panjang", hint: "Satu poin per baris." },
    { k: "tindak_lanjut", l: "Tindak lanjut", tipe: "rincian", tambah: "Tambah tugas", kolom: [{ k: "tugas", l: "Tugas", wajib: true }, { k: "pj", l: "Penanggung jawab", lebar: setengah }, { k: "tenggat", l: "Tenggat", tipe: "tanggal", lebar: setengah }, { k: "selesai", l: "Sudah selesai", tipe: "cek" }] },
    { k: "status", l: "Status", tipe: "pilih", opsi: [["draf", "Draf (hanya pengurus)"], ["selesai", "Selesai (terlihat oleh anggota)"]] }
  ];
  const F_KABAR = [
    { k: "judul", l: "Judul", wajib: true }, { k: "isi", l: "Isi pengumuman", tipe: "panjang" }, { k: "link", l: "Tautan", tipe: "url", contoh: "https://" },
    { k: "terkirim", l: "Kirim ke anggota sekarang", tipe: "cek", hint: "Anggota membacanya di halaman Pengumuman setelah masuk. Tidak ada pesan otomatis ke WhatsApp atau email." }, { k: "disematkan", l: "Sematkan di urutan paling atas", tipe: "cek" }
  ];
  const F_ANGGOTA = [
    { k: "nama", l: "Nama lengkap", wajib: true },
    { k: "tingkat", l: "Peran", tipe: "pilih", angka: true, opsi: [[4, "Anggota"], [3, "Koordinator bidang"], [2, "Pengurus inti"], [1, "Ketua"]], lebar: setengah }, { k: "jabatan", l: "Jabatan", contoh: "Contoh: Sekretaris", lebar: setengah },
    { k: "bidang", l: "Bidang", lebar: setengah }, { k: "prodi", l: "Prodi", lebar: setengah }, { k: "angkatan", l: "Angkatan", tipe: "angka", contoh: "2025", lebar: setengah }, { k: "urutan", l: "Urutan tampil", tipe: "angka", hint: "Angka kecil tampil lebih dulu.", lebar: setengah },
    { k: "email", l: "Email akun FMIPA Connect", tipe: "email", hint: "Dengan email ini anggota bisa membuka Berita Acara dan Pengumuman. Tidak tampil di halaman publik." },
    { k: "whatsapp", l: "WhatsApp", tipe: "wa", hint: "Hanya terlihat oleh pengurus.", lebar: setengah }, { k: "instagram", l: "Instagram", contoh: "@akun", lebar: setengah },
    { k: "foto", l: "Foto", tipe: "gambar", hint: "Foto pengurus tampil di halaman Tentang." }, { k: "aktif", l: "Masih aktif", tipe: "cek" }
  ];
  const F_PROFIL = [
    ["Identitas", [
      { k: "kepanjangan", l: "Kepanjangan nama" }, { k: "tagline", l: "Tagline" }, { k: "deskripsi", l: "Deskripsi", tipe: "panjang", hint: "Dua sampai tiga kalimat. Tampil di Beranda dan Tentang." }, { k: "periode", l: "Periode", contoh: "2027", lebar: setengah },
      { k: "video", l: "Video profil (tautan YouTube)", tipe: "url", contoh: "https://youtu.be/…", lebar: setengah }, { k: "logo", l: "Logo", tipe: "gambar", hint: "Sebaiknya persegi dengan latar transparan (PNG)." }, { k: "fotoBersama", l: "Foto bersama", tipe: "gambar" }]],
    ["Program kerja", [{ k: "program", l: "Daftar program", tipe: "rincian", tambah: "Tambah program", kolom: [{ k: "judul", l: "Nama program", wajib: true }, { k: "isi", l: "Penjelasan", tipe: "panjang" }, { k: "mulai", l: "Mulai", contoh: "2027-03 atau 2027-03-14", lebar: setengah }, { k: "selesai", l: "Selesai", contoh: "2027-04", lebar: setengah }] }]],
    ["Fokus, visi, dan misi", [{ k: "fokus", l: "Fokus kegiatan", tipe: "rincian", tambah: "Tambah fokus", kolom: [{ k: "judul", l: "Judul", wajib: true }, { k: "isi", l: "Penjelasan", tipe: "panjang" }] }, { k: "visi", l: "Visi", tipe: "panjang" }, { k: "misi", l: "Misi", tipe: "daftar", tambah: "Tambah misi" }, { k: "nilai", l: "Nilai", tipe: "rincian", tambah: "Tambah nilai", kolom: [{ k: "judul", l: "Nilai", wajib: true }, { k: "isi", l: "Penjelasan" }] }]],
    ["Prestasi", [{ k: "prestasi", l: "Prestasi anggota", tipe: "rincian", tambah: "Tambah prestasi", kolom: [{ k: "peringkat", l: "Peringkat", wajib: true, contoh: "Juara 1", lebar: setengah }, { k: "tahun", l: "Tahun", lebar: setengah }, { k: "lomba", l: "Nama lomba", wajib: true }, { k: "nama", l: "Nama anggota", lebar: setengah }, { k: "prodi", l: "Prodi", lebar: setengah }, { k: "foto", l: "Foto", tipe: "gambar" }] }]],
    ["Kontak", [{ k: "whatsapp", l: "WhatsApp narahubung", tipe: "wa", lebar: setengah }, { k: "narahubung", l: "Nama narahubung", lebar: setengah }, { k: "instagram", l: "Instagram", contoh: "@akun", lebar: setengah }, { k: "email", l: "Email", tipe: "email", lebar: setengah }, { k: "alamat", l: "Alamat sekretariat" }, { k: "maps_link", l: "Tautan Google Maps", tipe: "url" }]],
    ["Mitra dan sponsor", [{ k: "sponsor", l: "Daftar mitra", tipe: "rincian", tambah: "Tambah mitra", kolom: [{ k: "nama", l: "Nama", wajib: true, lebar: setengah }, { k: "ukuran", l: "Ukuran logo", tipe: "pilih", opsi: [["", "Sedang"], ["besar", "Besar"], ["kecil", "Kecil"]], lebar: setengah }, { k: "url", l: "Situs", tipe: "url" }, { k: "logo", l: "Logo", tipe: "gambar" }] }]]
  ];
  const KONTAK = ["whatsapp", "narahubung", "instagram", "email", "alamat", "maps_link"];

  /* =================================================================
     HALAMAN PANEL
     ================================================================= */
  const head = (eyebrow, judul, tombol) => `<div class="adm-head"><div><span class="eyebrow">${E(eyebrow)}</span><h1>${E(judul)}</h1></div>${tombol || ""}</div>`;
  const tbTambah = (t) => `<button class="btn btn-primary" type="button" data-baru>${I("plus")} ${t}</button>`;
  const lihat = (id, t) => `<a class="hl" href="#/${id}">${t}</a>`;
  const ada = (id) => !(SET.panelSembunyikan || []).includes(id);

  async function tRingkasan(el) {
    const [keg, link, ba, kabar, ang] = await Promise.all([A.kegiatan(), db.daftar("link"), db.daftar("berita"), db.daftar("kabar"), db.daftar("anggota")]);
    const bln = A.hariIni().slice(0, 7), draf = ba.filter((b) => b.status !== "selesai"), dekat = A.terdekat(keg, 4);
    const kpi = [["cal", keg.filter((k) => k.tanggal.slice(0, 7) === bln && k.jenis !== "libur").length, "Kegiatan bulan ini", "kalender"], ["link", link.length, "Link tersimpan", "link"], ["book", ba.length, "Berita acara", "berita"], ["users", ang.filter((a) => a.aktif).length, "Anggota aktif", "anggota"]].filter((k) => ada(k[3]));
    el.innerHTML = head("Panel pengurus", "Ringkasan", `<a class="btn btn-ghost btn-sm" href="./">Lihat halaman publik ${I("arrow")}</a>`) + `
      <div class="kpis">${kpi.map(([i, n, l, t]) => `<a class="stat" href="#/${t}"><div><b>${n}</b><span>${l}</span></div>${I(i)}</a>`).join("")}</div>
      ${draf.length && ada("berita") ? `<div class="form-card um-ingat"><div><h2>${draf.length > 1 ? `${draf.length} berita acara masih draf` : `Berita acara "${E(draf[0].judul)}" masih draf`}</h2><p class="muted">Lengkapi hasil dan daftar hadirnya, lalu tandai selesai supaya anggota bisa membacanya.</p></div><button class="btn btn-primary" type="button" data-lengkapi>${I("edit")} Lengkapi</button></div>` : ""}
      <div data-ext></div>
      <div class="cols two">${ada("kalender") ? `<section><div class="sec-h"><h2>Agenda terdekat</h2>${lihat("kalender", "Buka kalender")}</div><div class="row-list">${dekat.length ? dekat.map((e) => A.kartuAcara(e)).join("") : A.kosong("", "Belum ada kegiatan terdekat.")}</div></section>` : ""}
      ${ada("kabar") ? `<section><div class="sec-h"><h2>Pengumuman</h2>${lihat("kabar", "Lihat semua")}</div><div class="row-list">${kabar.length ? kabar.slice(0, 2).map((p) => A.kartuKabar(p)).join("") : A.kosong("", "Belum ada pengumuman.")}</div></section>` : ""}</div>
      ${link.length && ada("link") ? `<div class="sec-h" style="margin-top:32px"><h2>Link terbaru</h2>${lihat("link", "Lihat semua")}</div><div class="row-list g2">${link.slice(0, 4).map((l) => A.kartuLink(l)).join("")}</div>` : ""}`;
    A.pasangSalin(el);
    const lk = el.querySelector("[data-lengkapi]"); if (lk) lk.onclick = () => (draf.length > 1 ? pindah("berita") : formBerita(draf[0]));
    const x = (FC.bsoExt || {}).ringkasan;
    if (typeof x === "function") { try { await x(el.querySelector("[data-ext]"), ctx); } catch (e) { console.error(e); } }
  }

  function formKegiatan(k) {
    modalForm(k.id ? "Ubah kegiatan" : "Tambah kegiatan", F_KEGIATAN(), k, async (v) => {
      if (v.tanggal_selesai && v.tanggal_selesai < v.tanggal) throw new Error("Tanggal selesai tidak boleh sebelum tanggal mulai.");
      if (v.tanggal_selesai === v.tanggal) v.tanggal_selesai = "";
      if (v.jam_selesai && !v.jam) throw new Error("Isi jam mulai dulu.");
      await db.simpan("kegiatan", Object.assign({ id: k.id }, v));
    }, { hapus: k.id && (() => hapus("kegiatan", k, "kegiatan")) });
  }
  async function tKalender(el) {
    const rows = await A.kegiatan(), luar = rows.some((r) => r.luar), dekat = A.terdekat(rows, 5), baru = (t) => formKegiatan({ publik: true, jenis: A.JENIS[0].id, tanggal: t || A.hariIni() });
    const saatAcara = (e) => (e.luar ? FC.openModal(`<h2>${E(e.judul)}</h2>${A.isiAcara(e)}<p class="muted um-kecil" style="margin-top:14px">Acara ini diambil otomatis dari halaman khusus sub divisi, jadi tidak bisa diubah di sini.</p>`, { label: e.judul }) : formKegiatan(e));
    el.innerHTML = head("Jadwal", "Kalender kegiatan", tbTambah("Tambah kegiatan")) + `<div class="cols kal"><div><div data-cal></div><p class="muted um-kecil" style="margin-top:12px">Klik tanggal untuk menambah atau mengubah kegiatan.${luar ? " Sebagian acara diambil otomatis dari halaman khusus sub divisi." : ""}</p></div>
      <section><div class="sec-h"><h2>Berikutnya</h2></div><div class="row-list">${dekat.length ? dekat.map((e, i) => `<button class="row clickable" type="button" data-e="${i}"><span class="row-top"><span class="sub um-aksen">${E(FC.fmtDate(e.tanggal))}</span>${A.konteks().ctx.umum.chipJenis(e.jenis)}</span><b>${E(e.judul)}</b>${e.publik === false ? '<span class="sub">Khusus anggota</span>' : ""}</button>`).join("") : A.kosong("", "Belum ada kegiatan terdekat.")}</div></section></div>`;
    A.kalender(el.querySelector("[data-cal]"), { rows, daftar: false, saatHari: baru, saatAcara });
    el.querySelector("[data-baru]").onclick = () => baru();
    el.querySelectorAll("[data-e]").forEach((b) => b.onclick = () => saatAcara(dekat[+b.dataset.e]));
  }

  async function tLink(el) {
    const rows = await db.daftar("link"), form = (l) => modalForm(l.id ? "Ubah link" : "Tambah link", F_LINK, l, (v) => db.simpan("link", Object.assign({ id: l.id }, v)), { hapus: l.id && (() => hapus("link", l, "link")) });
    el.innerHTML = head("Tautan", "Link kegiatan", tbTambah("Tambah link")) + "<div data-isi></div>";
    el.querySelector("[data-baru]").onclick = () => form({ jenis: "formulir" });
    A.saringan(el.querySelector("[data-isi]"), { rows, pilihan: A.kelompokLink(rows), cari: "Cari link…", cocok: (l, p) => !p || l.kelompok === p, teks: (l) => `${l.judul} ${l.keterangan || ""} ${l.kelompok || ""}`, kosong: "Belum ada link. Tambahkan formulir, presensi, atau dokumentasi pertama.",
      gambar: (r) => `<div class="row-list g2">${r.map((l) => A.kartuLink(l, `<button class="btn btn-ghost btn-sm" type="button" data-ubah="${l.id}" aria-label="Ubah ${E(l.judul)}">${I("edit")}</button>`)).join("")}</div>`,
      pasang: (h) => { A.pasangSalin(h); h.querySelectorAll("[data-ubah]").forEach((b) => b.onclick = () => form(rows.find((l) => String(l.id) === b.dataset.ubah))); } });
  }

  let beritaDipilih = null;
  const formBerita = (b) => modalForm(b.id ? "Ubah berita acara" : "Buat berita acara", F_BERITA, b, async (v) => {
    if (v.hadir != null && v.undangan != null && v.hadir > v.undangan) throw new Error("Jumlah hadir tidak boleh lebih dari jumlah undangan.");
    beritaDipilih = (await db.simpan("berita", Object.assign({ id: b.id }, v))).id;
  }, { hapus: b.id && (() => hapus("berita", b, "berita acara")) });
  async function tBerita(el) {
    const rows = await db.daftar("berita");
    el.innerHTML = head("Catatan", "Berita acara", tbTambah("Buat berita acara")) + '<div data-isi></div>';
    el.querySelector("[data-baru]").onclick = () => formBerita({ jenis: "rapat", status: "draf", tanggal: A.hariIni() });
    A.saringan(el.querySelector("[data-isi]"), { rows, pilihan: [["", "Semua"], ["rapat", "Rapat"], ["kegiatan", "Kegiatan"], ["draf", "Draf"]], cari: "Cari berita acara…", cocok: (b, p) => !p || (p === "draf" ? b.status === "draf" : b.jenis === p), teks: (b) => `${b.judul} ${b.pembahasan || ""} ${b.hasil || ""}`, kosong: "Belum ada berita acara.",
      gambar: (r) => { const p = r.find((b) => b.id === beritaDipilih) || r[0]; return `<div class="cols half"><div class="row-list">${r.map((b) => `<button class="row clickable${b === p ? " on" : ""}" type="button" data-b="${b.id}" aria-pressed="${b === p}">${A.barisBerita(b, true)}</button>`).join("")}</div>
        <article class="form-card det" data-det><div class="row-top"><h2>${E(p.judul)}</h2>${A.chipBerita(p)}</div>${A.isiBerita(p, true)}<div class="acts">${p.status === "draf" ? `<button class="btn btn-primary btn-sm" type="button" data-selesai>${I("check")} Tandai selesai</button>` : ""}<button class="btn btn-${p.status === "draf" ? "ghost" : "primary"} btn-sm" type="button" data-pdf>${I("download")} Unduh PDF</button><button class="btn btn-ghost btn-sm" type="button" data-ubah>${I("edit")} Ubah</button>${p.status === "selesai" ? `<button class="btn btn-ghost btn-sm" type="button" data-salin="${E(A.urlSitus(A.hrefBerita(p)))}">${I("link")} Salin link</button>` : ""}</div></article></div>`; },
      pasang: (h) => {
        const det = h.querySelector("[data-det]"); if (!det) return;
        const r = [...h.querySelectorAll("[data-b]")], p = rows.find((b) => String(b.id) === r.find((x) => x.classList.contains("on")).dataset.b);
        r.forEach((x) => x.onclick = async () => { beritaDipilih = +x.dataset.b; await gambarTab(); if (innerWidth < 960) { const d = app.querySelector("[data-det]"); if (d) d.scrollIntoView({ behavior: "smooth" }); } });
        A.pasangSalin(h);
        det.querySelector("[data-pdf]").onclick = () => A.cetakBerita(p); det.querySelector("[data-ubah]").onclick = () => formBerita(p);
        const s = det.querySelector("[data-selesai]"); if (s) s.onclick = () => ubahCepat("berita", p, { status: "selesai" }, "Ditandai selesai. Anggota sekarang bisa membacanya.");
        det.querySelectorAll("[data-tl]").forEach((c) => c.onclick = () => ubahCepat("berita", p, { tindak_lanjut: p.tindak_lanjut.map((t, i) => (i === +c.dataset.tl ? Object.assign({}, t, { selesai: !t.selesai }) : t)) }, "Tindak lanjut diperbarui."));
      } });
  }

  async function tKabar(el) {
    const rows = await db.daftar("kabar"), form = (p) => modalForm(p.id ? "Ubah pengumuman" : "Buat pengumuman", F_KABAR, p, (v) => db.simpan("kabar", Object.assign({ id: p.id }, v)), {});
    el.innerHTML = head("Informasi anggota", "Pengumuman", tbTambah("Buat pengumuman")) + "<div data-isi></div>";
    el.querySelector("[data-baru]").onclick = () => form({ terkirim: true });
    A.saringan(el.querySelector("[data-isi]"), { rows, pilihan: [["", "Semua"], ["semat", "Disematkan"], ["kirim", "Terkirim"], ["draf", "Draf"]], cari: "Cari pengumuman…", cocok: (p, v) => !v || (v === "semat" ? p.disematkan : v === "kirim" ? p.terkirim : !p.terkirim), teks: (p) => `${p.judul} ${p.isi || ""}`, kosong: "Belum ada pengumuman.",
      gambar: (r) => `<div class="row-list">${r.map((p) => A.kartuKabar(p, `<button class="btn btn-ghost btn-sm" type="button" data-ubah="${p.id}">${I("edit")} Ubah</button><button class="btn btn-ghost btn-sm" type="button" data-aksi="${p.id}">${!p.terkirim ? "Kirim ke anggota" : p.disematkan ? "Lepas sematan" : "Sematkan"}</button><button class="btn btn-danger btn-sm" type="button" data-hapus="${p.id}" aria-label="Hapus ${E(p.judul)}">${I("trash")}</button>`)).join("")}</div>`,
      pasang: (h) => {
        const cari = (id) => rows.find((p) => String(p.id) === id);
        h.querySelectorAll("[data-ubah]").forEach((b) => b.onclick = () => form(cari(b.dataset.ubah)));
        h.querySelectorAll("[data-hapus]").forEach((b) => b.onclick = () => hapus("kabar", cari(b.dataset.hapus), "pengumuman"));
        h.querySelectorAll("[data-aksi]").forEach((b) => b.onclick = () => { const p = cari(b.dataset.aksi); ubahCepat("kabar", p, p.terkirim ? { disematkan: !p.disematkan } : { terkirim: true }, !p.terkirim ? "Pengumuman terkirim ke anggota." : p.disematkan ? "Sematan dilepas." : "Disematkan."); });
      } });
  }

  async function tAnggota(el) {
    const rows = await db.daftar("anggota"), peng = rows.filter((a) => a.tingkat < 4), aktif = peng.filter((a) => a.aktif);
    const form = (a) => modalForm(a.id ? "Ubah anggota" : "Tambah anggota", F_ANGGOTA, a, async (v) => { v.urutan = v.urutan || 0; await db.simpan("anggota", Object.assign({ id: a.id }, v)); await U.muat(); }, { hapus: a.id && (() => hapus("anggota", a, "anggota")) });
    el.innerHTML = head("Kepengurusan", "Anggota & struktur", tbTambah("Tambah anggota")) + (aktif.length ? A.struktur(aktif) : "") + "<div data-isi></div>";
    el.querySelector("[data-baru]").onclick = () => form({ tingkat: 4, aktif: true });
    const wa = (n) => { const u = H.waLink(n); return u ? `<a class="hl" href="${E(u)}" target="_blank" rel="noopener">${E(n)}</a>` : ""; };
    A.saringan(el.querySelector("[data-isi]"), { rows, pilihan: [["", `Semua (${rows.length})`], ["p", `Pengurus (${peng.length})`], ["a", `Anggota (${rows.length - peng.length})`]], cari: "Cari nama…", cocok: (a, p) => !p || (p === "p") === (a.tingkat < 4), teks: (a) => [a.nama, a.jabatan, a.bidang, a.prodi].join(" "), kosong: "Belum ada anggota. Tambahkan ketua dan pengurus lebih dulu.",
      gambar: (r) => `<div class="tw"><table><thead><tr><th>Nama</th><th>Jabatan</th><th>Prodi / angkatan</th><th>Kontak</th><th>Status</th><th><span class="sr-only">Aksi</span></th></tr></thead><tbody>${r.map((a) => `<tr><td><div class="av"><span class="avatar">${E(FC.initials(a.nama))}</span>${E(a.nama)}</div></td><td>${E([a.jabatan, a.bidang && !(a.jabatan || "").includes(a.bidang) ? a.bidang : ""].filter(Boolean).join(" · ") || "Anggota")}</td><td class="muted">${E([a.prodi, a.angkatan].filter(Boolean).join(" / ") || "-")}</td><td class="muted">${[wa(a.whatsapp), E(a.email || "")].filter(Boolean).join("<br>") || "-"}</td><td>${a.aktif ? '<span class="chip ok">Aktif</span>' : '<span class="chip gray">Nonaktif</span>'}</td><td><button class="btn btn-ghost btn-sm" type="button" data-ubah="${a.id}" aria-label="Ubah ${E(a.nama)}">${I("edit")}</button></td></tr>`).join("")}</tbody></table></div><p class="muted um-kecil" style="margin-top:12px">Isi email akun FMIPA Connect supaya anggota bisa membuka Berita Acara dan Pengumuman. Menambah anggota di sini tidak memberi akses ke panel ini; akses pengurus diatur admin pusat.</p>`,
      pasang: (h) => h.querySelectorAll("[data-ubah]").forEach((b) => b.onclick = () => form(rows.find((a) => String(a.id) === b.dataset.ubah))) });
  }

  /* ---------- Profil ---------- */
  async function tProfil(el) {
    const awal = Object.assign({}, ctx.bso, { deskripsi: undefined }), p = profilTersimpan(), daftar = H.tampil("daftar");
    const gab = Object.assign({}, awal, p, { deskripsi: ctx.deskripsi }, Object.assign({}, awal.kontak, p.kontak), ctx.info);
    if (gab.video && typeof gab.video === "object") gab.video = gab.video.url;
    const bagian = F_PROFIL.concat(daftar ? [["Pendaftaran anggota", [{ k: "pendaftaran_buka", l: "Pendaftaran dibuka", tipe: "cek" }, { k: "pendaftaran_info", l: "Info pendaftaran", contoh: "Contoh: Dibuka 1 sampai 14 Maret" }]]] : []);
    gab.deskripsi = ctx.deskripsi;
    el.innerHTML = head("Pengaturan", "Profil sub divisi", `<a class="btn btn-ghost btn-sm" href="./">Lihat halaman publik ${I("arrow")}</a>`) + `<p class="muted" style="margin:-8px 0 20px">Isi yang dikosongkan memakai teks bawaan, atau bagiannya tidak ditampilkan.</p>
      <form novalidate class="um-profil">${bagian.map(([j], i) => `<details class="form-card" ${i ? "" : "open"} data-b="${i}"><summary><h2>${E(j)}</h2>${I("chev")}</summary><div class="form-grid two" data-isian></div></details>`).join("")}
      <p class="error-text" data-err role="alert" hidden></p><div class="um-simpan"><button class="btn btn-primary" type="submit">${I("check")} Simpan profil</button></div></form>`;
    const form = el.querySelector("form"), fs = bagian.map(([, k], i) => formulir(form.querySelector(`[data-b="${i}"]`), k, gab));
    const sama = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const ambil = () => Object.assign({}, ...fs.map((f, i) => { try { return f.ambil(); } catch (x) { form.querySelector(`[data-b="${i}"]`).open = true; throw x; } }));
      const ok = await kirim(form, { ambil }, async (v) => {
        if (v.video && !FC.ytId(v.video)) throw new Error("Video profil harus berupa tautan YouTube.");
        const tglSalah = v.program.find((x) => [x.mulai, x.selesai].some((t) => t && !/^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/.test(t)));
        if (tglSalah) { form.querySelector('[data-b="1"]').open = true; throw new Error(`Program "${tglSalah.judul}": tulis waktu seperti 2027-03 atau 2027-03-14.`); }
        const baru = {}, kontak = {}, bawaanKontak = awal.kontak || {};
        // Hanya simpan yang berbeda dari bso-config.js, supaya perubahan teks bawaan tetap ikut tampil
        const kunci = F_PROFIL.flatMap(([, k]) => k.map((x) => x.k)).filter((k) => k !== "deskripsi" && !KONTAK.includes(k));
        kunci.forEach((k) => { if (A.isi(v[k]) && !sama(v[k], awal[k])) baru[k] = v[k]; });
        // Baris program yang tidak diubah tetap membawa isian lain dari bso-config.js (ikon, status)
        if (baru.program) baru.program = baru.program.map((x) => Object.assign({}, (gab.program || []).find((y) => y.judul === x.judul) || {}, { mulai: undefined, selesai: undefined, isi: undefined }, x));
        if (baru.program && sama(baru.program, awal.program)) delete baru.program;
        KONTAK.forEach((k) => { if (A.isi(v[k]) && v[k] !== bawaanKontak[k]) kontak[k] = v[k]; });
        if (Object.keys(kontak).length) baru.kontak = kontak;
        await db.simpanProfil({ profil: baru });
        const info = {};
        if (v.deskripsi !== ctx.deskripsi) info.deskripsi = v.deskripsi === (ctx.bso.deskripsi || "") ? "" : v.deskripsi;
        if (daftar) { info.pendaftaran_buka = v.pendaftaran_buka; info.pendaftaran_info = v.pendaftaran_info; }
        if (Object.keys(info).length) await ctx.D.saveBso(ctx.slug, info);
      });
      if (ok) { FC.toast("Profil tersimpan."); await ctx.refresh(); }
    };
  }

  /* ---------- Tema & warna ---------- */
  const NAMA_WARNA = { latar: "Latar halaman", kartu: "Kartu dan aksen", tombol: "Tombol dan ikon", tulisan: "Tulisan" };
  function tTema(el) {
    const tersimpan = A.simpananTema() || A.temaAwal();
    let t = A.warnaSaja(tersimpan), hp = innerWidth < 960;
    el.innerHTML = head("Pengaturan", "Tema & warna", `<button class="btn btn-ghost btn-sm" type="button" data-awal>Kembalikan ke warna awal</button>`) + `<div class="cols tm">
      <section class="form-card"><h2>Pilih tema siap pakai</h2><p class="muted um-kecil" style="margin:4px 0 14px">Klik salah satu, lalu ubah warnanya bila perlu.</p>
        <div class="tp">${Object.entries(A.PRESET).map(([id, p]) => `<button class="tpb" type="button" data-pre="${id}"><span class="sw">${["latar", "kartu", "tombol"].map((k) => `<i style="background:${p[k]}"></i>`).join("")}</span><b>${E(p.nama)}</b>${I("check")}</button>`).join("")}</div>
        <h2 style="margin:26px 0 12px">Atur warna sendiri</h2><div class="form-grid">${A.KUNCI.map((k) => `<div class="cr"><input type="color" data-w="${k}" aria-label="Pilih warna ${NAMA_WARNA[k]}"><label for="hex-${k}">${NAMA_WARNA[k]}</label><input type="text" id="hex-${k}" data-h="${k}" maxlength="7" spellcheck="false" autocomplete="off"></div>`).join("")}</div>
        <p class="okc" data-cek role="status"></p></section>
      <section><div class="sec-h"><h2>Pratinjau</h2><div class="pills"><button class="pill" type="button" data-uk="">Laptop</button><button class="pill" type="button" data-uk="hp">HP</button></div></div>
        <div class="um-prev"><iframe src="./?pratinjau-tema=1" title="Pratinjau halaman publik" tabindex="-1"></iframe></div>
        <p class="muted um-kecil" style="margin:14px 0 18px">Pratinjau berubah saat warna diganti. Pengunjung baru melihatnya setelah tema disimpan.</p>
        <div class="um-simpan"><button class="btn btn-primary" type="button" data-simpan>${I("check")} Simpan tema</button><button class="btn btn-ghost" type="button" data-batal>Batal</button></div></section></div>`;
    const q = (s) => el.querySelector(s), bingkai = q("iframe"), kotak = q(".um-prev");
    const kePratinjau = () => { try { const w = bingkai.contentWindow.FC_UMUM; if (w) w.terapkanTema(t); } catch (e) { /* halaman belum siap */ } };
    const samaTema = (a, b) => A.KUNCI.every((k) => a[k].toUpperCase() === b[k].toUpperCase());
    const ukur = () => { if (!bingkai.isConnected) { removeEventListener("resize", ukur); return; } const l = hp ? 390 : 1280, tg = hp ? 760 : 800, s = Math.min(1, kotak.clientWidth / l); bingkai.style.cssText = `width:${l}px;height:${tg}px;transform:scale(${s});left:${Math.max(0, (kotak.clientWidth - l * s) / 2)}px`; kotak.style.height = tg * s + "px"; el.querySelectorAll("[data-uk]").forEach((b) => b.setAttribute("aria-pressed", (b.dataset.uk === "hp") === hp)); };
    function tampil(lewati) {
      A.KUNCI.forEach((k) => { q(`[data-w="${k}"]`).value = t[k].toLowerCase(); const h = q(`[data-h="${k}"]`); if (h !== lewati) { h.value = t[k]; h.removeAttribute("aria-invalid"); } });
      el.querySelectorAll("[data-pre]").forEach((b) => { const on = samaTema(A.PRESET[b.dataset.pre], t); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      const c = A.periksaTema(t); q("[data-cek]").innerHTML = `${I(c.ok ? "check" : "info")} <span>${E(c.pesan)}</span>`; q("[data-cek]").classList.toggle("buruk", !c.simpan);
      q("[data-simpan]").disabled = !c.simpan; q("[data-batal]").disabled = samaTema(t, tersimpan);
      kePratinjau();
    }
    bingkai.onload = kePratinjau;
    el.querySelectorAll("[data-pre]").forEach((b) => b.onclick = () => { t = A.warnaSaja(A.PRESET[b.dataset.pre]); tampil(); });
    el.querySelectorAll("[data-w]").forEach((i) => i.oninput = () => { t[i.dataset.w] = i.value.toUpperCase(); tampil(); });
    el.querySelectorAll("[data-h]").forEach((i) => { i.oninput = () => { const v = i.value.trim().replace(/^#?/, "#"), sah = A.HEX.test(v); i.setAttribute("aria-invalid", !sah); if (sah) { t[i.dataset.h] = v.toUpperCase(); tampil(i); } }; i.onblur = () => tampil(); });
    el.querySelectorAll("[data-uk]").forEach((b) => b.onclick = () => { hp = b.dataset.uk === "hp"; ukur(); });
    const simpan = async (tombol, tema, pesan) => { try { await FC.busy(tombol, () => db.simpanProfil({ tema })); await U.muat(); FC.toast(pesan); gambarTab(); } catch (e) { FC.toast(e.message, "err"); } };
    q("[data-simpan]").onclick = (e) => simpan(e.currentTarget, t, "Tema tersimpan dan sudah tampil di halaman publik.");
    q("[data-batal]").onclick = () => { t = A.warnaSaja(tersimpan); tampil(); };
    q("[data-awal]").onclick = async (e) => { const b = e.currentTarget; if (await FC.confirm("Kembalikan ke warna awal?", "Tema yang tersimpan diganti dengan warna awal sub divisi ini.", "Kembalikan")) simpan(b, null, "Warna awal dipasang kembali."); };
    addEventListener("resize", ukur); ukur(); tampil();
  }

  /* =================================================================
     KERANGKA PANEL
     ================================================================= */
  function daftarTab() {
    const ext = (FC.bsoExt || {}).admin || [], T = (id, judul, ikon, grup, render, lencana) => ({ id, judul, ikon, grup, render, lencana });
    const khusus = "Khusus " + ctx.bso.nama;
    const bawaan = [
      T("ringkasan", "Ringkasan", "grid", "Kegiatan", tRingkasan), T("kalender", "Kalender", "cal", "Kegiatan", tKalender), T("link", "Link Kegiatan", "link", "Kegiatan", tLink),
      T("berita", "Berita Acara", "book", "Kegiatan", tBerita, async () => (await db.daftar("berita")).filter((b) => b.status !== "selesai").length),
      T("kabar", "Pengumuman", "mega", "Internal", tKabar), T("anggota", "Anggota", "users", "Internal", tAnggota)
    ].filter((t) => ada(t.id));
    if (H.tampil("daftar")) bawaan.push(T("pendaftaran", "Pendaftaran", "user", "Internal", (el) => lama(el, "Anggota baru", "Pendaftaran", H.admPendaftaran)));
    if (H.tampil("pengumuman")) bawaan.push(T("pengumuman", "Pengumuman Publik", "mega", "Internal", (el) => lama(el, "Halaman publik", "Pengumuman publik", H.admPengumuman)));
    const atur = [T("profil", "Profil Sub Divisi", "edit", "Pengaturan", tProfil), T("tema", "Tema & Warna", "spark", "Pengaturan", tTema)].filter((t) => ada(t.id));
    const tambahan = ext.map((t) => T(t.id, t.judul, t.ikon || "cards", t.grup || khusus, (el) => lama(el, t.grup || khusus, t.judul, (x) => t.render(x, ctx)), t.lencana && (() => t.lencana(ctx))));
    const semua = bawaan.concat(tambahan, atur), grup = [...new Set(["Kegiatan", "Internal"].concat(tambahan.map((t) => t.grup), "Pengaturan"))];
    return grup.flatMap((g) => semua.filter((t) => t.grup === g));
  }
  // Halaman panel lama (tab pendaftaran & tab khusus) digambar di dalam .bso-adm supaya gayanya tetap sama
  function lama(el, eyebrow, judul, gambar) { el.innerHTML = head(eyebrow, judul) + '<div class="bso-adm um-lama"><div data-isi></div></div>'; return gambar(el.querySelector("[data-isi]")); }
  const pindah = (id) => { location.hash = "#/" + id; };

  function admin(target) {
    segarkan(); app = target;
    const nama = (ctx.profil && ctx.profil.nama) || ctx.user.email, d = H.data();
    app.innerHTML = `<div class="adm"><aside class="adm-side"><div class="um-side-atas"><a class="brand" href="./"><img src="${E(A.logo(d))}" alt="" width="34" height="34"><span><b>${E(ctx.bso.nama)}</b><small>Panel pengurus${ctx.D.mode === "demo" ? " · mode demo" : ""}</small></span></a><button class="btn btn-ghost btn-sm um-keluar-hp" type="button" data-keluar aria-label="Keluar">${I("out")}</button></div>
      <nav aria-label="Menu panel"></nav><div class="who">${E(nama)}${H.linkAksesLain()}<div class="um-side-aksi"><a class="btn btn-ghost btn-sm" href="./">Halaman publik</a><button class="btn btn-ghost btn-sm" type="button" data-keluar>${I("out")} Keluar</button></div></div></aside><div class="adm-main" data-panel></div></div>`;
    gambarTab(true);
  }
  function menu() {
    const nv = app.querySelector(".adm-side nav"), tabs = daftarTab(); let g = "";
    nv.innerHTML = tabs.map((t) => { const l = t.grup !== g ? `<span class="nav-label">${E(t.grup)}</span>` : ""; g = t.grup; return `${l}<a href="#/${E(t.id)}"${t.id === tab ? ' aria-current="page"' : ""}>${I(t.ikon)} ${E(t.judul)}<span class="badge-n" data-lc="${E(t.id)}" hidden></span></a>`; }).join("");
    const on = nv.querySelector("[aria-current]"); if (on && innerWidth < 960) nv.scrollLeft = on.offsetLeft - (nv.clientWidth - on.offsetWidth) / 2;
    tabs.filter((t) => t.lencana).forEach(async (t) => { try { const n = await t.lencana(), b = [...nv.querySelectorAll("[data-lc]")].find((x) => x.dataset.lc === t.id); if (b && Number(n) > 0) { b.textContent = n; b.hidden = false; } } catch (e) { /* lencana hanya pelengkap */ } });
  }
  async function gambarTab(baru) {
    const box = app && app.querySelector("[data-panel]"); if (!box) return;
    segarkan();
    const tabs = daftarTab(), id = (location.hash.match(/^#\/([\w-]+)/) || [])[1], t = tabs.find((x) => x.id === id) || tabs[0], ganti = baru || t.id !== tab, giliran = ++urutan;
    tab = t.id; menu();
    document.title = `${t.judul} · Panel ${ctx.bso.nama}`;
    // Gambar di wadah baru: hasil halaman lama yang terlambat tidak menimpa halaman sekarang
    const el = document.createElement("div"); el.className = "um-tab";
    if (ganti) { box.innerHTML = A.TUNGGU; scrollTo(0, 0); }
    if (t.id === "tema" || (((FC.bsoExt || {}).admin || []).some((x) => x.id === t.id))) box.replaceChildren(el); // perlu sudah terpasang di halaman
    try { await t.render(el); } catch (e) { console.error(e); el.innerHTML = head(t.grup, t.judul) + A.kosong("Belum bisa dibuka", e.message); }
    if (giliran === urutan && !el.isConnected) box.replaceChildren(el);
  }
  addEventListener("hashchange", () => { if (!app || !app.querySelector("[data-panel]")) return; if (document.querySelector(".modal")) FC.closeModal(); gambarTab(); });

  U.admin = admin;
})();
