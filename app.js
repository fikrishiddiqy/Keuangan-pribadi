const totalPemasukanEl = document.getElementById("total-pemasukan");
const totalPengeluaranEl = document.getElementById("total-pengeluaran");
const saldoEl = document.getElementById("saldo");
const tombolExport = document.getElementById("btn-export");
const tombolImport = document.getElementById("btn-import");
const fileImport = document.getElementById("file-import");
const KUNCI_STORAGE = "keuangan-transaksi";

const KATEGORI = {
  pemasukan: ["Gaji", "Bonus", "Lainnya"],
  pengeluaran: ["Makan", "Transport", "Belanja", "Tagihan", "Hiburan", "Lainnya"],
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

// ---------- Data ----------
function muatData() {
  const data = localStorage.getItem(KUNCI_STORAGE);
  return data ? JSON.parse(data) : [];
}

function simpanData() {
  localStorage.setItem(KUNCI_STORAGE, JSON.stringify(transaksi));
}

let transaksi = muatData();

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

// ---------- Tambah transaksi ----------
function tambahTransaksi() {
  const deskripsi = inputDeskripsi.value.trim();
  const jumlah = Number(inputJumlah.value);
  const tipe = selectTipe.value;
  const tanggal = inputTanggal.value;
  const kategori = selectKategori.value;

  if (!deskripsi || jumlah <= 0 || !tanggal) {
    alert("Isi deskripsi, jumlah (lebih dari 0), dan tanggal dulu ya.");
    return;
  }

  transaksi.push({
    id: Date.now(),
    tipe: tipe,
    kategori: kategori,
    deskripsi: deskripsi,
    jumlah: jumlah,
    tanggal: tanggal,
  });

  simpanData();
  render();

  inputDeskripsi.value = "";
  inputJumlah.value = "";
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
  saldoEl.className = "font-semibold " + (saldo < 0 ? "text-rose-600" : "text-slate-800");
}

function hapusTransaksi(id) {
  if (!confirm("Hapus transaksi ini?")) return;

  transaksi = transaksi.filter((t) => t.id !== id);

  simpanData();
  render();
}

// ---------- Tampilkan daftar ----------
function render() {
  const data = ambilTerfilter();

  daftarEl.innerHTML = "";
  renderRingkasan(data);

  if (transaksi.length === 0) {
    const kosong = document.createElement("li");
    kosong.className = "py-3 text-sm text-slate-500";
    kosong.textContent = "Belum ada transaksi.";
    daftarEl.appendChild(kosong);
    return;
  }

  // urutkan: tanggal terbaru di atas
  const urut = [...data].sort(
    (a, b) => b.tanggal.localeCompare(a.tanggal) || b.id - a.id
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
      "font-semibold " + (adalahPemasukan ? "text-emerald-600" : "text-rose-600");
    nominal.textContent = (adalahPemasukan ? "+" : "-") + formatRupiah(t.jumlah);

    const kanan = document.createElement("div");
    kanan.className = "flex items-center gap-3";

    const tombolHapus = document.createElement("button");
    tombolHapus.textContent = "🗑️";
    tombolHapus.className = "text-slate-400 hover:text-rose-600";
    tombolHapus.setAttribute("aria-label", "Hapus transaksi");
    tombolHapus.addEventListener("click", () => hapusTransaksi(t.id));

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
  a.download = "keuangan-backup-" + new Date().toLocaleDateString("en-CA") + ".json";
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

// ---------- Jalankan ----------
inputTanggal.value = new Date().toLocaleDateString("en-CA"); // tanggal hari ini (YYYY-MM-DD)
tombolTambah.addEventListener("click", tambahTransaksi);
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

render();