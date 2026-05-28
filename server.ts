/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { Barang, Transaksi } from './src/types.ts';

const app = express();
const PORT = 3000;
const DATABASE_FILE = path.join(process.cwd(), 'database_db.json');

app.use(express.json());

// CUSTOM CLASSES AND ALGORITHMS (PORTED FROM THE original Python Project)

// 1. Hash Table Class with Chaining Collision Resolution
interface HashNode {
  kode: string;
  nama: string;
  kategori: string;
  stok: number;
  harga: number;
}

class HashTable {
  public size: number = 10;
  public buckets: HashNode[][] = [];

  constructor(size: number = 10) {
    this.size = size;
    for (let i = 0; i < size; i++) {
      this.buckets.push([]);
    }
  }

  // Hash Function: Sum of character values mod size
  public hashFunction(key: string): number {
    let sum = 0;
    for (let i = 0; i < key.length; i++) {
      sum += key.charCodeAt(i);
    }
    return sum % this.size;
  }

  // Insert or update table bucket
  public insert(key: string, node: HashNode): void {
    const idx = this.hashFunction(key);
    const existingIdx = this.buckets[idx].findIndex(n => n.kode === key);
    if (existingIdx !== -1) {
      this.buckets[idx][existingIdx] = node;
    } else {
      this.buckets[idx].push(node);
    }
  }

  // Remove bucket node
  public remove(key: string): void {
    const idx = this.hashFunction(key);
    this.buckets[idx] = this.buckets[idx].filter(n => n.kode !== key);
  }

  // Clear Table
  public clear(): void {
    for (let i = 0; i < this.size; i++) {
      this.buckets[i] = [];
    }
  }

  // HashTable Search logic with comparisons tracking
  public search(key: string): { node: HashNode | null; steps: string[]; comparisons: number } {
    const idx = this.hashFunction(key);
    const steps: string[] = [];
    let comparisons = 0;
    
    steps.push(`[Mulai Pencarian Hash] Mencari kode "${key}"`);
    steps.push(`[Fungsi Hash] Menghitung indeks bucket: Hash("${key}") = total_ascii("${key}") % ${this.size} = ${idx}`);
    steps.push(`[Akses Bucket] Membuka bucket pada indeks ${idx}`);

    const bucketList = this.buckets[idx];
    if (bucketList.length === 0) {
      steps.push(`[Hasil] Bucket ke-${idx} kosong! Barang tidak ditemukan.`);
      return { node: null, steps, comparisons: 1 };
    }

    steps.push(`[Iterasi Buket] Ditemukan ${bucketList.length} node dalam rantai bucket ke-${idx}. Melakukan pengecekan satu-persatu.`);
    for (const node of bucketList) {
      comparisons++;
      steps.push(`[Perbandingan #${comparisons}] Membandingkan kode cari "${key}" dengan kode di rancangan bucket "${node.kode}"`);
      if (node.kode.toLowerCase() === key.toLowerCase()) {
        steps.push(`[Berhasil] Ditemukan kecocokan! [Nama: ${node.nama}, Stok: ${node.stok}, Harga: Mdf ${node.harga}]`);
        return { node, steps, comparisons };
      }
    }

    steps.push(`[Hasil] Tidak ditemukan kode "${key}" dalam data bucket ke-${idx}.`);
    return { node: null, steps, comparisons };
  }
}

// Global Custom Hash Table Instance
const globalHashTable = new HashTable(10);

