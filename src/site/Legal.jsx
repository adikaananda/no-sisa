import { SiteHeader, SiteFooter } from "./Chrome";
import { useMeta } from "../lib/router";
import { SALES_EMAIL } from "../lib/plans";

const DOCS = {
  privasi: {
    title: "Kebijakan privasi",
    updated: "4 Desember 2026",
    sections: [
      ["Data yang kami simpan", "Nama, email, dan nama usaha saat mendaftar; data operasional yang Anda masukkan (bahan, menu, resep, transaksi, catatan sisa, jadwal penjemputan); serta pengaturan aplikasi. Kami tidak menyimpan data kartu pembayaran pelanggan Anda."],
      ["Di mana data disimpan", "Pada mode perangkat, data tersimpan di browser yang Anda pakai dan tidak dikirim ke server kami. Pada mode cloud, data tersimpan di basis data terenkripsi milik penyedia infrastruktur kami dan hanya dapat dibaca oleh akun Anda melalui aturan akses per pengguna."],
      ["Layanan AI", "Prediksi dan rekomendasi bawaan dihitung di perangkat. Bila Anda mengaktifkan Gemini, ringkasan stok dan catatan sisa yang relevan dikirim ke Google untuk diproses sesuai ketentuan Google. Kunci API pribadi tidak ikut tersinkron ke cloud."],
      ["Berbagi dengan mitra", "Data penjemputan (jenis sisa, berat, jadwal, lokasi dapur) hanya dibagikan kepada mitra pengolah yang Anda pilih dan hanya untuk keperluan penjemputan."],
      ["Hak Anda", "Anda dapat mengunduh seluruh data kapan saja dari Pengaturan > Data, mengosongkan data operasional, atau meminta penghapusan akun cloud melalui email kami. Kami memproses permintaan dalam 14 hari kerja."],
      ["Kontak", `Pertanyaan tentang privasi: ${SALES_EMAIL}.`],
    ],
  },
  ketentuan: {
    title: "Ketentuan layanan",
    updated: "4 Desember 2026",
    sections: [
      ["Layanan", "No Sisa menyediakan perangkat lunak untuk kasir, stok, prediksi porsi, analisis kerugian, dan koordinasi penyaluran sisa organik. Pembayaran dari pelanggan Anda diproses di luar aplikasi melalui penyedia yang Anda pilih."],
      ["Akun", "Anda bertanggung jawab atas kerahasiaan kata sandi dan seluruh aktivitas di akun Anda. Satu akun mewakili satu usaha."],
      ["Program pilot", "Selama program pilot, fitur paket Rimbun dapat dipakai tanpa biaya untuk jangka waktu yang disepakati. Setelah pilot berakhir, layanan berlanjut sesuai paket yang Anda ajukan dan setujui secara tertulis."],
      ["Prediksi dan rekomendasi", "Prediksi porsi, saran belanja, nilai gizi, dan rekomendasi menu adalah alat bantu keputusan. Keputusan produksi, keamanan pangan, dan kelayakan konsumsi tetap menjadi tanggung jawab dapur Anda."],
      ["Penyaluran sisa", "Kesepakatan harga, jadwal, dan serah terima sisa organik terjadi antara Anda dan mitra pengolah. No Sisa mencatat berat, status, dan pembayaran yang dilaporkan sebagai jejak administrasi."],
      ["Perubahan", "Kami dapat memperbarui ketentuan ini. Perubahan penting diberitahukan melalui email atau aplikasi sekurang-kurangnya 14 hari sebelum berlaku."],
    ],
  },
};

export default function Legal({ kind }) {
  const d = DOCS[kind];
  useMeta(`${d.title} · No Sisa`, `${d.title} No Sisa.`);
  return (
    <div className="site">
      <SiteHeader />
      <main id="main" className="site-wrap pt-[140px] pb-24">
        <h1 className="display d-xl">{d.title}</h1>
        <p className="muted mt-4">Diperbarui {d.updated}</p>
        <div className="mt-14 grid gap-10 max-w-[72ch]">
          {d.sections.map(([h, p]) => (
            <section key={h}>
              <h2 className="font-display text-[24px] font-bold tracking-[-0.02em]">{h}</h2>
              <p className="mt-3">{p}</p>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
