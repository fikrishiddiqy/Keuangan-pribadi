const totalPemasukanEl = document.getElementById("total-pemasukan");
const totalPengeluaranEl = document.getElementById("total-pengeluaran");
const saldoEl = document.getElementById("saldo");
const tombolExport = document.getElementById("btn-export");
const tombolImport = document.getElementById("btn-import");
const fileImport = document.getElementById("file-import");
const KUNCI_STORAGE = "keuangan-transaksi";

const KATEGORI = {
  pemasukan: ["Gaji", "Bonus", "Lainnya"],
  pengeluaran: [
    "Makan",
    "Transport",
    "Belanja",
    "Tagihan",
    "Hiburan",
    "Lainnya",
  ],
};

// Ambil elemen-elemen yang dibutuhkan
const inputDeskripsi = document.getElementById("deskripsi");
const inputJumlah = document.getElementById("jumlah");
const selectTipe = document.getElementById("tipe");
const inputTanggal = document.getElementById("tanggal");
const tombolTambah = document.getElementById("btn-tambah");
const daftarEl = document.getElementById("daftar-transaksi");
const selectKategori = document.getElementById("kategori");
const filterBulanEl = document.getElementById("filter-bulan");
const tombolSemua = document.getElementById("btn-semua");
const grafikEl = document.getElementById("grafik");
const judulForm = document.getElementById("judul-form");
const tombolBatal = document.getElementById("btn-batal");
const tombolTema = document.getElementById("btn-tema");

// ---------- Data ----------
function muatData() {
  const data = localStorage.getItem(KUNCI_STORAGE);
  return data ? JSON.parse(data) : [];
}

function simpanData() {
  localStorage.setItem(KUNCI_STORAGE, JSON.stringify(transaksi));
}

let transaksi = muatData();
let idEdit = null; // null = mode tambah, angka = sedang edit transaksi itu
// ---------- Helper ----------
function formatRupiah(angka) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(angka);
}

function isiKategori() {
  selectKategori.innerHTML = "";

  KATEGORI[selectTipe.value].forEach((nama) => {
    const opt = document.createElement("option");
    opt.value = nama;
    opt.textContent = nama;
    selectKategori.appendChild(opt);
  });
}

function simpanTransaksi() {
  const deskripsi = inputDeskripsi.value.trim();
  const jumlah = Number(inputJumlah.value);
  const tipe = selectTipe.value;
  const kategori = selectKategori.value;
  const tanggal = inputTanggal.value;

  if (!deskripsi || jumlah <= 0 || !tanggal) {
    alert("Isi deskripsi, jumlah (lebih dari 0), dan tanggal dulu ya.");
    return;
  }

  if (idEdit === null) {
    // MODE TAMBAH
    transaksi.push({
      id: Date.now(),
      tipe: tipe,
      kategori: kategori,
      deskripsi: deskripsi,
      jumlah: jumlah,
      tanggal: tanggal,
    });
  } else {
    // MODE EDIT: cari transaksinya, lalu perbarui isinya
    const t = transaksi.find((item) => item.id === idEdit);
    if (t) {
      t.tipe = tipe;
      t.kategori = kategori;
      t.deskripsi = deskripsi;
      t.jumlah = jumlah;
      t.tanggal = tanggal;
    }
  }

  simpanData();

  // kalau filter bulan aktif, pindah ke bulan transaksi ini
  if (filterBulanEl.value) {
    filterBulanEl.value = tanggal.slice(0, 7);
  }

  if (idEdit === null) {
    inputDeskripsi.value = "";
    inputJumlah.value = "";
  } else {
    keluarModeEdit();
  }

  render();
}

function mulaiEdit(id) {
  const t = transaksi.find((item) => item.id === id);
  if (!t) return;

  idEdit = id;
  inputDeskripsi.value = t.deskripsi;
  inputJumlah.value = t.jumlah;
  selectTipe.value = t.tipe;
  isiKategori(); // isi ulang pilihan kategori sesuai tipe, HARUS sebelum baris di bawahnya
  selectKategori.value = t.kategori || "Lainnya";
  inputTanggal.value = t.tanggal;

  judulForm.textContent = "Edit Transaksi";
  tombolTambah.textContent = "Simpan Perubahan";
  tombolBatal.classList.remove("hidden");
  judulForm.scrollIntoView({ behavior: "smooth", block: "center" });
}