// Initialize DB with professional initial items
const INITIAL_DATABASE = {
  barangList: [
    { kode: "KP001", nama: "Kopi Kapal Api 165g", kategori: "Kopi & Teh", stok: 15, harga: 13500 },
    { kode: "ID002", nama: "Indomie Goreng Spesial", kategori: "Makanan Instan", stok: 5, harga: 3100 },
    { kode: "TS003", nama: "Teh Botol Sosro 450ml", kategori: "Kopi & Teh", stok: 8, harga: 5500 },
    { kode: "SB004", nama: "Sabun Lifebuoy Merah 85g", kategori: "Kebutuhan Mandi", stok: 22, harga: 4200 },
    { kode: "PM005", nama: "Pepsodent Pencegah Gigi Berlubang 120g", kategori: "Kebutuhan Mandi", stok: 3, harga: 12500 },
    { kode: "MG006", nama: "Minyak Goreng Bimoli 1L", kategori: "Bahan Dapur", stok: 12, harga: 18500 },
    { kode: "GL007", nama: "Gula Pasir Gulaku 1kg", kategori: "Bahan Dapur", stok: 2, harga: 16000 }
  ],
  stackTransaksi: [] as Transaksi[],
  queueRestock: [] as string[] // array of kode barangs in restock queue
};

// Help load/save functions
function readDb(): typeof INITIAL_DATABASE {
  try {
    if (!fs.existsSync(DATABASE_FILE)) {
      fs.writeFileSync(DATABASE_FILE, JSON.stringify(INITIAL_DATABASE, null, 2), 'utf-8');
      return INITIAL_DATABASE;
    }
    const data = fs.readFileSync(DATABASE_FILE, 'utf-8');
    const parsed = JSON.parse(data);
    // Fill up default structures if missing
    if (!parsed.barangList) parsed.barangList = [];
    if (!parsed.stackTransaksi) parsed.stackTransaksi = [];
    if (!parsed.queueRestock) parsed.queueRestock = [];
    return parsed;
  } catch (error) {
    console.error("Error reading db", error);
    return INITIAL_DATABASE;
  }
}

function writeDb(data: typeof INITIAL_DATABASE) {
  try {
    fs.writeFileSync(DATABASE_FILE, JSON.stringify(data, null, 2), 'utf-8');
    // Refresh HashTable
    syncHashTable(data.barangList);
  } catch (err) {
    console.error("Error writing db", err);
  }
}

function syncHashTable(barangList: Barang[]) {
  globalHashTable.clear();
  barangList.forEach(barang => {
    globalHashTable.insert(barang.kode, {
      kode: barang.kode,
      nama: barang.nama,
      kategori: barang.kategori,
      stok: barang.stok,
      harga: barang.harga
    });
  });
}

// Perform initial Hash Table synchronisation
syncHashTable(readDb().barangList);

// RESTOCK QUEUE AUTOMATIC CHECK AND UPDATE
// Threshold: Stok <= 8 enters restock queue automatically if not yet exists in active queue
function updateRestockQueue(db: typeof INITIAL_DATABASE): boolean {
  let changed = false;
  const currentQueueSet = new Set(db.queueRestock);
  
  // Find low stock items
  db.barangList.forEach(b => {
    if (b.stok <= 8 && !currentQueueSet.has(b.kode)) {
      db.queueRestock.push(b.kode); // FIFO push (Enqueue!)
      changed = true;
    }
  });

  // Remove items that now have high stock
  const originalSize = db.queueRestock.length;
  db.queueRestock = db.queueRestock.filter(kode => {
    const item = db.barangList.find(b => b.kode === kode);
    return item ? item.stok <= 8 : false;
  });
  if (db.queueRestock.length !== originalSize) {
    changed = true;
  }

  return changed;
}

// API ENDPOINTS

// 1. Get entire inventory / stats / stack / queue
app.get('/api/inventaris', (req, res) => {
  const db = readDb();
  const changed = updateRestockQueue(db);
  if (changed) {
    writeDb(db);
  }

  // Set kategori - extracting non-duplicate categories in real-time
  const categories = Array.from(new Set(db.barangList.map(b => b.kategori)));

  res.json({
    barangList: db.barangList,
    stackTransaksi: db.stackTransaksi,
    queueRestock: db.queueRestock,
    categories,
    stats: {
      totalBarang: db.barangList.length,
      totalKategori: categories.length,
      stokRendah: db.barangList.filter(b => b.stok <= 8).length,
    }
  });
});

