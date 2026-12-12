/* ==========================================================
   SportPro - Aplikasi Inventory & Sales Toko Perlengkapan Olahraga
   File JavaScript tunggal untuk 3 halaman (dibedakan lewat data-page di <body>)
   ========================================================== */

/* ---------- 1. DATA & LOCALSTORAGE ---------- */
const KEY_PRODUK = 'sportpro_produk';
const KEY_TRX = 'sportpro_transaksi';
const STOK_MINIMUM = 5; // batas stok dianggap "menipis"

// Fungsi baca data dari LocalStorage (hasilnya array of object)
function muat(key, bawaan) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return data || bawaan;
  } catch (e) {
    return bawaan;
  }
}
function simpan(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

// Data awal: array berisi OBJECT produk
const produkAwal = [
  { id: 1, nama: 'Bola Futsal Size 4', kategori: 'Sepak Bola & Futsal', harga: 185000, stok: 15 },
  { id: 2, nama: 'Raket Badminton Carbon', kategori: 'Bulu Tangkis', harga: 320000, stok: 8 },
  { id: 3, nama: 'Shuttlecock (1 slop)', kategori: 'Bulu Tangkis', harga: 95000, stok: 4 },
  { id: 4, nama: 'Bola Basket No. 7', kategori: 'Basket', harga: 210000, stok: 6 },
  { id: 5, nama: 'Dumbbell 5 kg', kategori: 'Gym & Fitness', harga: 120000, stok: 0 },
  { id: 6, nama: 'Jersey Lari Dry-Fit', kategori: 'Lari & Apparel', harga: 135000, stok: 20 }
];

let produk = muat(KEY_PRODUK, null);
if (!produk) { produk = produkAwal; simpan(KEY_PRODUK, produk); }
let transaksi = muat(KEY_TRX, []);

/* ---------- 2. FUNGSI BANTU ---------- */
const qs = (selector) => document.querySelector(selector);

function rupiah(angka) {
  return 'Rp ' + Number(angka).toLocaleString('id-ID');
}

// Mencegah karakter HTML dari input pengguna dieksekusi (keamanan XSS)
function esc(teks) {
  const div = document.createElement('div');
  div.textContent = teks;
  return div.innerHTML;
}

// SELECTION: switch untuk menentukan status stok
function statusStok(stok) {
  switch (true) {
    case stok === 0: return 'habis';
    case stok <= STOK_MINIMUM: return 'menipis';
    default: return 'aman';
  }
}
function badgeStok(stok) {
  const s = statusStok(stok);
  return `<span class="badge ${s}">${s.charAt(0).toUpperCase() + s.slice(1)}</span>`;
}

// jQuery (fitur 1): notifikasi dengan efek fadeIn / delay / fadeOut
function notif(pesan, tipe) {
  $('#toast').stop(true, true).text(pesan)
    .toggleClass('error', tipe === 'error')
    .fadeIn(250).delay(2200).fadeOut(400);
}

function tampilError(idList, daftar) {
  const ul = qs(idList);
  ul.innerHTML = '';
  daftar.forEach((pesan) => { ul.innerHTML += `<li>${esc(pesan)}</li>`; });
}

/* ---------- 3. HALAMAN DASHBOARD ---------- */
function initDashboard() {
  let totalStok = 0, menipis = 0, pendapatan = 0;
  const daftarIsiUlang = [];

  // LOOPING: hitung ringkasan dari seluruh produk
  for (let i = 0; i < produk.length; i++) {
    totalStok += produk[i].stok;
    if (statusStok(produk[i].stok) !== 'aman') {
      menipis++;
      daftarIsiUlang.push(produk[i]);
    }
  }
  transaksi.forEach((t) => { pendapatan += t.total; });

  qs('#stJenis').textContent = produk.length;
  qs('#stStok').textContent = totalStok;
  qs('#stMenipis').textContent = menipis;
  qs('#stPendapatan').textContent = rupiah(pendapatan);

  const ul = qs('#listMenipis');
  if (daftarIsiUlang.length === 0) {
    ul.innerHTML = '<li>Semua stok aman.</li>';
  } else {
    daftarIsiUlang.forEach((p) => {
      ul.innerHTML += `<li>${esc(p.nama)}: sisa ${p.stok} ${badgeStok(p.stok)}</li>`;
    });
  }
}

/* ---------- 4. HALAMAN PRODUK (CRUD) ---------- */
// VALIDASI FORM: mengembalikan array pesan kesalahan
function validasiProduk(d) {
  const err = [];
  if (d.nama.trim().length < 3) err.push('Nama produk minimal 3 karakter.');
  if (d.kategori === '') err.push('Kategori harus dipilih.');
  if (isNaN(d.harga) || d.harga <= 0) err.push('Harga harus lebih dari 0.');
  if (isNaN(d.stok) || d.stok < 0 || !Number.isInteger(d.stok)) err.push('Stok harus bilangan bulat, tidak boleh negatif.');
  return err;
}

function renderProduk() {
  const tbody = qs('#tbodyProduk');
  tbody.innerHTML = '';
  if (produk.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6">Belum ada produk. Tambahkan lewat form di atas.</td></tr>';
    return;
  }
  produk.forEach((p) => {
    tbody.innerHTML += `<tr>
      <td>${esc(p.nama)}</td><td>${esc(p.kategori)}</td><td>${rupiah(p.harga)}</td>
      <td>${p.stok}</td><td>${badgeStok(p.stok)}</td>
      <td class="row-actions">
        <button class="small ghost" data-aksi="edit" data-id="${p.id}">Edit</button>
        <button class="small danger" data-aksi="hapus" data-id="${p.id}">Hapus</button>
      </td></tr>`;
  });
}

function resetFormProduk() {
  qs('#formProduk').reset();
  qs('#pId').value = '';
  qs('#judulForm').textContent = 'Tambah produk';
  qs('#btnBatal').hidden = true;
  tampilError('#pError', []);
}

function initProduk() {
  renderProduk();

  // EventListener: submit form (Create & Update)
  qs('#formProduk').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = {
      nama: qs('#pNama').value,
      kategori: qs('#pKategori').value,
      harga: parseInt(qs('#pHarga').value, 10),
      stok: parseInt(qs('#pStok').value, 10)
    };
    const err = validasiProduk(data);
    tampilError('#pError', err);
    if (err.length > 0) return; // berhenti kalau ada error

    const idEdit = qs('#pId').value;
    if (idEdit) {
      const p = produk.find((x) => x.id === Number(idEdit));
      Object.assign(p, data, { nama: data.nama.trim() });
      notif('Produk berhasil diperbarui.');
    } else {
      const idBaru = produk.length ? Math.max(...produk.map((x) => x.id)) + 1 : 1;
      produk.push({ id: idBaru, ...data, nama: data.nama.trim() });
      notif('Produk berhasil ditambahkan.');
    }
    simpan(KEY_PRODUK, produk);
    resetFormProduk();
    renderProduk();
  });

  qs('#btnBatal').addEventListener('click', resetFormProduk);

  // Event delegation: satu listener untuk semua tombol Edit/Hapus di tabel
  qs('#tbodyProduk').addEventListener('click', (e) => {
    const tombol = e.target.closest('button');
    if (!tombol) return;
    const id = Number(tombol.dataset.id);
    const p = produk.find((x) => x.id === id);

    if (tombol.dataset.aksi === 'edit') {
      qs('#pId').value = p.id;
      qs('#pNama').value = p.nama;
      qs('#pKategori').value = p.kategori;
      qs('#pHarga').value = p.harga;
      qs('#pStok').value = p.stok;
      qs('#judulForm').textContent = 'Edit produk';
      qs('#btnBatal').hidden = false;
      qs('#pNama').focus();
    } else if (tombol.dataset.aksi === 'hapus') {
      if (confirm(`Hapus produk "${p.nama}"?`)) {
        produk = produk.filter((x) => x.id !== id);
        simpan(KEY_PRODUK, produk);
        renderProduk();
        notif('Produk dihapus.');
      }
    }
  });

  // jQuery (fitur 2): pencarian/filter tabel secara langsung saat mengetik
  $('#cari').on('input', function () {
    const kata = $(this).val().toLowerCase();
    $('#tbodyProduk tr').filter(function () {
      $(this).toggle($(this).text().toLowerCase().indexOf(kata) > -1);
    });
  });
}