function keluarModeEdit() {
  idEdit = null;
  inputDeskripsi.value = "";
  inputJumlah.value = "";
  inputTanggal.value = new Date().toLocaleDateString("en-CA");

  judulForm.textContent = "Tambah Transaksi";
  tombolTambah.textContent = "Tambah";
  tombolBatal.classList.add("hidden");
}

function ambilTerfilter() {
  const bulan = filterBulanEl.value; // contoh: "2026-12", atau "" kalau kosong
  if (!bulan) return transaksi;
  return transaksi.filter((t) => t.tanggal.startsWith(bulan));
}

function renderRingkasan(data) {
  const totalPemasukan = data
    .filter((t) => t.tipe === "pemasukan")
    .reduce((total, t) => total + t.jumlah, 0);

  const totalPengeluaran = data
    .filter((t) => t.tipe === "pengeluaran")
    .reduce((total, t) => total + t.jumlah, 0);

  const saldo = totalPemasukan - totalPengeluaran;

  totalPemasukanEl.textContent = formatRupiah(totalPemasukan);
  totalPengeluaranEl.textContent = formatRupiah(totalPengeluaran);
  saldoEl.textContent = formatRupiah(saldo);

  // saldo merah kalau minus
  saldoEl.className =
    "font-semibold " +
    (saldo < 0
      ? "text-rose-600 dark:text-rose-400 dark:text-rose-400"
      : "text-slate-800 dark:text-slate-100");
}

function renderGrafik(data) {
  grafikEl.innerHTML = "";

  // 1) jumlahkan pengeluaran per kategori
  const perKategori = {};
  data
    .filter((t) => t.tipe === "pengeluaran")
    .forEach((t) => {
      const nama = t.kategori || "Lainnya";
      perKategori[nama] = (perKategori[nama] || 0) + t.jumlah;
    });

  // 2) ubah jadi array [nama, nilai], urutkan dari yang terbesar
  const baris = Object.entries(perKategori).sort((a, b) => b[1] - a[1]);

  if (baris.length === 0) {
    const kosong = document.createElement("p");
    kosong.className = "text-sm text-slate-500";
    kosong.textContent = "Belum ada pengeluaran.";
    grafikEl.appendChild(kosong);
    return;
  }

  const total = baris.reduce((jumlah, item) => jumlah + item[1], 0);

  // 3) gambar satu batang per kategori
  baris.forEach(([nama, nilai]) => {
    const persen = Math.round((nilai / total) * 100);

    const item = document.createElement("div");

    const atas = document.createElement("div");
    atas.className = "flex justify-between text-sm mb-1";
    const label = document.createElement("span");
    label.textContent = nama;
    const angka = document.createElement("span");
    angka.className = "text-slate-500";
    angka.textContent = formatRupiah(nilai) + " (" + persen + "%)";
    atas.append(label, angka);

    const trek = document.createElement("div");
    trek.className = "w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2";
    const isi = document.createElement("div");
    isi.className = "bg-rose-500 h-2 rounded-full";
    isi.style.width = persen + "%";
    trek.appendChild(isi);

    item.append(atas, trek);
    grafikEl.appendChild(item);
  });
}

function hapusTransaksi(id) {
  if (!confirm("Hapus transaksi ini?")) return;

  transaksi = transaksi.filter((t) => t.id !== id);
  if (id === idEdit) {
    // <-- baru: kalau yang dihapus sedang diedit
    keluarModeEdit();
  }

  simpanData();
  render();
}