// 2. Add Barang (Insert)
app.post('/api/barang', (req, res) => {
  const { kode, nama, kategori, stok, harga } = req.body;
  if (!kode || !nama || !kategori || stok === undefined || harga === undefined) {
    return res.status(400).json({ error: 'Data tidak lengkap' });
  }

  const db = readDb();
  // Validasi kode barang unik
  if (db.barangList.some(b => b.kode.toLowerCase() === kode.toLowerCase())) {
    return res.status(400).json({ error: `Barang dengan kode "${kode.toUpperCase()}" sudah terdaftar.` });
  }

  const newBarang: Barang = {
    kode: kode.toUpperCase().trim(),
    nama: nama.trim(),
    kategori: kategori.trim(),
    stok: Number(stok),
    harga: Number(harga)
  };

  db.barangList.push(newBarang);
  updateRestockQueue(db);
  writeDb(db);

  res.json({ message: 'Barang berhasil ditambahkan!', barang: newBarang });
});

// 3. Edit Barang
app.put('/api/barang/:kode', (req, res) => {
  const targetKode = req.params.kode.toUpperCase();
  const { nama, kategori, stok, harga } = req.body;

  const db = readDb();
  const index = db.barangList.findIndex(b => b.kode === targetKode);
  if (index === -1) {
    return res.status(404).json({ error: 'Barang tidak ditemukan' });
  }

  db.barangList[index] = {
    kode: targetKode,
    nama: nama.trim(),
    kategori: kategori.trim(),
    stok: Number(stok),
    harga: Number(harga)
  };

  updateRestockQueue(db);
  writeDb(db);

  res.json({ message: 'Barang berhasil diperbarui!', barang: db.barangList[index] });
});

// 4. Hapus Barang
app.delete('/api/barang/:kode', (req, res) => {
  const targetKode = req.params.kode.toUpperCase();
  const db = readDb();
  
  const originalCount = db.barangList.length;
  db.barangList = db.barangList.filter(b => b.kode !== targetKode);
  
  if (db.barangList.length === originalCount) {
    return res.status(404).json({ error: 'Barang tidak ditemukan' });
  }

  // Remove from restock queue also
  db.queueRestock = db.queueRestock.filter(kode => kode !== targetKode);

  updateRestockQueue(db);
  writeDb(db);

  res.json({ message: `Barang dengan kode ${targetKode} berhasil dihapus.` });
});

// 5. Barang Masuk (Tambah Stok)
app.post('/api/barang/masuk', (req, res) => {
  const { kode, jumlah } = req.body;
  const qty = Number(jumlah);
  
  if (!kode || isNaN(qty) || qty <= 0) {
    return res.status(400).json({ error: 'Input tidak valid' });
  }

  const db = readDb();
  const item = db.barangList.find(b => b.kode === kode.toUpperCase());
  if (!item) {
    return res.status(404).json({ error: 'Barang tidak ditemukan' });
  }

  // Update stok
  item.stok += qty;

  // Add to transaction log (Optional visual history)
  const transaksi: Transaksi = {
    id: `TX-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    kode: item.kode,
    namaBarang: item.nama,
    jumlah: qty,
    jenis: 'masuk',
    timestamp: new Date().toISOString()
  };
  
  // Note: Stack only tracks 'keluar' transactions for undoing as requested by the user:
  // "Gunakan stack untuk membatalkan transaksi barang keluar terakhir."
  // But we still display it in the statistics/logs page.
  
  updateRestockQueue(db);
  writeDb(db);

  res.json({ message: 'Berhasil mencatat barang masuk!', barang: item, transaksi });
});

// 6. Barang Keluar (Kurangi Stok & Push ke Stack)
app.post('/api/barang/keluar', (req, res) => {
  const { kode, jumlah } = req.body;
  const qty = Number(jumlah);

  if (!kode || isNaN(qty) || qty <= 0) {
    return res.status(400).json({ error: 'Input tidak valid' });
  }

  const db = readDb();
  const item = db.barangList.find(b => b.kode === kode.toUpperCase());
  if (!item) {
    return res.status(404).json({ error: 'Barang tidak ditemukan' });
  }

  if (item.stok < qty) {
    return res.status(400).json({ error: `Stok tidak mencukupi. Stok saat ini: ${item.stok}` });
  }

  // Reduce stock
  item.stok -= qty;

  // Create Tuple-like transaction log and Push to LIFO Stack for undo capability
  const transaksi: Transaksi = {
    id: `TX-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    kode: item.kode,
    namaBarang: item.nama,
    jumlah: qty,
    jenis: 'keluar',
    timestamp: new Date().toISOString()
  };

  // Push to Stack!
  db.stackTransaksi.push(transaksi);

  updateRestockQueue(db);
  writeDb(db);

  res.json({ message: 'Berhasil mencatat barang keluar!', barang: item, transaksi });
});