/* ---------- 5. HALAMAN TRANSAKSI & LAPORAN ---------- */
let keranjang = []; // array of object {id, nama, harga, qty}

function isiPilihanProduk() {
  const sel = qs('#tProduk');
  sel.innerHTML = '<option value="">-- pilih produk --</option>';
  produk.forEach((p) => {
    if (p.stok > 0) {
      sel.innerHTML += `<option value="${p.id}">${esc(p.nama)} (stok ${p.stok}) - ${rupiah(p.harga)}</option>`;
    }
  });
}

function renderKeranjang() {
  const tbody = qs('#tbodyKeranjang');
  tbody.innerHTML = '';
  let total = 0;
  keranjang.forEach((item, i) => {
    const sub = item.harga * item.qty;
    total += sub;
    tbody.innerHTML += `<tr><td>${esc(item.nama)}</td><td>${item.qty}</td><td>${rupiah(sub)}</td>
      <td><button class="small danger" data-index="${i}">Hapus</button></td></tr>`;
  });
  if (keranjang.length === 0) tbody.innerHTML = '<tr><td colspan="4">Keranjang kosong.</td></tr>';
  qs('#totalKeranjang').textContent = rupiah(total);
  return total;
}

// Menghitung laporan dari transaksi yang sudah difilter tanggal
function dapatkanTransaksiTerfilter() {
  const dari = qs('#fDari').value;
  const sampai = qs('#fSampai').value;
  return transaksi.filter((t) => {
    if (dari && t.tanggal < dari) return false;
    if (sampai && t.tanggal > sampai) return false;
    return true;
  });
}