// ---------- Tampilkan daftar ----------
function render() {
  const data = ambilTerfilter();

  daftarEl.innerHTML = "";
  renderRingkasan(data);
  renderGrafik(data);

  if (transaksi.length === 0) {
    const kosong = document.createElement("li");
    kosong.className = "py-3 text-sm text-slate-500";
    kosong.textContent = "Belum ada transaksi.";
    daftarEl.appendChild(kosong);
    return;
  }

  // urutkan: tanggal terbaru di atas
  const urut = [...data].sort(
    (a, b) => b.tanggal.localeCompare(a.tanggal) || b.id - a.id,
  );

  urut.forEach((t) => {
    const li = document.createElement("li");
    li.className = "flex justify-between items-center py-2";

    const kiri = document.createElement("div");
    const nama = document.createElement("p");
    nama.className = "font-medium";
    nama.textContent = t.deskripsi;
    const tgl = document.createElement("p");
    tgl.className = "text-xs text-slate-500";
    tgl.textContent = t.tanggal + " • " + (t.kategori || "Lainnya");
    kiri.append(nama, tgl);

    const adalahPemasukan = t.tipe === "pemasukan";
    const nominal = document.createElement("p");
    nominal.className =
      "font-semibold " +
      (adalahPemasukan
        ? "text-emerald-600 dark:text-emerald-400"
        : "text-rose-600 dark:text-rose-400");
    nominal.textContent =
      (adalahPemasukan ? "+" : "-") + formatRupiah(t.jumlah);

    const kanan = document.createElement("div");
    kanan.className = "flex items-center gap-3";

    const tombolHapus = document.createElement("button");
    tombolHapus.textContent = "🗑️";
    tombolHapus.className =
      "text-slate-400 hover:text-rose-600 dark:text-rose-400";
    tombolHapus.setAttribute("aria-label", "Hapus transaksi");
    tombolHapus.addEventListener("click", () => hapusTransaksi(t.id));

    const tombolEdit = document.createElement("button");
    tombolEdit.textContent = "✏️";
    tombolEdit.className = "text-slate-400 hover:text-indigo-600";
    tombolEdit.setAttribute("aria-label", "Edit transaksi");
    tombolEdit.addEventListener("click", () => mulaiEdit(t.id));

    kanan.append(nominal, tombolEdit, tombolHapus);
    kanan.append(nominal, tombolHapus);
    li.append(kiri, kanan);
    daftarEl.appendChild(li);
  });
}
// ---------- Export / Import ----------
function exportData() {
  const isi = JSON.stringify(transaksi, null, 2);
  const blob = new Blob([isi], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download =
    "keuangan-backup-" + new Date().toLocaleDateString("en-CA") + ".json";
  a.click();

  URL.revokeObjectURL(url);
}

function dataValid(t) {
  return (
    t &&
    typeof t.id === "number" &&
    (t.tipe === "pemasukan" || t.tipe === "pengeluaran") &&
    typeof t.deskripsi === "string" &&
    typeof t.jumlah === "number" &&
    t.jumlah > 0 &&
    (t.kategori === undefined || typeof t.kategori === "string") &&
    typeof t.tanggal === "string"
  );
}

async function importData(event) {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const teks = await file.text();
    const data = JSON.parse(teks);

    if (!Array.isArray(data) || !data.every(dataValid)) {
      throw new Error("Format tidak sesuai");
    }

    // gabungkan, lewati transaksi yang id-nya sudah ada
    const idAda = new Set(transaksi.map((t) => t.id));
    const baru = data.filter((t) => !idAda.has(t.id));

    transaksi = transaksi.concat(baru);
    simpanData();
    render();
    alert(baru.length + " transaksi berhasil diimpor.");
  } catch (err) {
    alert("Gagal impor: file tidak valid.");
  }

  event.target.value = ""; // supaya file yang sama bisa dipilih lagi
}

// ---------- Tema ----------
function terapkanTema(gelap) {
  document.documentElement.classList.toggle("dark", gelap);
  tombolTema.textContent = gelap ? "☀️" : "🌙";
  localStorage.setItem("keuangan-tema", gelap ? "gelap" : "terang");
}

// ---------- Jalankan ----------
inputTanggal.value = new Date().toLocaleDateString("en-CA"); // tanggal hari ini (YYYY-MM-DD)
tombolTambah.addEventListener("click", simpanTransaksi);
tombolBatal.addEventListener("click", keluarModeEdit);
tombolExport.addEventListener("click", exportData);
tombolImport.addEventListener("click", () => fileImport.click());
fileImport.addEventListener("change", importData);
selectTipe.addEventListener("change", isiKategori);
isiKategori();

filterBulanEl.value = new Date().toLocaleDateString("en-CA").slice(0, 7); // "2026-12"
filterBulanEl.addEventListener("change", render);
tombolSemua.addEventListener("click", () => {
  filterBulanEl.value = "";
  render();
});
tombolTema.textContent = document.documentElement.classList.contains("dark")
  ? "☀️"
  : "🌙";
tombolTema.addEventListener("click", () => {
  terapkanTema(!document.documentElement.classList.contains("dark"));
});
render();
