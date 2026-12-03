# No Sisa

**Predict better. Waste less.** Platform operasional dapur untuk restoran, kafe, katering, cloud kitchen, dan hotel:
kasir yang memotong stok dari resep, prediksi porsi, saran belanja, menu dari bahan berisiko kedaluwarsa,
analisis kerugian per menu, laporan, dan penyaluran sisa organik ke mitra pengolah (Circular Recovery).

## Isi aplikasi

| Area | Halaman | Yang bisa dilakukan |
|---|---|---|
| Situs publik | `/` | Landing dengan adegan 3D logo (Three.js prosedural), lima stasiun "Lingkaran", modul, kasir, paket, tanya jawab |
| | `/paket` | Paket Benih, Tunas, Rimbun (tanpa harga), tabel perbandingan, formulir pengajuan pilot/penawaran |
| | `/daftar`, `/masuk`, `/lupa-sandi` | Akun (mode perangkat atau Supabase) |
| | `/privasi`, `/ketentuan`, 404 | Halaman legal dan 404 |
| Onboarding | `/app/mulai` | 5 langkah: profil usaha, template dapur, kasir, lokasi penyaluran, selesai. Mangkuk 3D terisi tiap langkah |
| Operasional | `/app` | Ringkasan harian, grafik porsi + prediksi, tindakan paling berdampak |
| | `/app/kasir` | POS lengkap: kategori, cari, porsi tersisa per menu, tanda "Habiskan stok", saran tambahan, diskon, pajak, service, tunai/QRIS/transfer/kartu, struk cetak 80 mm, riwayat, pembatalan (stok kembali), rekap kas |
| | `/app/stok` | Bahan, status, ketahanan hari, kedaluwarsa, saran beli, pembelian (harga rata-rata tertimbang), opname, mutasi, ekspor CSV, kirim daftar belanja ke WhatsApp |
| | `/app/menu` | Menu + resep (BOM), food cost, margin, porsi bisa dibuat; tab AI: menu dari bahan berisiko |
| Analisis | `/app/prediksi` | Prediksi 7 hari per menu, akurasi (backtest), rencana produksi yang disimpan, kebutuhan bahan vs stok |
| | `/app/kerugian` | Disiapkan vs terjual per menu, kerugian bahan dalam rupiah, tren 14 hari, ekspor |
| | `/app/laporan` | Omzet, transaksi, food cost %, kinerja menu, metode bayar, sisa tersalurkan, ekspor transaksi |
| Lingkaran | `/app/sirkular/*` | Catat sisa, analisis jalur (aturan + AI), jaringan mitra, jadwal angkut, verifikasi berat, pembayaran per kg, dampak |
| Akun | `/app/paket` | Paket aktif (pilot), perbandingan, pengajuan paket (tanpa payment gateway) |
| | `/app/pengaturan` | Profil, kasir, AI (Gemini), integrasi POS lain (CSV / REST), cadangan/pulihkan, template, kosongkan data, akun |

Fitur tambahan: palet perintah `Ctrl K`, notifikasi dari data nyata (stok kritis, kedaluwarsa, penjemputan), tur berpanduan setelah onboarding.

## AI

1. **Mesin No Sisa** (selalu aktif, di perangkat): prediksi porsi tertimbang per hari, rentang keyakinan, akurasi backtest,
   saran belanja, risiko kedaluwarsa, menu penyelamat bahan, ringkasan harian. Kode: `src/lib/forecast.js`.
2. **Gemini (opsional)**: ide menu lebih beragam dan analisis jalur sisa. Dua cara:
   - Server: set `GEMINI_API_KEY` di Vercel. Browser memanggil `/api/ai` (`api/ai.js`), kunci tidak pernah sampai ke klien.
   - Per pengguna: isi kunci di Pengaturan > AI (disimpan di perangkat, tidak ikut sinkron).

## Data dan akun

- **Mode perangkat (bawaan)**: akun + data tersimpan di browser (kata sandi di-hash PBKDF2). Cocok untuk pilot satu kasir/satu perangkat.
- **Mode cloud (Supabase)**: isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`, jalankan `supabase/schema.sql`.
  Login via Supabase Auth, data per pengguna di tabel `workspace_kv` dengan Row Level Security, sinkron otomatis.
- Cadangan JSON lengkap bisa diunduh/dipulihkan dari Pengaturan > Data.

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # hasil di dist/
npm run preview    # uji build produksi
npm run check      # uji logika Circular Recovery
```

Node 20 atau lebih baru.

## Deploy

**Vercel (disarankan)**: impor repo, framework Vite terdeteksi otomatis. `vercel.json` sudah berisi rewrite SPA, cache aset, dan header keamanan.
Tambahkan environment variable sesuai `.env.example` (semuanya opsional).

**Netlify / hosting statis lain**: `netlify.toml` dan `public/_redirects` sudah disiapkan. Fungsi `/api/ai` khusus Vercel;
tanpa itu, AI tetap berjalan lewat Mesin No Sisa dan kunci Gemini per pengguna.

Setelah domain final ada, ganti `https://no-sisa.vercel.app` di `index.html`, `public/sitemap.xml`, `public/robots.txt`, dan `public/llms.txt`.

## Sebelum pilot dan penjualan

- **Mitra penyaluran**: `PARTNER_DIRECTORY` di `src/lib/circularRecovery.js` berisi direktori awal. Ganti dengan mitra yang sudah
  menandatangani kerja sama (nama, lokasi, kapasitas, tarif, harga beli per kg). Pengguna juga bisa menambah mitra sendiri.
- **Harga paket**: isi `price` di `src/lib/plans.js` (sekarang `null`, tampil "Harga diumumkan saat peluncuran").
- **Kontak penjualan**: `VITE_SALES_EMAIL`, `VITE_SALES_WHATSAPP`, dan opsional `VITE_LEAD_ENDPOINT` (Formspree, Web3Forms).
- **Payment gateway**: belum dipasang, sesuai rencana. Titik integrasi: tombol bayar di `src/pages/Pos.jsx` (`pay()`) untuk
  pembayaran pelanggan, dan `src/pages/Billing.jsx` untuk tagihan langganan.
- **Foto**: bagian "Dibuat untuk dapur" memakai foto Unsplash (lisensi Unsplash). Ganti dengan foto dapur mitra pilot.
- **Legal**: teks di `src/site/Legal.jsx` adalah draf; minta tinjauan hukum sebelum peluncuran komersial.

## Struktur

```
api/ai.js                 Proxy Gemini (Vercel)
src/main.jsx              Router atas: situs publik vs aplikasi
src/App.jsx               Shell aplikasi, penjaga login/onboarding
src/site/                 Landing, Paket, Auth, Legal, 404 (+ site.css)
src/pages/                Halaman aplikasi (+ circular/)
src/three/                Adegan 3D prosedural logo No Sisa
src/lib/                  auth, storage, cloud, data, forecast, templates, plans, gemini, circularRecovery, router
supabase/schema.sql       Tabel + RLS untuk mode cloud
DESIGN.md                 Konsep, palet, tipografi, aturan gerak
```

Palet dan logo mengikuti brand sheet No Sisa (forest `#1E5E3A`, leaf `#4CAF50`, leaf-100 `#EBF5E9`, amber `#FF8A00`, gold `#FFD166`).