function renderLaporan() {
  const data = dapatkanTransaksiTerfilter();
  let pendapatan = 0;
  const terjual = {}; // OBJECT: { namaProduk: jumlahTerjual }
  const tbody = qs('#tbodyRiwayat');
  tbody.innerHTML = '';

  data.forEach((t, i) => {
    pendapatan += t.total;
    t.items.forEach((it) => { terjual[it.nama] = (terjual[it.nama] || 0) + it.qty; });
    const ringkas = t.items.map((it) => `${esc(it.nama)} x${it.qty}`).join(', ');
    tbody.innerHTML += `<tr><td>${i + 1}</td><td>${t.tanggal}</td><td>${esc(t.pembeli)}</td>
      <td>${ringkas}</td><td>${rupiah(t.total)}</td></tr>`;
  });
  if (data.length === 0) tbody.innerHTML = '<tr><td colspan="5">Belum ada transaksi pada periode ini.</td></tr>';

  qs('#lTrx').textContent = data.length;
  qs('#lPendapatan').textContent = rupiah(pendapatan);

  // Urutkan produk terlaris (looping for...in pada object)
  const urut = [];
  for (const nama in terjual) urut.push({ nama, qty: terjual[nama] });
  urut.sort((a, b) => b.qty - a.qty);
  const ol = qs('#lTerlaris');
  ol.innerHTML = urut.length ? '' : '<li>Belum ada data.</li>';
  urut.slice(0, 3).forEach((u) => { ol.innerHTML += `<li>${esc(u.nama)}: ${u.qty} terjual</li>`; });
}

function initTransaksi() {
  isiPilihanProduk();
  renderKeranjang();
  renderLaporan();

  // Tambah item ke keranjang (dengan validasi stok)
  qs('#formItem').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = Number(qs('#tProduk').value);
    const qty = parseInt(qs('#tQty').value, 10);
    const p = produk.find((x) => x.id === id);

    if (!p) return notif('Pilih produk terlebih dahulu.', 'error');
    if (isNaN(qty) || qty < 1) return notif('Jumlah minimal 1.', 'error');

    const sudahAda = keranjang.find((k) => k.id === id);
    const totalQty = qty + (sudahAda ? sudahAda.qty : 0);
    if (totalQty > p.stok) return notif(`Stok tidak cukup. Sisa stok ${p.stok}.`, 'error');

    if (sudahAda) sudahAda.qty = totalQty;
    else keranjang.push({ id: p.id, nama: p.nama, harga: p.harga, qty });
    renderKeranjang();
    qs('#tQty').value = 1;
  });

  qs('#tbodyKeranjang').addEventListener('click', (e) => {
    const tombol = e.target.closest('button');
    if (!tombol) return;
    keranjang.splice(Number(tombol.dataset.index), 1);
    renderKeranjang();
  });

  // Selesaikan transaksi: validasi, kurangi stok, simpan riwayat
  qs('#formBayar').addEventListener('submit', (e) => {
    e.preventDefault();
    const pembeli = qs('#tPembeli').value.trim();
    const err = [];
    if (keranjang.length === 0) err.push('Keranjang masih kosong.');
    if (pembeli.length < 3) err.push('Nama pembeli minimal 3 karakter.');
    tampilError('#tError', err);
    if (err.length > 0) return;

    let total = 0;
    keranjang.forEach((item) => {
      total += item.harga * item.qty;
      const p = produk.find((x) => x.id === item.id);
      p.stok -= item.qty; // stok berkurang otomatis
    });
    transaksi.push({
      id: transaksi.length + 1,
      tanggal: new Date().toLocaleDateString('en-CA'), // format YYYY-MM-DD
      pembeli,
      items: keranjang,
      total
    });
    simpan(KEY_PRODUK, produk);
    simpan(KEY_TRX, transaksi);

    keranjang = [];
    qs('#formBayar').reset();
    isiPilihanProduk();
    renderKeranjang();
    renderLaporan();
    notif(`Transaksi berhasil. Total ${rupiah(total)}`);
  });

  // Hapus seluruh riwayat transaksi (stok produk tidak dikembalikan)
  qs('#btnHapusRiwayat').addEventListener('click', () => {
    if (transaksi.length === 0) return notif('Riwayat sudah kosong.', 'error');
    if (confirm('Hapus semua riwayat transaksi? Stok produk tidak akan dikembalikan.')) {
      transaksi = [];
      simpan(KEY_TRX, transaksi);
      renderLaporan();
      notif('Riwayat transaksi dihapus.');
    }
  });

  qs('#formFilter').addEventListener('submit', (e) => { e.preventDefault(); renderLaporan(); });
  qs('#btnReset').addEventListener('click', () => {
    qs('#formFilter').reset();
    renderLaporan();
  });
}

/* ---------- 6. JALANKAN SESUAI HALAMAN ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const halaman = document.body.dataset.page;
  if (halaman === 'index') initDashboard();
  else if (halaman === 'produk') initProduk();
  else if (halaman === 'transaksi') initTransaksi();
});
