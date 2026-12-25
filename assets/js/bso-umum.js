/* =====================================================================
   FMIPA Connect — DASHBOARD UMUM sub divisi (halaman publik, tema, kalender)
   Dipakai bersama semua sub divisi. Isi khusus tiap sub divisi tetap ditulis di
   <slug>/app.js (FC.bsoExt) dan setelannya di bso-config.js (`tema`, `umum`).

   Aktif hanya di folder yang memuat berkas ini SEBELUM bso-page.js:
     bso-umum.css, bso-umum-data.js, bso-umum.js (admin.html: + bso-umum-panel.js)
   Tanpa berkas itu, halaman sub divisi tampil seperti biasa.

   Cara pakai lengkap: README.md bagian "Dashboard umum sub divisi".
   ===================================================================== */
(function () {
  const FC = window.FC, E = FC.esc, I = FC.icon;
  const SLUG = document.body.dataset.bso || "", ROOT = document.body.dataset.root || "../";
  const REG = window.FC_BSO || { daftar: [], cari: () => null };
  const BSO = REG.cari(SLUG) || {};
  const SET = BSO.umum || {};
  const PRATINJAU = /[?&]pratinjau-tema=1\b/.test(location.search);
  let ctx, H, db;
  let simpanan = { profil: {}, tema: null }, publik = { jumlah: 0, bidang: {}, pengurus: [] };

  /* =================================================================
     TEMA & WARNA: 4 warna dasar, turunannya mengisi variabel style.css
     Urutan: pilihan pengurus (database) > `tema` di bso-config.js > marun-emas
     ================================================================= */
  const PRESET = {
    marun: { nama: "Marun Emas", latar: "#510D0D", kartu: "#8B1E1A", tombol: "#E7B443", tulisan: "#F3DCA0" },
    hijau: { nama: "Hijau", latar: "#0F1F0A", kartu: "#2F5A12", tombol: "#DFF75B", tulisan: "#F1F7DC" },
    biru: { nama: "Biru", latar: "#0B2140", kartu: "#1C4C85", tombol: "#8FD0F0", tulisan: "#E8F3FA" },
    ungu: { nama: "Ungu", latar: "#2B1242", kartu: "#5C2C88", tombol: "#E2B9F5", tulisan: "#F6EAFB" }
  };
  const KUNCI = ["latar", "kartu", "tombol", "tulisan"];
  const HEX = /^#[0-9a-f]{6}$/i;
  const temaSah = (t) => !!t && KUNCI.every((k) => HEX.test(t[k] || ""));
  const warnaSaja = (t) => Object.fromEntries(KUNCI.map((k) => [k, t[k].toUpperCase()]));
  const temaAwal = () => { const t = typeof BSO.tema === "string" ? PRESET[BSO.tema] : BSO.tema; return warnaSaja(temaSah(t) ? t : PRESET.marun); };

  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const campur = (a, b, p) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(v * p + y[i] * (1 - p)).toString(16).padStart(2, "0")).join("").toUpperCase(); };
  const terang = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const kontras = (a, b) => { const x = terang(a), y = terang(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // Warna tulisan (gelap/terang) yang paling terbaca di atas satu atau beberapa warna
  const tinta = (dasar, gelap) => { const m = (c) => Math.min(...[].concat(dasar).map((d) => kontras(c, d))); return m(gelap) >= m("#FFFFFF") ? gelap : "#FFFFFF"; };

  function cssTema(t) {
    const { latar, kartu, tombol, tulisan } = t;
    const hijau = campur(tombol, kartu, 0.82);
    const latarTerang = terang(latar) > 0.4;
    const dalam = latarTerang ? campur(latar, kartu, 0.92) : campur(latar, "#000000", 0.45);
    const ink = tinta([tombol, hijau], campur(latarTerang ? tulisan : latar, "#000000", 0.45));
    const panel = terang(latar) > terang(tulisan) ? latar : tulisan, panelTeks = panel === latar ? tulisan : latar;
    const tembus = (w, p) => `color-mix(in srgb, ${w} ${p}%, transparent)`;
    const v = {
      cream: tulisan, text: tulisan, lime: tombol, green: hijau, olive: hijau, forest: kartu, tint: kartu,
      bg: latar, "bg-2": campur(latar, kartu, 0.72), "bg-3": campur(latar, kartu, 0.5), "bg-deep": dalam,
      "sage-1": hijau, "sage-2": kartu, muted: campur(tulisan, latar, 0.84), dim: campur(tulisan, latar, 0.7), ink,
      line: tembus(tombol, 30), "line-2": tembus(tombol, 52), warn: tulisan, danger: tulisan,
      glass: `linear-gradient(160deg, ${tembus(kartu, 62)}, ${tembus(kartu, 28)})`,
      "um-sel": tembus(dalam, 55), "um-panel": panel, "um-panel-teks": panelTeks
    };
    return `:root:root{${Object.entries(v).map(([k, x]) => `--${k}:${x} !important`).join(";")};color-scheme:${latarTerang ? "light" : "dark"}}`;
  }
  let temaKini = null;
  function terapkanTema(t) {
    if (!temaSah(t)) t = temaAwal();
    temaKini = warnaSaja(t);
    let s = document.getElementById("umTema");
    if (!s) { s = document.createElement("style"); s.id = "umTema"; document.head.appendChild(s); }
    s.textContent = cssTema(temaKini);
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = temaKini.latar;
  }
  // Periksa keterbacaan: { ok, simpan, pesan }
  function periksaTema(t) {
    const teks = Math.min(kontras(t.tulisan, t.latar), kontras(t.tulisan, t.kartu)), aksen = kontras(t.tombol, t.latar);
    if (teks < 3) return { ok: false, simpan: false, pesan: "Tulisan sulit dibaca di atas latar atau kartu. Pilih warna yang lebih berbeda terang gelapnya." };
    if (aksen < 2) return { ok: false, simpan: false, pesan: "Warna tombol hampir sama dengan latar. Pilih warna yang lebih berbeda." };
    if (teks < 4.5) return { ok: false, simpan: true, pesan: "Tulisan masih terbaca, tapi kurang jelas untuk teks kecil. Sebaiknya bedakan lagi terang gelapnya." };
    if (aksen < 3) return { ok: false, simpan: true, pesan: "Tombol dan ikon kurang menonjol di atas latar. Sebaiknya bedakan lagi warnanya." };
    return { ok: true, simpan: true, pesan: "Tulisan mudah dibaca di atas latar ini" };
  }
  // Pasang tema terakhir sejak awal supaya warna tidak berkedip saat halaman dimuat
  const KEY_TEMA = "fc_tema_" + SLUG;
  let temaSimpan = null;
  if (!PRATINJAU) { try { temaSimpan = JSON.parse(localStorage.getItem(KEY_TEMA)); } catch (e) { /* abaikan */ } }
  terapkanTema(temaSimpan);
  document.body.classList.add("umum");
  if (PRATINJAU) document.body.classList.add("um-pratinjau");

  /* =================================================================
     ALAT BANTU
     ================================================================= */
  const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const BLN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const hariIni = () => iso(new Date());
  const keTgl = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
  const tglPanjang = (s) => { const d = keTgl(s); return `${HARI[d.getDay()]}, ${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}`; };
  const rentang = (e) => (e.tanggal_selesai && e.tanggal_selesai !== e.tanggal ? `${FC.fmtDate(e.tanggal)} sampai ${FC.fmtDate(e.tanggal_selesai)}` : tglPanjang(e.tanggal));
  const jamTeks = (e) => (e.jam ? String(e.jam).replace(":", ".") + (e.jam_selesai ? "–" + String(e.jam_selesai).replace(":", ".") : "") : "");
  const ringkas = (e) => [jamTeks(e), e.format, e.tempat].filter(Boolean).join(" · ");
  const akhir = (e) => e.tanggal_selesai || e.tanggal;
  const isi = (v) => v !== null && v !== undefined && v !== "" && (!Array.isArray(v) || v.length > 0);
  const baris = (s) => String(s || "").split("\n").map((x) => x.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, "").trim()).filter(Boolean);
  const tautan = (u) => (/^(#|\.\.?\/)[\w#/.?=&-]*$/.test(u || "") ? u : FC.safeUrl(u));
  const luar = (u) => (/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : "");
  const ikonLink = { formulir: "edit", presensi: "check", rapat: "play", dokumentasi: "camera", dokumen: "book", grup: "chat", lain: "link" };
  const kosong = (judul, teks, aksi) => `<div class="empty">${judul ? `<h3>${E(judul)}</h3>` : ""}<p>${E(teks)}</p>${aksi || ""}</div>`;
  const CONTOH = '<span class="contoh-tag">CONTOH</span>';
  const urlSitus = (hash) => new URL("./" + hash, location.href.replace(/admin\.html.*$/, "")).href;
  async function salin(teks) {
    try { await navigator.clipboard.writeText(teks); FC.toast("Tautan disalin."); }
    catch (e) { FC.openModal(`<h2>Salin tautan</h2><div class="field" style="margin-top:16px"><label for="um-salin">Tekan lama lalu salin</label><input id="um-salin" readonly value="${E(teks)}"></div>`, { label: "Salin tautan" }).querySelector("input").select(); }
  }
  const sembunyi = (id) => (SET.sembunyikan || []).includes(id);
  const homeSembunyi = (id) => (SET.berandaSembunyikan || []).includes(id);
  const demo = () => ctx.D.mode === "demo";

  /* ---------- data profil: contoh (demo) < bso-config.js < isian panel ---------- */
  const profil = () => simpanan.profil || {};
  function data(d) {
    const p = profil(), hasil = Object.assign({}, demo() ? window.FC_UMUM_CONTOH : {}, d);
    Object.keys(p).forEach((k) => { if (isi(p[k])) hasil[k] = k === "kontak" ? Object.assign({}, d.kontak, p.kontak) : p[k]; });
    return hasil;
  }
  // Penanda CONTOH untuk isian yang belum diisi sub divisi (hanya muncul di mode demo)
  const tanda = (k) => (demo() && !isi(profil()[k]) && !isi((ctx.bso || {})[k]) ? " " + CONTOH : "");
  const logo = (d) => FC.imgUrl(d.logo) || `${ROOT}assets/img/bso/${SLUG}.svg`;
  const periode = (d) => d.periode || SET.periode || REG.periode || "";
  const contohNama = (a) => /^Contoh:/.test(a.nama || "");
  function pengurus(d) {
    const rows = publik.pengurus || [];
    const punya = isi((ctx.bso || {}).pengurus);
    return rows.length && !(punya && rows.every(contohNama)) ? rows : (d.pengurus || []);
  }

  /* =================================================================
     KALENDER
     ================================================================= */
  const JENIS_BAWAAN = [
    { id: "kegiatan", label: "Kegiatan", gaya: "utama" },
    { id: "rapat", label: "Rapat", gaya: "lembut" },
    { id: "tenggat", label: "Tenggat", gaya: "tegas" },
    { id: "libur", label: "Libur", gaya: "garis" }
  ];
  const JENIS = (SET.jenisKegiatan || []).map((j) => Object.assign({}, JENIS_BAWAAN.find((b) => b.id === j.id), j))
    .concat(JENIS_BAWAAN.filter((b) => !(SET.jenisKegiatan || []).some((j) => j.id === b.id))).filter((j) => j.pakai !== false);
  const jenisDari = (id) => JENIS.find((j) => j.id === id) || JENIS_BAWAAN.find((j) => j.id === id) || { id, label: id || "Kegiatan", gaya: "utama" };
  const kelasJenis = (j) => "j-" + (["utama", "lembut", "tegas", "garis"].includes(j.gaya) ? j.gaya : "utama");
  const gayaJenis = (j) => (HEX.test(j.warna || "") ? ` style="background:${j.warna}!important;color:${tinta(j.warna, "#1A1A1A")}!important;box-shadow:none"` : "");
  const chipJenis = (id) => { const j = jenisDari(id); return `<span class="chip um-chip ${kelasJenis(j)}"${gayaJenis(j)}>${E(j.label)}</span>`; };

  // Samakan bentuk acara tambahan dari app.js (FC.bsoExt.kegiatan / FC.bsoExt.acara)
  function normal(x) {
    const jam = (v) => { const m = String(v || "").match(/^(\d{1,2})[.:](\d{2})/); return m ? m[1].padStart(2, "0") + ":" + m[2] : null; };
    const tgl = (v) => (/^\d{4}-\d{2}-\d{2}/.test(v || "") ? String(v).slice(0, 10) : null);
    const t = tgl(x.tanggal); if (!t || !x.judul) return null;
    const z = tgl(x.tanggal_selesai) || tgl(x.selesai);
    return { judul: x.judul, jenis: x.jenis || "kegiatan", tanggal: t, tanggal_selesai: z && z > t ? z : null, jam: jam(x.jam), jam_selesai: jam(x.jam_selesai) || jam(x.selesai),
      format: x.format || "", tempat: x.tempat || "", isi: x.isi || "", link: x.link || "", href: x.href || "", publik: true, luar: true };
  }
  async function kegiatan() {
    const ext = FC.bsoExt || {}, semua = await db.daftar("kegiatan");
    for (const f of [ext.kegiatan, ext.acara]) {
      if (typeof f !== "function") continue;
      try { (await f(ctx) || []).map(normal).filter(Boolean).forEach((x) => semua.push(x)); } catch (e) { console.error(e); }
    }
    return semua.sort((a, b) => (a.tanggal + (a.jam || "")).localeCompare(b.tanggal + (b.jam || "")));
  }
  const terdekat = (rows, n) => rows.filter((e) => akhir(e) >= hariIni() && e.jenis !== "libur").slice(0, n);

  function kartuAcara(e, aksi) {
    const d = keTgl(e.tanggal);
    return `<div class="ev"><div class="dt"><b>${d.getDate()}</b><small>${HARI[d.getDay()].slice(0, 3)}, ${BLN[d.getMonth()].slice(0, 3)}</small></div>
      <div><h3>${E(e.judul)}</h3><p>${E([e.tanggal_selesai ? "sampai " + FC.fmtDate(e.tanggal_selesai) : "", ringkas(e)].filter(Boolean).join(" · "))}</p></div>
      <div class="ev-r">${chipJenis(e.jenis)}${aksi || ""}</div></div>`;
  }
  function isiAcara(e) {
    const u = tautan(e.link), h = tautan(e.href);
    return `<dl class="kv"><dt>Tanggal</dt><dd>${E(rentang(e))}</dd>${jamTeks(e) ? `<dt>Jam</dt><dd>${E(jamTeks(e))}</dd>` : ""}${e.format ? `<dt>Format</dt><dd>${E(e.format)}</dd>` : ""}${e.tempat ? `<dt>Tempat</dt><dd>${E(e.tempat)}</dd>` : ""}</dl>
      ${e.isi ? `<p class="prose">${E(e.isi)}</p>` : ""}${e.publik === false ? '<p class="muted um-kecil">Hanya terlihat oleh anggota.</p>' : ""}
      ${u || h ? `<div class="modal-actions">${u ? `<a class="btn btn-primary btn-sm" href="${E(u)}"${luar(u)}>Buka tautan ${I("arrow")}</a>` : ""}${h ? `<a class="btn btn-ghost btn-sm" data-close href="${E(h)}"${luar(h)}>Lihat halaman</a>` : ""}</div>` : ""}`;
  }
  /* kalender(el, { rows, saatHari(tanggal, acara), saatAcara(acara), daftar: true }) */
  function kalender(el, opt) {
    opt = opt || {};
    const rows = opt.rows || [];
    let ref = opt.ref || new Date();
    const buka = (tgl, ev) => {
      if (ev.length === 1 && opt.saatAcara) return opt.saatAcara(ev[0]);
      if (!ev.length) return opt.saatHari && opt.saatHari(tgl);
      const d = FC.openModal(`<h2>${E(tglPanjang(tgl))}</h2>${ev.map((e) => `<section class="um-hari">${chipJenis(e.jenis)}<h3>${E(e.judul)}</h3>${isiAcara(e)}${opt.saatAcara && !e.luar ? `<button class="btn btn-ghost btn-sm" type="button" data-ubah="${ev.indexOf(e)}">${I("edit")} Ubah</button>` : ""}</section>`).join("")}
        ${opt.saatHari ? `<div class="modal-actions"><button class="btn btn-ghost btn-sm" type="button" data-tambah>${I("plus")} Tambah di tanggal ini</button></div>` : ""}`, { label: "Kegiatan " + tglPanjang(tgl) });
      d.querySelectorAll("[data-ubah]").forEach((b) => b.onclick = () => opt.saatAcara(ev[+b.dataset.ubah]));
      const t = d.querySelector("[data-tambah]"); if (t) t.onclick = () => opt.saatHari(tgl);
    };
    function gambar() {
      const y = ref.getFullYear(), m = ref.getMonth(), awal = new Date(y, m, 1 - new Date(y, m, 1).getDay());
      const baris = Math.ceil((new Date(y, m, 1).getDay() + new Date(y, m + 1, 0).getDate()) / 7);
      const sel = Array.from({ length: baris * 7 }, (_, i) => { const d = new Date(awal); d.setDate(awal.getDate() + i); return d; });
      const pada = (t) => rows.filter((e) => e.tanggal <= t && akhir(e) >= t);
      const p = `${y}-${String(m + 1).padStart(2, "0")}`;
      const bulanIni = rows.filter((e) => e.tanggal.slice(0, 7) <= p && akhir(e).slice(0, 7) >= p);
      const jenisAda = JENIS.filter((j) => !rows.length || rows.some((e) => e.jenis === j.id));
      el.innerHTML = `<div class="cal um-cal"><div class="cal-head"><h3>${BLN[m]} <small>${y}</small></h3>
          <div class="cal-nav"><button class="btn btn-ghost btn-sm" type="button" data-m="-1" aria-label="Bulan sebelumnya">‹</button><button class="btn btn-ghost btn-sm" type="button" data-m="0">Hari ini</button><button class="btn btn-ghost btn-sm" type="button" data-m="1" aria-label="Bulan berikutnya">›</button></div></div>
        <div class="cal-grid">${["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => `<div class="cal-dow">${d}</div>`).join("")}
        ${sel.map((d) => {
          const t = iso(d), ev = pada(t), bisa = ev.length || opt.saatHari;
          const cls = `cal-cell${d.getMonth() !== m ? " out" : ""}${t === hariIni() ? " today" : ""}${ev.some((e) => e.jenis === "libur") ? " libur" : ""}`;
          const dalam = `<span class="d">${d.getDate()}</span>${ev.slice(0, 3).map((e) => { const j = jenisDari(e.jenis); return `<span class="cal-ev ${kelasJenis(j)}"${gayaJenis(j)}>${E(e.judul)}</span>`; }).join("")}${ev.length > 3 ? `<span class="lagi">+${ev.length - 3}</span>` : ""}`;
          return bisa ? `<button type="button" class="${cls}" data-t="${t}" aria-label="${E(tglPanjang(t))}${ev.length ? ": " + E(ev.map((e) => e.judul).join(", ")) : ", tambah kegiatan"}">${dalam}</button>` : `<div class="${cls}">${dalam}</div>`;
        }).join("")}</div>
        <div class="leg">${jenisAda.map((j) => `<span><i class="${kelasJenis(j)}"${gayaJenis(j)}></i>${E(j.label)}</span>`).join("")}</div>
        ${opt.daftar === false ? "" : `<div class="row-list um-cal-list">${bulanIni.length ? bulanIni.map((e) => kartuAcara(e)).join("") : `<p class="muted um-kecil">Belum ada kegiatan di bulan ini.</p>`}</div>`}</div>`;
      el.querySelectorAll("[data-m]").forEach((b) => b.onclick = () => { const k = +b.dataset.m; ref = k ? new Date(y, m + k, 1) : new Date(); gambar(); const f = el.querySelector(`[data-m="${k}"]`); if (f) f.focus({ preventScroll: true }); });
      el.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => buka(b.dataset.t, pada(b.dataset.t)));
    }
    gambar();
  }

  /* =================================================================
     BAGIAN HALAMAN (markup mengikuti beranda BEM di app.js)
     ================================================================= */
  const kepala = (eyebrow, judul, teks, tambahan) => `<div class="section-head split"><div><span class="eyebrow">${E(eyebrow)}</span><h2 style="margin-top:14px">${judul}${tambahan || ""}</h2></div>${teks ? `<p>${E(teks)}</p>` : ""}</div>`;
  const sesi = (id, dalam, atas) => `<section class="section um-sec" data-sec="${id}"${atas ? ' style="padding-top:clamp(40px,6vw,72px)"' : ""}><div class="wrap">${dalam}</div></section>`;
  const fotoAtau = (src, label, grup) => { const f = H.foto(src, label); return `<div class="ph"${f ? "" : ` role="img" aria-label="${E(label)}"`}>${f || (grup ? SIL_GRUP : SIL)}</div>`; };
  const SIL = '<svg class="sil" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="40" r="17" fill="currentColor"/><path d="M14 100c0-24 16-36 36-36s36 12 36 36Z" fill="currentColor"/></svg>';
  const SIL_GRUP = '<svg class="sil" viewBox="0 0 160 90" style="width:92%" aria-hidden="true"><g fill="currentColor"><circle cx="40" cy="38" r="12"/><path d="M14 90c0-18 11-28 26-28s26 10 26 28Z"/><circle cx="120" cy="38" r="12"/><path d="M94 90c0-18 11-28 26-28s26 10 26 28Z"/><circle cx="80" cy="30" r="14"/><path d="M50 90c0-21 13-32 30-32s30 11 30 32Z"/></g></svg>';

  function statistik(d) {
    const bidang = Object.keys(publik.bidang || {}).length;
    return [[publik.jumlah, "Anggota", "users"], [(d.program || []).length, "Program Kerja", "flag"], bidang ? [bidang, "Bidang", "grid"] : [(d.fokus || []).length, "Fokus Kegiatan", "grid"], [periode(d), "Periode", "cal"]].filter((x) => x[0]);
  }
  const statHtml = (st) => (st.length ? `<div class="stats">${st.map(([a, l, i]) => `<div class="stat"><div><b>${E(a)}</b><span>${E(l)}</span></div>${I(i)}</div>`).join("")}</div>` : "");

  function kontakBagian(d) {
    const k = d.kontak || {}, wa = H.waLink(k.whatsapp), ig = String(k.instagram || "").replace(/^@/, ""), peta = FC.safeUrl(k.maps_link);
    const ci = [
      k.alamat && ["pin", "Alamat", `<span>${E(k.alamat)}</span>`],
      wa && ["phone", "WhatsApp" + (k.narahubung ? " · " + k.narahubung : ""), `<a href="${E(wa)}" target="_blank" rel="noopener">${E(k.whatsapp)}</a>`],
      k.email && ["mail", "Email", `<a href="mailto:${E(k.email)}">${E(k.email)}</a>`],
      ig && ["camera", "Instagram", `<a href="https://instagram.com/${E(encodeURIComponent(ig))}" target="_blank" rel="noopener">@${E(ig)}</a>`]
    ].filter(Boolean);
    if (!ci.length) return "";
    return `<div class="contact-grid um-kontak"><div class="ci-list">${ci.map(([i, l, v]) => `<div class="ci"><span class="ic">${I(i)}</span><div><small>${E(l)}</small>${v}</div></div>`).join("")}
        ${peta ? `<div><a class="btn btn-ghost btn-sm" href="${E(peta)}" target="_blank" rel="noopener">${I("pin")} Buka di Google Maps</a></div>` : ""}</div>
      ${wa ? `<form class="form-card" data-wa="${E(wa)}" novalidate><h3 class="form-section-title">Kirim pesan</h3><div class="form-grid" style="margin-top:14px">
        <div class="field"><label for="wa-nama">Nama</label><input id="wa-nama" name="nama" autocomplete="name"></div>
        <div class="field"><label for="wa-pesan">Pesan</label><textarea id="wa-pesan" name="pesan" style="min-height:96px"></textarea></div>
        <a class="btn btn-primary btn-block" data-kirim target="_blank" rel="noopener" href="${E(wa)}">${I("phone")} Kirim lewat WhatsApp</a>
        <span class="hint">Pesan akan terbuka di WhatsApp untuk kamu kirim sendiri.</span></div></form>` : ""}</div>`;
  }
  function pasangKontak(el) {
    const f = el.querySelector("[data-wa]"); if (!f) return;
    f.onsubmit = (e) => e.preventDefault();
    f.oninput = () => { const v = FC.formData(f); f.querySelector("[data-kirim]").href = `${f.dataset.wa}?text=${encodeURIComponent(`Halo ${ctx.bso.nama}${v.nama ? ", saya " + v.nama : ""}.${v.pesan ? "\n\n" + v.pesan : ""}`)}`; };
  }
  function sponsorBagian(d) {
    const s = (d.sponsor || []).filter((x) => x && (x.nama || x.logo)); if (!s.length) return "";
    return `<section class="section um-sec sponsor-sec" data-sec="sponsor"><div class="wrap"><div class="section-head" style="text-align:center;justify-items:center"><span class="eyebrow">Didukung oleh</span><h2 style="margin-top:2px">Mitra &amp; <em>sponsor</em>${tanda("sponsor")}</h2><p>Terima kasih kepada mitra yang telah mendukung kegiatan ${E(ctx.bso.nama)}.</p></div>
      <div class="sponsor-panel">${s.map((x) => {
        const u = FC.safeUrl(x.url), g = FC.imgUrl(x.logo), n = x.nama || "Mitra", c = "sp-logo" + (["besar", "kecil"].includes(x.ukuran) ? " sp-" + x.ukuran : "");
        const dalam = g ? `<img src="${E(g)}" alt="${E(n)}" loading="lazy">` : `<span class="sp-ph">${I("spark")}<b>${E(n)}</b></span>`;
        return u ? `<a class="${c}" href="${E(u)}" target="_blank" rel="noopener noreferrer" title="${E(n)}">${dalam}</a>` : `<div class="${c}" title="${E(n)}">${dalam}</div>`;
      }).join("")}</div></div></section>`;
  }

  const LAYANAN = [
    { id: "link", ikon: "link", untuk: "Terbuka untuk umum", judul: "Link Kegiatan", teks: "Formulir pendaftaran, presensi, dokumentasi, dan tautan kegiatan lainnya." },
    { id: "berita-acara", ikon: "book", untuk: "Khusus anggota", judul: "Berita Acara", teks: "Catatan rapat dan kegiatan: kehadiran, pembahasan, hasil, dan tindak lanjut." },
    { id: "kabar", ikon: "mega", untuk: "Khusus anggota", judul: "Pengumuman", teks: "Kabar terbaru dari pengurus untuk seluruh anggota sub divisi." }
  ];
  const hrefKalender = () => (SET.kalenderHref ? tautan(SET.kalenderHref) : "") || "#/kalender";

  /* ---------- Beranda ---------- */
  function hBeranda(el) {
    const b = ctx.bso, d = H.data(), list = H.halaman(), punya = (id) => list.some((h) => h.id === id);
    const st = statistik(d), prog = d.program || [], khas = list.filter((h) => h.khas && h.menu !== false);
    const cta = b.cta || (punya("daftar") ? { teks: ctx.info.pendaftaran_buka ? "Daftar jadi anggota" : "Info pendaftaran", href: "#/daftar" } : prog.length ? { teks: "Program Kerja", href: "#/program" } : null);
    const vid = FC.ytId(typeof d.video === "object" && d.video ? d.video.url : d.video);
    const pita = ((d.fokus || []).length ? d.fokus : prog).map((x) => x.judul).filter(Boolean);
    const layanan = LAYANAN.filter((l) => punya(l.id));
    const kontak = kontakBagian(d);
    const tampil = (id, ada) => ada && !homeSembunyi(id);
    el.innerHTML = `
      <section class="hero hero-org um-hero"><div class="wrap hero-grid"><div>
        <span class="eyebrow">Selamat datang di</span><h1>${E(b.nama)}<em>BEM FMIPA UM</em></h1>
        ${d.kepanjangan ? `<p class="um-panjang">${E(d.kepanjangan)}</p>` : ""}${periode(d) ? `<div class="period">Periode ${E(periode(d))}</div>` : ""}
        ${d.tagline ? `<p class="tagline" style="margin-top:14px">${E(d.tagline)}</p>` : ""}<p class="lead">${E(ctx.deskripsi)}</p>
        <div class="hero-cta">${cta ? `<a class="btn btn-primary btn-lg" href="${E(tautan(cta.href))}">${E(cta.teks)} ${I("arrow")}</a>` : ""}<a class="btn btn-ghost btn-lg" href="#/tentang">Tentang Kami</a></div>
        ${statHtml(st)}</div>
        <div class="emblem" aria-hidden="true"><span class="ring r1"></span><span class="ring r2"></span><div class="logo-disc${FC.imgUrl(d.logo) ? "" : " um-gelap"}"><img src="${E(logo(d))}" alt=""></div>
          ${st.slice(0, 3).map(([a, l, i], n) => `<div class="badge e${n + 1}">${I(i)} <span><b>${E(a)}</b> ${E(l)}</span></div>`).join("")}</div>
      </div></section>
      ${pita.length ? `<div class="marquee" aria-hidden="true"><div class="marquee-track">${Array(2).fill(Array(Math.max(1, Math.ceil(8 / pita.length))).fill(pita.map((x) => `<span>${E(x)}</span>`).join("")).join("")).join("")}</div></div>` : ""}
      ${tampil("video", vid) ? sesi("video", `<div class="video-card"><button class="video-thumb" type="button" data-video aria-label="Putar video profil"><img src="https://i.ytimg.com/vi/${E(vid)}/hqdefault.jpg" alt="" loading="lazy" class="um-thumb"><span class="play">${I("play")}</span><span class="vt-cap">${E([b.nama, periode(d)].filter(Boolean).join(" · "))}</span></button>
        <div><span class="eyebrow">Video profil</span><h2 style="font-size:clamp(2rem,4.5vw,3rem);margin:14px 0 12px">Kenali ${E(b.nama)}</h2><p class="muted">Lihat lebih dekat orang-orang dan kegiatan sub divisi kami.</p>
        <div class="hero-cta"><button class="btn btn-primary" type="button" data-video>Tonton sekarang</button><a class="btn btn-ghost" href="https://youtu.be/${E(vid)}" target="_blank" rel="noopener">Buka di YouTube</a></div></div></div>`, true) : ""}
      ${tampil("program", prog.length && punya("program")) ? sesi("program", kepala("Program kerja", "Program <em>unggulan</em>", `Program kerja ${b.nama} selama satu periode.`, tanda("program")) + `<div class="services">${prog.slice(0, 6).map((p, i) => `<article class="service"><span class="num">${String(i + 1).padStart(2, "0")}</span><div class="ic">${I(p.ikon || ["spark", "cap", "users", "heart", "flag", "trophy"][i])}</div>${p.mulai ? `<span class="dept">${E(H.fmtTgl(p.mulai))}</span>` : ""}<h3>${E(p.judul)}</h3><p>${E(p.isi || "")}</p></article>`).join("")}</div>
        <div class="um-semua"><a class="btn btn-ghost" href="#/program">Lihat semua program ${I("arrow")}</a></div>`, !vid) : ""}
      ${tampil("khas", khas.length) ? sesi("khas", kepala("Khas " + b.nama, "Jelajahi <em>lebih jauh</em>", `Halaman khusus dari ${b.nama}.`) + `<div class="services um-pas">${khas.map((h) => `<article class="service um-pendek"><div class="ic">${I(h.ikon || "spark")}</div><h3>${E(h.judul)}</h3><p>${E(h.sub || "")}</p><a class="btn btn-ghost btn-sm" href="#/${E(h.id)}" aria-label="Buka ${E(h.judul)}">Buka ${I("arrow")}</a></article>`).join("")}</div>`) : ""}
      <div data-ext-beranda></div>
      ${tampil("kalender", !sembunyi("kalender")) ? sesi("kalender", kepala("Agenda", "Kalender <em>kegiatan</em>", "Pilih tanggal untuk melihat detail kegiatannya.") + `<div data-cal><div class="skeleton"></div></div><div class="um-semua"><a class="btn btn-ghost" href="${E(hrefKalender())}">Buka kalender ${I("arrow")}</a></div>`) : ""}
      ${tampil("prestasi", (d.prestasi || []).length) ? sesi("prestasi", `<div class="section-head split"><div><span class="eyebrow">Kebanggaan kami</span><h2 style="margin-top:14px">Prestasi <em>anggota</em>${tanda("prestasi")}</h2></div><div class="carousel-nav"><button class="icon-btn flip" type="button" data-car="-1" aria-label="Sebelumnya">${I("arrow")}</button><button class="icon-btn" type="button" data-car="1" aria-label="Berikutnya">${I("arrow")}</button></div></div>
        <div class="carousel"><div class="carousel-track" tabindex="0" aria-label="Daftar prestasi">${d.prestasi.map((x) => `<article class="award"><span class="aw-top">${E(b.nama)}</span><span class="aw-h">Selamat &amp; Sukses</span><div class="aw-face">${fotoAtau(x.foto, "Foto " + (x.nama || "anggota"))}</div><span class="aw-rank">${E(x.peringkat || "")}</span><span class="aw-lomba">${E([x.lomba, x.tahun].filter(Boolean).join(" "))}</span><span class="aw-name">${E([x.nama, x.prodi].filter(Boolean).join(" · "))}</span></article>`).join("")}</div></div>`) : ""}
      ${tampil("layanan", layanan.length) ? sesi("layanan", kepala("Untuk anggota", "Layanan <em>anggota</em>", "Semua keperluan kegiatan sub divisi dalam satu tempat.") + `<div class="services um-pas">${layanan.map((l) => `<article class="service"><div class="ic">${I(l.ikon)}</div><span class="dept">${E(l.untuk)}</span><h3>${E(l.judul)}</h3><p>${E(l.teks)}</p><a class="btn btn-ghost btn-sm" href="#/${l.id}" aria-label="Buka ${E(l.judul)}">Buka ${I("arrow")}</a></article>`).join("")}</div>`) : ""}
      ${tampil("kontak", kontak) ? sesi("kontak", kepala("Kontak", "Hubungi <em>kami</em>", "Punya pertanyaan, ajakan kolaborasi, atau ingin bergabung? Sampaikan langsung.", tanda("kontak")) + kontak) : ""}
      ${homeSembunyi("sponsor") ? "" : sponsorBagian(d)}`;
    el.querySelectorAll("[data-video]").forEach((x) => x.onclick = () => FC.openModal(`<h2>Video profil ${E(b.nama)}</h2><div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(vid)}?autoplay=1&rel=0" title="Video profil ${E(b.nama)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`, { wide: true, label: "Video profil" }));
    const tr = el.querySelector(".carousel-track");
    el.querySelectorAll("[data-car]").forEach((x) => x.onclick = () => tr.scrollBy({ left: +x.dataset.car * tr.clientWidth * 0.8, behavior: "smooth" }));
    pasangKontak(el);
    isiKalender(el.querySelector("[data-cal]"));
    const xb = (FC.bsoExt || {}).beranda;
    if (typeof xb === "function") { try { xb(el.querySelector("[data-ext-beranda]"), ctx); } catch (e) { console.error(e); } }
  }
  async function isiKalender(el) {
    if (!el) return;
    try { kalender(el, { rows: await kegiatan() }); } catch (e) { el.innerHTML = kosong("", e.message); }
  }

  /* ---------- Tentang ---------- */
  function struktur(rows) {
    const node = (p, c) => `<div class="oc-node ${c || ""}"><b>${E(p.nama)}</b><small>${E(p.jabatan || "")}${p.tingkat === 3 && p.bidang && publik.bidang[p.bidang] ? ` · ${publik.bidang[p.bidang]} orang` : ""}</small></div>`;
    const ketua = rows.filter((p) => p.tingkat === 1), lain = rows.filter((p) => p.tingkat > 1 && p.tingkat < 4);
    const kelompok = lain.length <= 5 ? [lain] : [2, 3].flatMap((t) => { const r = lain.filter((p) => p.tingkat === t), n = Math.ceil(r.length / 5) || 1, u = Math.ceil(r.length / n); return Array.from({ length: n }, (_, i) => r.slice(i * u, (i + 1) * u)); });
    const brs = kelompok.filter((k) => k.length);
    return `<div class="org-chart um-oc">${ketua.length ? `<div class="um-oc-atas">${ketua.map((p) => node(p, "top")).join("")}</div>${brs.length ? '<div class="oc-stem"></div>' : ""}` : ""}
      ${brs.map((k, i) => `<div class="um-oc-row${i < brs.length - 1 ? " lanjut" : ""}" style="--n:${k.length}">${k.map((p) => `<div class="oc-col">${node(p)}</div>`).join("")}</div>`).join("")}</div>`;
  }
  // bso-config.js memakai { nama, jabatan }; tingkat ditebak dari jabatannya
  const denganTingkat = (p) => (p.tingkat ? p : Object.assign({}, p, { tingkat: /^ketua\b/i.test(p.jabatan || "") ? 1 : /koordinator|kepala|bidang/i.test(p.jabatan || "") ? 3 : 2 }));

  function hTentang(el) {
    const b = ctx.bso, d = H.data(), peng = pengurus(d).map(denganTingkat), fokus = d.fokus || [], misi = d.misi || [], nilai = d.nilai || [];
    const adaKontak = H.halaman().some((h) => h.id === "kontak");
    const tandaP = peng.length && peng.every(contohNama) ? " " + CONTOH : "";
    el.innerHTML = `<section class="page-hero"><div class="wrap"><nav class="crumbs" aria-label="Lokasi"><a href="${ROOT}">BEM FMIPA</a><span>/</span><a href="#/">${E(b.nama)}</a><span>/</span><span>Tentang</span></nav>
        <h1>Tentang <em>kami</em></h1><p>Kenali ${E(b.nama)}: siapa kami, ke mana kami melangkah, dan orang-orang yang menggerakkannya.</p></div></section>
      ${sesi("siapa", `<div class="about-grid"><div class="about-copy"><span class="eyebrow">Siapa kami</span><h2>${E(b.nama)}</h2>${d.kepanjangan ? `<p class="um-panjang">${E(d.kepanjangan)}</p>` : ""}<p>${E(ctx.deskripsi)}</p><p>Sub divisi Departemen ${E(b.departemen)} BEM FMIPA UM.</p>${statHtml(statistik(d))}</div>
        <div class="about-photo">${fotoAtau(d.fotoBersama, "Foto bersama " + b.nama, true)}</div></div>`, true)}
      ${fokus.length ? sesi("fokus", kepala("Fokus kegiatan", "Apa yang <em>kami lakukan</em>", "", tanda("fokus")) + `<div class="bso-fokus">${fokus.map((f, i) => `<article class="bso-card"><span class="bso-num">${String(i + 1).padStart(2, "0")}</span><h3>${E(f.judul)}</h3><p>${E(f.isi || "")}</p></article>`).join("")}</div>`) : ""}
      ${d.visi || misi.length || nilai.length ? sesi("arah", kepala("Arah gerak", "Visi &amp; <em>Misi</em>", `Pegangan ${b.nama} dalam menjalankan program selama satu periode.`, tanda("visi")) + `
        ${d.visi || misi.length ? `<div class="vm-grid${d.visi && misi.length ? "" : " um-satu"}">${d.visi ? `<article class="vm-card visi"><h3>Visi</h3><p class="quote">${E(d.visi)}</p></article>` : ""}${misi.length ? `<article class="vm-card misi"><h3>Misi</h3><ol class="misi-list">${misi.map((m) => `<li><span>${E(m)}</span></li>`).join("")}</ol></article>` : ""}</div>` : ""}
        ${nilai.length ? `<div class="values-row">${nilai.map((v) => `<div class="value"><b>${E(v.judul)}</b><small>${E(v.isi || "")}</small></div>`).join("")}</div>` : ""}`) : ""}
      ${peng.length ? sesi("struktur", kepala("Kepengurusan", "Struktur <em>kepengurusan</em>", "Susunan pengurus dan bidang dalam sub divisi.", tandaP) + struktur(peng)) +
        sesi("pengurus", kepala("Pengurus", `Wajah di balik <em>${E(b.nama)}</em>`, "Pengurus yang memimpin dan mengoordinasikan kegiatan sub divisi.", tandaP) + `<div class="people-grid">${peng.map((p) => { const ig = String(p.instagram || "").replace(/^@/, ""); return `<article class="person"><div class="pic">${fotoAtau(p.foto, "Foto " + p.nama)}</div><div class="info"><b>${E(p.nama)}</b><small>${E(p.jabatan || "")}</small>${p.prodi ? `<small class="um-prodi">${E(p.prodi)}</small>` : ""}${p.bio ? `<p class="um-bio">${E(p.bio)}</p>` : ""}${ig ? `<a class="um-ig" href="https://instagram.com/${E(encodeURIComponent(ig))}" target="_blank" rel="noopener">@${E(ig)}</a>` : ""}</div></article>`; }).join("")}</div>`) : ""}
      ${sesi("ajak", `<div class="cta-band"><div><span class="eyebrow">Bergerak bersama</span><h2 style="margin:14px 0 12px">${E(d.tagline || "Tumbuh bersama " + b.nama)}</h2><p>Lihat kegiatan kami${adaKontak ? " atau hubungi pengurus sub divisi" : ""}.</p></div><div class="hero-cta" style="margin:0"><a class="btn btn-primary btn-lg" href="${E(sembunyi("kalender") ? "#/" : hrefKalender())}">Lihat Kegiatan</a>${adaKontak ? '<a class="btn btn-ghost btn-lg" href="#/kontak">Hubungi Kami</a>' : ""}</div></div>`)}`;
  }

  /* ---------- Kalender, Kontak ---------- */
  const badan = (dalam, sempit) => `<section class="bso-section"><div class="wrap"${sempit ? ' style="max-width:860px"' : ""}>${dalam}</div></section>`;
  function hKalender(el) {
    el.innerHTML = H.judulHal("Agenda", "Kalender Kegiatan", `Jadwal kegiatan ${E(ctx.bso.nama)}. Pilih tanggal untuk melihat detailnya.`) + badan('<div data-cal><div class="skeleton"></div></div>');
    isiKalender(el.querySelector("[data-cal]"));
  }
  function hKontak(el) {
    el.innerHTML = H.judulHal("Kontak", "Hubungi Kami", "Punya pertanyaan, ajakan kolaborasi, atau ingin bergabung? Sampaikan langsung.") + badan((tanda("kontak") ? `<p style="margin-bottom:18px">${CONTOH}</p>` : "") + kontakBagian(H.data()));
    pasangKontak(el);
  }

  /* ---------- Link kegiatan ---------- */
  function kartuLink(l, aksi) {
    const u = FC.safeUrl(l.url);
    return `<div class="lk"><div class="ic">${I(ikonLink[l.jenis] || "link")}</div><div><h3>${u ? `<a href="${E(u)}" target="_blank" rel="noopener">${E(l.judul)}</a>` : E(l.judul)}</h3>${l.keterangan ? `<p>${E(l.keterangan)}</p>` : ""}<div class="chips">${l.kelompok ? `<span class="chip gray">${E(l.kelompok)}</span>` : ""}${l.publik ? "" : '<span class="chip gray">Khusus anggota</span>'}</div></div>
      <div class="acts"><button class="btn btn-ghost btn-sm" type="button" data-salin="${E(l.url)}" aria-label="Salin tautan ${E(l.judul)}">${I("copy")} Salin</button>${aksi || ""}</div></div>`;
  }
  const pasangSalin = (el) => el.querySelectorAll("[data-salin]").forEach((b) => b.onclick = () => salin(b.dataset.salin));
  /* Baris saring + cari yang dipakai semua daftar. pilihan: [[nilai, label]] */
  function saringan(el, opt) {
    let pilih = opt.pilihan[0][0], q = "";
    el.innerHTML = `<div class="toolbar-row um-bar"><div class="pills">${opt.pilihan.map(([v, t]) => `<button class="pill" type="button" data-p="${E(v)}" aria-pressed="${v === pilih}">${E(t)}</button>`).join("")}</div><label class="search">${I("search")}<span class="sr-only">${E(opt.cari)}</span><input type="search" placeholder="${E(opt.cari)}" autocomplete="off"></label></div><div data-hasil></div>`;
    const hasil = el.querySelector("[data-hasil]");
    const gambar = () => {
      const rows = opt.rows.filter((r) => opt.cocok(r, pilih) && (!q || opt.teks(r).toLowerCase().includes(q)));
      hasil.innerHTML = rows.length ? opt.gambar(rows) : kosong("", opt.rows.length ? "Tidak ada yang cocok dengan pencarian ini." : opt.kosong);
      if (opt.pasang) opt.pasang(hasil);
    };
    el.querySelectorAll("[data-p]").forEach((b) => b.onclick = () => { pilih = b.dataset.p; el.querySelectorAll("[data-p]").forEach((x) => x.setAttribute("aria-pressed", x === b)); gambar(); });
    el.querySelector("input").oninput = (e) => { q = e.target.value.trim().toLowerCase(); gambar(); };
    gambar();
  }
  const kelompokLink = (rows) => [["", "Semua"]].concat([...new Set(rows.map((l) => l.kelompok).filter(Boolean))].map((k) => [k, k]));
  const TUNGGU = '<div class="skeleton" style="min-height:160px"></div>';
  async function hLink(el) {
    el.innerHTML = H.judulHal("Tautan", "Link Kegiatan", "Formulir pendaftaran, presensi, dokumentasi, dan tautan kegiatan lainnya.") + badan(`<div data-isi>${TUNGGU}</div>${ctx.anggota ? "" : `<p class="muted um-kecil" style="margin-top:18px">Sebagian tautan hanya untuk anggota. ${ctx.user ? "Minta pengurus menambahkan emailmu kalau kamu anggota." : '<button class="um-tautan" type="button" data-masuk>Masuk</button> untuk melihatnya.'}</p>`}`);
    const box = el.querySelector("[data-isi]");
    try {
      const rows = await db.daftar("link");
      saringan(box, { rows, pilihan: kelompokLink(rows), cari: "Cari link…", cocok: (l, p) => !p || l.kelompok === p, teks: (l) => `${l.judul} ${l.keterangan || ""} ${l.kelompok || ""}`, kosong: "Belum ada link kegiatan.", gambar: (r) => `<div class="row-list g2">${r.map((l) => kartuLink(l)).join("")}</div>`, pasang: pasangSalin });
    } catch (e) { box.innerHTML = kosong("", e.message); }
  }

  /* ---------- halaman khusus anggota ---------- */
  function pintuAnggota() {
    if (ctx.anggota) return "";
    return ctx.user
      ? kosong("Halaman ini khusus anggota", `Akunmu (${ctx.user.email}) belum tercatat sebagai anggota ${ctx.bso.nama}. Minta pengurus menambahkan email itu di panel, menu Anggota.`)
      : kosong("Masuk dulu, ya", `Halaman ini khusus anggota ${ctx.bso.nama}. Pakai akun FMIPA Connect yang emailnya sudah didaftarkan pengurus.`, '<button class="btn btn-primary" style="margin-top:18px" type="button" data-masuk>Masuk</button>');
  }
  const chipBerita = (b) => (b.status === "selesai" ? '<span class="chip ok">Selesai</span>' : '<span class="chip warn">Draf</span>');
  const jenisBerita = (b) => (b.jenis === "kegiatan" ? "Kegiatan" : "Rapat");
  function isiBerita(b, bisaCentang) {
    const poin = (judul, teks, tag) => { const r = baris(teks); return r.length ? `<h4>${judul}</h4><${tag}>${r.map((x) => `<li>${E(x)}</li>`).join("")}</${tag}>` : ""; };
    const hadir = b.hadir != null ? `${b.hadir}${b.undangan != null ? ` dari ${b.undangan}` : ""} orang` : "";
    const dl = [["Jenis", jenisBerita(b)], ["Waktu", tglPanjang(b.tanggal) + (jamTeks(b) ? ", " + jamTeks(b) : "")], ["Tempat", b.tempat], ["Pemimpin", b.pemimpin], ["Notulis", b.notulis], ["Kehadiran", hadir]].filter((x) => x[1]);
    return `<dl class="dl">${dl.map(([k, v]) => `<dt>${k}</dt><dd>${E(v)}</dd>`).join("")}</dl>${poin("Pembahasan", b.pembahasan, "ol")}${poin("Hasil", b.hasil, "ul")}
      ${(b.tindak_lanjut || []).length ? `<h4>Tindak lanjut</h4><div class="tindak">${b.tindak_lanjut.map((t, i) => { const c = `<span class="bx ${t.selesai ? "y" : ""}">${t.selesai ? I("check") : ""}</span>`; return `<div>${bisaCentang ? `<button type="button" class="um-centang" data-tl="${i}" role="checkbox" aria-checked="${!!t.selesai}" aria-label="${E(t.tugas)}">${c}</button>` : c}<span>${E(t.tugas)}${bisaCentang ? "" : `<span class="sr-only">${t.selesai ? " (selesai)" : " (belum selesai)"}</span>`}</span><span class="pj">${E([t.pj, t.tenggat ? FC.fmtDate(t.tenggat) : ""].filter(Boolean).join(" · "))}</span></div>`; }).join("")}</div>` : ""}`;
  }
  // Cetak lewat bingkai tersembunyi; di dialog cetak pilih "Simpan sebagai PDF"
  function cetakBerita(b) {
    const f = document.createElement("iframe");
    f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0"; f.title = "Cetak berita acara";
    f.srcdoc = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Berita Acara - ${E(b.judul)} - ${E(b.tanggal)}</title><style>
      @page{margin:22mm 20mm}body{font:12pt/1.55 Georgia,"Times New Roman",serif;color:#000}header{text-align:center;border-bottom:2px solid #000;padding-bottom:10px;margin-bottom:18px}header b{display:block;font-size:14pt}
      h1{font-size:15pt;text-align:center;margin:0 0 16px}h4{margin:16px 0 4px}dl{display:grid;grid-template-columns:120px 1fr;gap:3px 10px;margin:0}dd{margin:0}ol,ul{margin:0;padding-left:20px}.sr-only,svg{display:none}
      .tindak div{display:flex;gap:8px;align-items:center;padding:2px 0}.tindak .pj{margin-left:auto}.bx{width:12px;height:12px;border:1px solid #000;display:inline-block;flex:none}.bx.y{background:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      .ttd{display:grid;grid-template-columns:1fr 1fr;margin-top:44px;text-align:center;break-inside:avoid}.ttd span{display:block;margin-top:64px}</style></head><body>
      <header><b>${E(ctx.bso.nama)}</b>Departemen ${E(ctx.bso.departemen)} · BEM FMIPA Universitas Negeri Malang</header><h1>Berita Acara: ${E(b.judul)}</h1>${isiBerita(b)}
      <div class="ttd"><div>Pemimpin<span>${E(b.pemimpin || "........................")}</span></div><div>Notulis<span>${E(b.notulis || "........................")}</span></div></div></body></html>`;
    f.onload = () => { const w = f.contentWindow; w.onafterprint = () => setTimeout(() => f.remove(), 300); w.focus(); w.print(); setTimeout(() => f.remove(), 120000); };
    document.body.appendChild(f);
  }
  const hrefBerita = (b) => "#/berita-acara?id=" + b.id;
  const barisBerita = (b, on) => `<div class="row-top"><div><h3>${E(b.judul)}</h3><p class="sub">${E(tglPanjang(b.tanggal))} · ${jenisBerita(b)}</p></div>${on ? chipBerita(b) : ""}</div>`;
  async function hBerita(el) {
    el.innerHTML = H.judulHal("Catatan", "Berita Acara", `Catatan rapat dan kegiatan ${E(ctx.bso.nama)}.`) + badan(`<div data-isi>${pintuAnggota() || TUNGGU}</div>`);
    if (!ctx.anggota) return;
    const box = el.querySelector("[data-isi]"), id = (location.hash.match(/[?&]id=(\d+)/) || [])[1];
    try {
      const rows = (await db.daftar("berita")).filter((b) => b.status === "selesai");
      const buka = id && rows.find((b) => String(b.id) === id);
      if (buka) {
        box.innerHTML = `<p style="margin-bottom:16px"><a class="hl" href="#/berita-acara">‹ Semua berita acara</a></p><article class="form-card det"><div class="row-top"><h2>${E(buka.judul)}</h2></div>${isiBerita(buka)}<div class="acts"><button class="btn btn-primary btn-sm" type="button" data-pdf>${I("download")} Unduh PDF</button><button class="btn btn-ghost btn-sm" type="button" data-salin="${E(urlSitus(hrefBerita(buka)))}">${I("link")} Salin link</button></div></article>`;
        box.querySelector("[data-pdf]").onclick = () => cetakBerita(buka); pasangSalin(box); return;
      }
      saringan(box, { rows, pilihan: [["", "Semua"], ["rapat", "Rapat"], ["kegiatan", "Kegiatan"]], cari: "Cari berita acara…", cocok: (b, p) => !p || b.jenis === p, teks: (b) => `${b.judul} ${b.pembahasan || ""} ${b.hasil || ""}`, kosong: "Belum ada berita acara.",
        gambar: (r) => `${id ? '<p class="muted" style="margin-bottom:14px">Berita acara yang kamu cari tidak ditemukan. Ini daftar lengkapnya.</p>' : ""}<div class="row-list g2">${r.map((b) => `<a class="row clickable" href="${hrefBerita(b)}">${barisBerita(b)}</a>`).join("")}</div>` });
    } catch (e) { box.innerHTML = kosong("", e.message); }
  }
  function kartuKabar(p, aksi) {
    const u = tautan(p.link);
    const st = p.terkirim ? (p.disematkan ? '<span class="chip">Disematkan</span>' : aksi ? '<span class="chip ok">Terkirim</span>' : "") : '<span class="chip warn">Draf</span>';
    return `<article class="row pg"><div class="row-top"><div><h3>${E(p.judul)}</h3><p class="sub">${p.terkirim ? E(FC.fmtDate(p.created_at, true)) : "Belum dikirim"}</p></div>${st}</div>${p.isi ? `<p class="prose um-isi">${E(p.isi)}</p>` : ""}${u || aksi ? `<div class="acts">${u ? `<a class="btn btn-ghost btn-sm" href="${E(u)}"${luar(u)}>Buka tautan ${I("arrow")}</a>` : ""}${aksi || ""}</div>` : ""}</article>`;
  }
  async function hKabar(el) {
    el.innerHTML = H.judulHal("Untuk anggota", "Pengumuman", `Kabar dari pengurus untuk seluruh anggota ${E(ctx.bso.nama)}.`) + badan(`<div data-isi>${pintuAnggota() || TUNGGU}</div>`, true);
    if (!ctx.anggota) return;
    const box = el.querySelector("[data-isi]");
    try {
      const rows = (await db.daftar("kabar")).filter((p) => p.terkirim);
      saringan(box, { rows, pilihan: [["", "Semua"], ["1", "Disematkan"]], cari: "Cari pengumuman…", cocok: (p, v) => !v || p.disematkan, teks: (p) => `${p.judul} ${p.isi || ""}`, kosong: "Belum ada pengumuman.", gambar: (r) => `<div class="row-list">${r.map((p) => kartuKabar(p)).join("")}</div>` });
    } catch (e) { box.innerHTML = kosong("", e.message); }
  }

  /* =================================================================
     MENU & KERANGKA HALAMAN
     ================================================================= */
  function halaman(list) {
    const ada = (id) => list.some((h) => h.id === id), ambil = (id) => list.filter((h) => h.id === id), khas = list.filter((h) => h.khas);
    const bikin = (id, judul, render, grup) => (ada(id) || sembunyi(id) ? [] : [{ id, judul, render, grup }]);
    const kal = SET.kalenderHref && tautan(SET.kalenderHref);
    const kalHal = sembunyi("kalender") || ada("kalender") ? [] : kal
      // Diarahkan ke halaman lain: tampil di menu hanya kalau halaman tujuannya belum ada di menu
      ? [{ id: "kalender", judul: "Kalender", href: kal, menu: khas.some((h) => "#/" + h.id === kal && h.menu !== false) ? false : undefined, render: () => location.replace(kal) }]
      : [{ id: "kalender", judul: "Kalender", render: hKalender }];
    const inti = (id, render) => ambil(id).map((h) => (h.khas ? h : Object.assign({}, h, { render })));
    return [].concat(inti("", hBeranda), sembunyi("tentang") ? [] : inti("tentang", hTentang), sembunyi("program") ? [] : ambil("program"), kalHal, ambil("galeri"),
      khas.filter((h) => !["", "tentang", "program", "galeri", "pengumuman", "daftar"].includes(h.id)),
      bikin("link", "Link Kegiatan", hLink, "layanan"), bikin("berita-acara", "Berita Acara", hBerita, "layanan"), bikin("kabar", ada("pengumuman") ? "Pengumuman Anggota" : "Pengumuman", hKabar, "layanan"),
      ambil("pengumuman"), ambil("daftar"), kontakBagian(H.data()) ? bikin("kontak", "Kontak", hKontak) : []);
  }
  const hrefHal = (h) => h.href || "#/" + h.id;
  function nav(list, aktif) {
    const el = document.getElementById("bsoNav"); if (!el) return;
    const a = (h) => `<a href="${E(hrefHal(h))}"${h.id === aktif ? ' aria-current="page"' : ""}>${E(h.judul)}</a>`;
    const dd = (judul, isi) => `<div class="dd${isi.some((h) => h.id === aktif) ? " active" : ""}"><button type="button" aria-expanded="false" aria-haspopup="true">${E(judul)} ${I("chev")}</button><div class="dd-menu">${isi.map(a).join("")}</div></div>`;
    const khas = list.filter((h) => h.khas), layanan = list.filter((h) => h.grup === "layanan");
    const sudah = {};
    el.innerHTML = list.map((h) => {
      const g = h.khas && khas.length > 2 ? "khas" : h.grup === "layanan" && layanan.length > 1 ? "layanan" : "";
      if (!g) return a(h);
      if (sudah[g]) return "";
      sudah[g] = 1;
      return g === "khas" ? dd(SET.menuKhusus || "Khas " + ctx.bso.nama, khas) : dd("Layanan", layanan);
    }).join("");
    el.querySelectorAll(".dd > button").forEach((b) => b.onclick = () => { const p = b.parentNode, buka = !p.classList.contains("open"); tutupDd(); p.classList.toggle("open", buka); b.setAttribute("aria-expanded", buka); });
    const img = document.querySelector(".bso-header .brand img"); if (img) img.src = logo(H.data());
    ukurNav();
  }
  const tutupDd = () => document.querySelectorAll(".bso-nav .dd.open").forEach((d) => { d.classList.remove("open"); d.querySelector("button").setAttribute("aria-expanded", "false"); });
  document.addEventListener("click", (e) => { if (!e.target.closest(".bso-nav .dd > button")) tutupDd(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") tutupDd(); });
  // Menu yang tidak muat di layar laptop kecil diganti tombol menu, bukan terpotong
  function ukurNav() {
    const el = document.getElementById("bsoNav"); if (!el) return;
    document.body.classList.remove("bso-nav-sempit");
    if (innerWidth < 900) return;
    const akhirNya = el.lastElementChild;
    document.body.classList.toggle("bso-nav-sempit", !!akhirNya && akhirNya.getBoundingClientRect().right > el.getBoundingClientRect().right + 2);
  }
  let tUkur; addEventListener("resize", () => { clearTimeout(tUkur); tUkur = setTimeout(ukurNav, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ctx && ctx.D && ukurNav());

  function footer() {
    const w = document.querySelector(".site-footer .wrap"); if (!w) return;
    let g = w.querySelector(".footer-grid");
    if (!g) { g = document.createElement("div"); g.className = "footer-grid um-foot"; w.prepend(g); const fb = w.querySelector(".footer-bottom"); if (fb) fb.removeAttribute("style"); }
    const list = H.halaman().filter((h) => h.menu !== false), d = H.data(), k = d.kontak || {}, wa = H.waLink(k.whatsapp), ig = String(k.instagram || "").replace(/^@/, "");
    const kol = (j, r) => (r.length ? `<div><h4>${E(j)}</h4><ul>${r.map(([t, h]) => `<li>${h ? `<a href="${E(h)}"${luar(h)}>${E(t)}</a>` : E(t)}</li>`).join("")}</ul></div>` : "");
    g.innerHTML = `<div><a class="brand" href="#/"><img src="${E(logo(d))}" alt="" width="34" height="34"><span><b>${E(ctx.bso.nama)}</b><small>Sub divisi BEM FMIPA UM</small></span></a><p class="muted um-kecil" style="margin-top:14px;max-width:300px">${E(d.tagline || "Bagian dari BEM FMIPA UM.")}</p></div>` +
      kol("Jelajahi", list.filter((h) => h.grup !== "layanan").map((h) => [h.judul, hrefHal(h)])) + kol("Layanan", list.filter((h) => h.grup === "layanan").map((h) => [h.judul, hrefHal(h)])) +
      kol("Sub divisi lain", REG.daftar.filter((x) => x.slug !== SLUG).map((x) => [x.nama, ROOT + x.slug + "/"])) +
      kol("Kontak", [k.alamat && [k.alamat], wa && [k.whatsapp, wa], k.email && [k.email, "mailto:" + k.email], ig && ["@" + ig, "https://instagram.com/" + encodeURIComponent(ig)]].filter(Boolean));
  }

  /* =================================================================
     SAMBUNGAN KE bso-page.js
     ================================================================= */
  function mulai(c, alat) {
    ctx = c; H = alat; db = window.FC_UMUM_DATA(ctx);
    // Dipakai app.js tiap sub divisi: ctx.umum.kegiatan(), ctx.umum.kalender(el, {rows}), ctx.umum.daftar("link"), …
    ctx.umum = Object.assign({}, db, { kegiatan, terdekat, kalender, kartuAcara, chipJenis, jenis: JENIS, salin, profil: () => H.data() });
  }
  async function muat() {
    const [p, u, a] = await Promise.all([db.profil().catch((e) => { console.warn(e.message); return null; }), db.publik().catch(() => null), db.sayaAnggota().catch(() => false)]);
    if (p) simpanan = p;
    if (u) publik = Object.assign({ jumlah: 0, bidang: {}, pengurus: [] }, u);
    ctx.anggota = !!(a || ctx.admin);
    if (p && !PRATINJAU) {
      terapkanTema(p.tema);
      try { if (temaSah(p.tema)) localStorage.setItem(KEY_TEMA, JSON.stringify(warnaSaja(p.tema))); else localStorage.removeItem(KEY_TEMA); } catch (e) { /* abaikan */ }
    }
  }

  window.FC_UMUM = {
    mulai, muat, data, halaman, nav, footer, terapkanTema,
    // Dipakai bso-umum-panel.js
    alat: { SET, PRESET, KUNCI, HEX, temaSah, temaAwal, warnaSaja, periksaTema, temaKini: () => temaKini, JENIS, jenisDari, kegiatan, terdekat, kalender, kartuAcara, isiAcara, kartuLink, pasangSalin, kelompokLink, saringan, kartuKabar, isiBerita, barisBerita, chipBerita, cetakBerita, hrefBerita, struktur, kosong, isi, logo, hariIni, tglPanjang, urlSitus, salin, TUNGGU,
      konteks: () => ({ ctx, H, db, profil: profil(), publik, sembunyi }), simpananTema: () => simpanan.tema }
  };
})();
