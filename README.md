# Sistem Manajemen Inventaris Toko & Web Portfolio Modern

Selamat datang di repository professional **Sistem Manajemen Inventaris Toko**, sebuah hasil upgrade menyeluruh dari proyek struktur data akademik berbasis Python CLI (Console) menjadi sistem aplikasi web full-stack yang modern, cepat, dan responsif.

## 🌟 Fitur Utama Portfolio

Aplikasi web ini menghadirkan perpaduan visualisasi teoritis struktur data dengan kebutuhan nyata operasional toko:

1. **Dashboard Admin Modern**: Kartu statistik total barang, kategori (menggunakan struktur **Set**), serta barang dengan stok tipis.
2. **Manajemen Inventaris**: Tabel responsif untuk tambah, edit, hapus, dan simpan data barang (kode, nama, kategori, stok, harga).
3. **Logika Bubble Sort Interaktif**: Pengurutan nama, harga, dan stok barang lengkap dengan log langkah per langkah (swap traces).
4. **Pencarian Ganda**: Kontras langsung hasil serta waktu eksekusi antara **Linear Search** O(N) dan **Hash Table Search** O(1) yang memanfaatkan *Custom Hash-Function*!
5. **Manajemen Transaksi Barang**: Log mutasi barang masuk & barang keluar.
6. **LIFO Stack Undo**: Fitur pembatalan transaksi barang keluar terakhir menggunakan rancangan struktur **Stack** kustom.
7. **FIFO Queue Restock**: Antrean antarmuka restock barang bermutasi rendah secara First-In, First-Out (**Queue**).
8. **Visualisasi Ember (HashTable Buckets)**: Penampang visual interaktif yang menampilkan penempatan bucket index di hash table beserta collision nodes yang ter-chaining.
9. **Dual Architecture Showcase**: Anda dapat melihat file sumber Python aslinya lengkap di dalam `/inventory_web/` dan menikmati live preview website yang responsif di browser virtual Anda!

---

## 🏗️ Struktur Ruang Kerja Proyek

- `/inventory_web/` - Kode porting murni versi Flask + SQLite Python (dilengkapi *models*, *routes*, dan *README*).
- `/server.ts` - Server backend full-stack Node.js Express yang mensimulasikan persis kelakuan struktur data Python untuk mendukung frontend virtual.
- `/src/` - Panel antarmuka modern yang dikembangkan menggunakan **React 19**, **Tailwind CSS**, dan **motion** untuk micro-animations yang sangat mulus.

---

## 🚀 Cara Menonton Sesi Live Preview

Sandbox platform ini menjalankan server pengembangan secara otomatis pada port `3000`. Cukup buka tab peramban virtual AI Studio di samping kanan Anda untuk langsung menguji fungsionalitas visual, mencoba input barang baru, memicu Undo Stack, menyelesaikan Restock Queue FIFO, dan mengeksplorasi panel Hash Table visual.