// 7. Undo Transaksi Terakhir (LIFO Stack Pop)
app.post('/api/barang/undo', (req, res) => {
  const db = readDb();
  
  if (db.stackTransaksi.length === 0) {
    return res.status(400).json({ error: 'Tidak ada transaksi barang keluar yang bisa dibatalkan (Stack Kosong).' });
  }

  // Pop from Stack!
  const lastTx = db.stackTransaksi.pop() as Transaksi;

  // Find the item to restore stock
  const item = db.barangList.find(b => b.kode === lastTx.kode);
  if (item) {
    item.stok += lastTx.jumlah; // Restore the substracted stock
  }

  updateRestockQueue(db);
  writeDb(db);

  res.json({ 
    message: `Transaksi berhasil dibatalkan (Undo)! Mengembalikan ${lastTx.jumlah} unit "${lastTx.namaBarang}" ke stok.`, 
    transaksi: lastTx,
    barang: item 
  });
});

// 8. Queue Restock: Proses Dequeue FIFO dari Antrean Restock
app.post('/api/barang/restock', (req, res) => {
  const db = readDb();

  if (db.queueRestock.length === 0) {
    return res.status(400).json({ error: 'Antrean restock kosong!' });
  }

  // FIFO Dequeue (ambil elemen pertama)
  const frontKode = db.queueRestock.shift() as string;
  const item = db.barangList.find(b => b.kode === frontKode);
  
  let restockedQty = 20; // Default restock to add 20 units
  if (item) {
    item.stok += restockedQty;
  }

  updateRestockQueue(db);
  writeDb(db);

  res.json({
    message: item 
      ? `Berhasil memproses restock untuk "${item.nama}" (FIFO Dequeue). Menambahkan +${restockedQty} pack ke stok!` 
      : 'Memproses antrean, barang tidak ditemukan...',
    kode: frontKode,
    barang: item
  });
});

