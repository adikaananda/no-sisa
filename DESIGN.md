# No Sisa: design notes

Satu sumber keputusan desain untuk landing page (`#/`) dan prototipe (`#/app/...`).

## Brief

- Subjek: No Sisa, platform AI food intelligence untuk restoran, katering, dan cloud kitchen.
- Pembaca: juri kompetisi, pemilik/pengelola dapur, mitra pengolah sisa, masyarakat umum, dan
  asisten AI yang merangkum halaman ini.
- Tugas situs: dalam 3 detik menjelaskan apa yang dijual dan untuk siapa, lalu mengantar ke
  prototipe. Semua angka harus bisa ditelusuri ke data proposal atau kode.
- Stack: Vite + React + Tailwind yang sudah ada. Tidak ada dependensi baru.

## Concept card

```
Idea:        Setiap kilo sisa dapur punya tujuan yang tercatat.
Metaphor:    Buku timbang dapur: berat, status, dan Rupiah ditulis per baris.
Signature:   Kartu penyaluran di hero berjalan sekali melewati status asli prototipe
             (Menunggu > Disetujui > Terjadwal > Dalam pengambilan > Diterima),
             berat dan Rupiah berhenti di angka transaksi contoh (24 kg > 23,4 kg > Rp8.190).
Emotion:     Tenang dan bisa dipercaya, seperti nota yang rapi.
Motion verb: "mengendap seperti jarum timbangan": cepat di awal, berhenti pelan, tanpa pantulan.
Screenshot:  Hero: judul besar di kiri, kartu penyaluran berstatus "Diterima" di kanan.
```

Kenapa tidak bisa dipindah ke brand lain: kartu hero memakai alur status, jalur, dan harga per kg
dari `src/lib/circularRecovery.js`, bukan ilustrasi generik.

## Sistem

- Palet (dari brand sheet, dipakai dengan disiplin):
  - ground `#ffffff`, paper `#f4f6f2` (abu-hijau dingin, bukan krem)
  - ink `#0f3320`, muted `#4c5c53` (AA di ground dan paper), line `rgba(15,51,32,.12)`
  - accent `#ff8a00`, hanya untuk satu fakta penting; brand `#1e5e3a` untuk tombol utama
- Tipe: Switzer (Fontshare) untuk semua teks, JetBrains Mono hanya untuk angka data
  (kg, Rp, status). Display tracking -0.03em, leading 1.02. Body 17px / 1.55.
- Grid: `.wrap` max 1200px, margin kiri = kanan.
- Radius: satu aturan, 10px untuk tombol dan kartu. Tidak ada bayangan di landing selain kartu hero.
- Motion: satu kurva `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`. Tekan tombol 140ms scale .97.
  Hover warna 160ms. Hero masuk sekali. Tidak ada fade-in per section saat scroll.
- Idle: halaman diam setelah kartu hero selesai. Keputusan sadar: produk ini alat kerja,
  bukan pameran; hidupnya ada di hover dan kartu hero (bisa diputar ulang).

## Komposisi landing (tiap section beda keluarga layout)

```
[Header]  logo ............................ Cara kerja  Penyaluran  FAQ  [Buka prototipe]
[Hero]    split frame: h1 + 1 fakta + 2 tombol | kartu penyaluran (signature)
[Masalah] data/facts: 4 angka besar tabular + sumber kecil
[Modul]   index list 01-04 (urutan hulu ke hilir memang berurutan) + tautan ke modul
[Jalur]   asymmetric pair: pernyataan hierarki | 5 baris jalur + rentang Rp/kg
[Harga]   tabel 3 baris (bukan 3 kartu kembar)
[FAQ]     details/summary native
[Footer]  finale: nama besar + tautan nyata
```

## Genericness test

- Hero tanpa gradient blob dan tanpa ilustrasi; isinya UI produk sendiri.
- Tidak ada tiga kartu fitur kembar; modul jadi daftar, harga jadi tabel.
- Tidak ada eyebrow di atas setiap judul; judul memakai kata benda.
- Font Poppins diganti Switzer agar tidak terasa template.
- Klaim "24.6 kg dicegah bulan ini" yang statis dihapus dari sidebar dan footer.

## Prototipe (dashboard): lapisan Emil

- Tombol: `:active` scale .97, transisi `transform` saja.
- Kartu statis tidak lagi berubah bayangan saat hover (hover hanya untuk yang bisa diklik).
- Animasi masuk halaman dipersingkat (dibuka puluhan kali per hari).
- Drawer sidebar memakai kurva drawer `cubic-bezier(0.32, 0.72, 0, 1)`.
- Lonceng notifikasi palsu dan foto stok profil dihapus dari topbar; diganti tautan ke beranda.