// 9. Searching Endpoints (Runs Linear Search vs HashTable Search algorithms)
app.post('/api/search', (req, res) => {
  const { keyword, metode, kriteria } = req.body; // metode: 'linear' | 'hash'; kriteria: 'kode' | 'nama'
  if (!keyword) {
    return res.status(400).json({ error: 'Kata kunci pencarian kosong!' });
  }

  const db = readDb();
  const startTime = process.hrtime();

  if (metode === 'hash' && kriteria === 'kode') {
    // 1. Hash Table Search O(1)
    const { node, steps, comparisons } = globalHashTable.search(keyword);
    const diff = process.hrtime(startTime);
    const timeMs = (diff[0] * 1e9 + diff[1]) / 1e6;

    res.json({
      metode: 'Hash Table',
      barang: node,
      langkah: steps,
      perbandingan: comparisons,
      waktuMs: Number(timeMs.toFixed(4))
    });
  } else {
    // 2. Linear Search O(n)
    const steps: string[] = [];
    let comparisons = 0;
    let found: Barang | null = null;
    const term = keyword.toLowerCase().trim();

    steps.push(`[Mulai Pencarian Linear] Mencari kata kunci "${keyword}" pada kolom ${kriteria}`);
    steps.push(`[Iterasi List] Memeriksa total ${db.barangList.length} barang secara berutan.`);

    for (let i = 0; i < db.barangList.length; i++) {
      comparisons++;
      const item = db.barangList[i];
      const matchVal = kriteria === 'kode' ? item.kode : item.nama;
      steps.push(`[Langkah #${comparisons}] Mencocokkan dengan Indeks ${i} - [${item.kode}] "${item.nama}"`);
      
      if (matchVal.toLowerCase().includes(term)) {
        found = item;
        steps.push(`[Hasil] Ketemu! Mencocokan substring "${keyword}" dengan "${matchVal}".`);
        break;
      }
    }

    if (!found) {
      steps.push(`[Hasil] Berakhir memeriksa seluruh isi list. Keyword "${keyword}" tidak dapat ditemukan.`);
    }

    const diff = process.hrtime(startTime);
    const timeMs = (diff[0] * 1e9 + diff[1]) / 1e6;

    res.json({
      metode: 'Linear Search',
      barang: found,
      langkah: steps,
      perbandingan: comparisons,
      waktuMs: Number(timeMs.toFixed(4))
    });
  }
});

// 10. Bubble Sort API
app.post('/api/sort', (req, res) => {
  const { field, urutan } = req.body; // field: 'nama'|'harga'|'stok'; urutan: 'asc'|'desc'
  const db = readDb();
  
  const arr = [...db.barangList];
  const logs: string[] = [];
  let comparisons = 0;
  let swaps = 0;
  const n = arr.length;

  logs.push(`[Mulai Bubble Sort] Mengurutkan data berdasarkan kriteria "${field}" (${urutan.toUpperCase()})`);
  logs.push(`[Status Awal] Ukuran List n = ${n} barang.`);

  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    logs.push(`[Iterasi Utama #${i+1}] Menyisir list.`);
    for (let j = 0; j < n - i - 1; j++) {
      comparisons++;
      const valA = arr[j][field as keyof Barang];
      const valB = arr[j + 1][field as keyof Barang];

      let shouldSwap = false;
      if (typeof valA === 'string' && typeof valB === 'string') {
        shouldSwap = urutan === 'asc' ? valA.localeCompare(valB) > 0 : valA.localeCompare(valB) < 0;
      } else {
        shouldSwap = urutan === 'asc' ? (valA as number) > (valB as number) : (valA as number) < (valB as number);
      }

      if (shouldSwap) {
        swaps++;
        logs.push(`  -> [TUKAR] Membandingkan ke-${j} (${valA}) > ke-${j+1} (${valB}). Menukar posisi "${arr[j].nama}" dengan "${arr[j + 1].nama}".`);
        const temp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = temp;
        swapped = true;
      } else {
        logs.push(`  -> [OK] Membandingkan ke-${j} (${valA}) vs ke-${j+1} (${valB}). Urutan sudah benar.`);
      }
    }
    if (!swapped) {
      logs.push(`[Optimasi] Iterasi #${i+1} selesai tanpa ada pertukaran elemen. List sudah terurut sepenuhnya. Menghentikan Bubble Sort.`);
      break;
    }
  }

  logs.push(`[Selesai] Bubble Sort berakhir. Total perbandingan: ${comparisons}, Total pertukaran (swap): ${swaps}`);

  res.json({
    barangList: arr,
    langkahLogs: logs,
    perbandingan: comparisons,
    penukaran: swaps
  });
});

// 11. Visualisasi Hash Table Bucket Data
app.get('/api/hashtable/visual', (req, res) => {
  const db = readDb();
  syncHashTable(db.barangList);
  res.json({
    buckets: globalHashTable.buckets.map((nodes, index) => ({
      index,
      nodes
    })),
    size: globalHashTable.size
  });
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
