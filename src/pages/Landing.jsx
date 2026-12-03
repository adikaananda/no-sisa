import { useEffect, useState } from "react";
import { DEMO_PARTNERS, PATHWAYS, PATHWAY_ORDER, DISCREPANCY_THRESHOLD_PCT } from "../lib/circularRecovery";

const REPO = "https://github.com/adikaananda/no-sisa";

// Angka hanya dari data proposal (angka_laporan.json); sumber ditulis di samping angka.
const FACTS = [
  { value: "23–48", unit: "juta ton", text: "pangan terbuang di Indonesia per tahun, 2000–2019", src: "Bappenas 2021" },
  { value: "Rp213–551", unit: "triliun", text: "kerugian ekonomi per tahun, sekitar 4–5% PDB", src: "Bappenas 2021" },
  { value: "3.436", unit: "ton/hari", text: "timbulan sampah di Bali, sekitar 65% organik", src: "SIPSN 2024" },
  { value: "29%", unit: "", text: "sampah Bali yang terkelola; sisanya tidak tertangani", src: "SIPSN 2024" },
];

const MODULES = [
  {
    id: "stock-predictor",
    name: "Stock Predictor",
    what: "Memprediksi kebutuhan bahan per hari dan menandai stok yang akan kedaluwarsa sebelum terlanjur dibeli berlebih.",
  },
  {
    id: "menu-planner",
    name: "AI Menu Planner",
    what: "Menyusun menu dari bahan yang hampir kedaluwarsa, lengkap dengan estimasi gizi per porsi.",
  },
  {
    id: "loss-analysis",
    name: "Analisis Kerugian",
    what: "Mencocokkan data penjualan (POS) dengan prediksi, lalu menghitung kerugian food waste dalam Rupiah.",
  },
  {
    id: "cr-overview",
    name: "Circular Recovery",
    what: "Sisa yang tetap terjadi dicatat, dicocokkan dengan mitra terdekat, dijemput, ditimbang ulang, lalu dibayar per kg.",
  },
];

const PATH_NOTES = {
  donasi: "Makanan berlebih yang masih layak, dikemas dan diberi label waktu masak.",
  pakan: "Sisa sayur, buah, dan nasi tanpa kemasan untuk pengolah pakan ternak.",
  bsf: "Diurai larva maggot BSF menjadi protein pakan dan pupuk.",
  biogas: "Organik campuran diolah menjadi gas untuk energi.",
  kompos: "Jalur terakhir untuk sisa yang tidak bisa dipakai di atas.",
};

// Rentang harga dihitung dari mitra contoh di prototipe, bukan harga pasar.
function priceRange(type) {
  const v = DEMO_PARTNERS.filter((p) => p.type === type).flatMap((p) => Object.values(p.pricePerKg || {}));
  if (!v.length) return "Tanpa bayar";
  const lo = Math.min(...v), hi = Math.max(...v);
  return lo === hi ? `Rp${lo}/kg` : `Rp${lo}–${hi}/kg`;
}

const PRICING = [
  { tier: "Starter", price: "Gratis", fit: "Satu outlet yang ingin mulai mencatat. AI Menu Planner sekitar 5 kali per bulan." },
  { tier: "Growth", price: "Rp299.000–499.000", per: "per outlet per bulan", fit: "Restoran dan katering yang memakai semua modul setiap hari." },
  { tier: "Enterprise", price: "Mulai Rp1.500.000", per: "per outlet per bulan", fit: "Grup outlet, hotel, dan dapur program makan dengan integrasi POS." },
];

const FAQ = [
  {
    q: "Apa itu No Sisa?",
    a: "No Sisa adalah aplikasi web untuk dapur restoran, katering, dan cloud kitchen. Aplikasi ini membantu mencegah sisa makanan sejak pembelian stok, lalu menyalurkan sisa yang tetap terjadi ke mitra pengolah.",
  },
  {
    q: "Bagaimana restoran mendapat uang dari sisa makanan?",
    a: `Mitra pengolah membeli sisa organik per kg. Berat dicatat restoran, lalu ditimbang ulang saat diterima mitra. Pembayaran memakai berat yang diterima. Selisih di atas ${DISCREPANCY_THRESHOLD_PCT}% ditandai untuk ditinjau.`,
  },
  {
    q: "Kenapa ini penting di Bali sekarang?",
    a: "Sejak 1 April 2026, TPA Suwung tidak lagi menerima sampah organik. Restoran perlu jalur lain untuk sisa organiknya, dan perlu bukti bahwa sisa itu benar disalurkan. Riwayat penyaluran di No Sisa bisa dipakai sebagai bukti tersebut.",
  },
  {
    q: "Apakah data dapur saya dikirim ke server?",
    a: "Di prototipe ini, data contoh dan catatan Anda disimpan di browser Anda sendiri (localStorage). Fitur AI memakai kunci API yang Anda isi sendiri di halaman Pengaturan.",
  },
  {
    q: "Apakah prototipe ini bisa langsung dicoba?",
    a: "Bisa. Prototipe terisi data dapur contoh, jadi semua modul bisa dibuka tanpa mendaftar. Kode sumbernya terbuka di GitHub.",
  },
];

// ---------- Signature: kartu penyaluran yang berjalan sekali ----------
const STEPS = [
  { status: "Menunggu konfirmasi", kg: "24,0", note: "Dicatat restoran" },
  { status: "Disetujui", kg: "24,0", note: "Mitra maggot BSF menerima" },
  { status: "Terjadwal", kg: "24,0", note: "Jemput besok, 08.00" },
  { status: "Dalam pengambilan", kg: "24,0", note: "Armada mitra di lokasi" },
  { status: "Diterima", kg: "23,4", note: "Ditimbang ulang, selisih 2%" },
];

function useReducedMotion() {
  const [r] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  return r;
}

function RecoveryCard() {
  const reduced = useReducedMotion();
  const last = STEPS.length - 1;
  const [i, setI] = useState(reduced ? last : 0);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (reduced) return;
    setI(0);
    const ids = STEPS.slice(1).map((_, n) => setTimeout(() => setI(n + 1), 700 + n * 650));
    return () => ids.forEach(clearTimeout);
  }, [run, reduced]);

  const s = STEPS[i];
  const done = i === last;
  return (
    <figure className="ns-card" aria-label="Contoh satu catatan penyaluran di prototipe No Sisa">
      <div className="ns-card-head">
        <span className="ns-mono">REC-0412</span>
        <span className="ns-mono">Sisa sayur &amp; buah</span>
      </div>
      <div className="ns-card-weight">
        <span className="ns-mono ns-kg" key={s.kg}>{s.kg}</span>
        <span className="ns-unit">kg</span>
      </div>
      <ol className="ns-steps">
        {STEPS.map((st, n) => (
          <li key={st.status} data-state={n < i ? "past" : n === i ? "now" : "next"}>
            <span className="ns-dot" aria-hidden="true" />
            <span>{st.status}</span>
          </li>
        ))}
      </ol>
      <p className="ns-card-note" aria-live="polite">{s.note}</p>
      <div className="ns-card-foot">
        <span>Dibayar mitra</span>
        <span className="ns-mono ns-pay" data-done={done}>
          {done ? "Rp8.190" : "Rp–"}
        </span>
      </div>
      <p className="ns-card-rate ns-mono">23,4 kg × Rp350/kg</p>
      {!reduced && done && (
        <button type="button" className="ns-replay" onClick={() => setRun((r) => r + 1)}>
          Putar ulang
        </button>
      )}
    </figure>
  );
}

export default function Landing() {
  useEffect(() => {
    document.title = "No Sisa: cegah dan salurkan sisa makanan dapur restoran";
  }, []);

  return (
    <div className="ns">
      <a href="#main" className="ns-skip">Lewati ke konten</a>

      <header className="ns-header">
        <div className="wrap ns-header-in">
          <a href="#/" className="ns-brand" aria-label="No Sisa, beranda">
            <img src="/nosisa.png" width="30" height="30" alt="" />
            <span>No Sisa</span>
          </a>
          <nav aria-label="Navigasi halaman" className="ns-nav">
            <a href="#cara-kerja" className="ns-link">Cara kerja</a>
            <a href="#penyaluran" className="ns-link">Penyaluran</a>
            <a href="#faq" className="ns-link">FAQ</a>
          </nav>
          <a href="#/app" className="ns-btn ns-btn-sm">Buka prototipe</a>
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="ns-hero">
          <div className="wrap ns-hero-grid">
            <div className="ns-hero-copy" data-enter>
              <h1>Kurangi sisa makanan di dapur restoran, lalu salurkan yang tersisa.</h1>
              <p className="ns-lede">
                No Sisa memprediksi stok, menyusun menu dari bahan yang hampir kedaluwarsa, menghitung kerugian
                dalam Rupiah, dan menjual sisa organik per kg ke mitra pengolah.
              </p>
              <p className="ns-fact">
                <strong>1 April 2026</strong> TPA Suwung berhenti menerima sampah organik. Dapur di Badung dan
                Denpasar butuh jalur lain.
              </p>
              <div className="ns-actions">
                <a href="#/app" className="ns-btn">Buka prototipe</a>
                <a href="#cara-kerja" className="ns-btn ns-btn-ghost">Lihat cara kerja</a>
              </div>
            </div>
            <div className="ns-hero-card" data-enter style={{ "--d": "120ms" }}>
              <RecoveryCard />
            </div>
          </div>
        </section>

        {/* Masalah */}
        <section className="ns-sec ns-paper" aria-labelledby="h-masalah">
          <div className="wrap">
            <h2 id="h-masalah" className="ns-h2">Masalah yang dihitung, bukan ditebak</h2>
            <dl className="ns-facts">
              {FACTS.map((f) => (
                <div key={f.text} className="ns-fact-item">
                  <dt className="ns-num">
                    {f.value}
                    {f.unit && <span> {f.unit}</span>}
                  </dt>
                  <dd>
                    {f.text}
                    <cite>{f.src}</cite>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Modul */}
        <section id="cara-kerja" className="ns-sec" aria-labelledby="h-modul">
          <div className="wrap ns-split">
            <div>
              <h2 id="h-modul" className="ns-h2">Empat modul, dari belanja stok sampai sisa terakhir</h2>
              <p className="ns-muted">
                Urutannya mengikuti dapur: cegah dulu di hulu, baru salurkan di hilir. Setiap modul bisa
                dibuka langsung di prototipe.
              </p>
            </div>
            <ol className="ns-index">
              {MODULES.map((m, n) => (
                <li key={m.id}>
                  <a href={`#/app/${m.id}`} className="ns-row">
                    <span className="ns-mono ns-row-n">0{n + 1}</span>
                    <span className="ns-row-body">
                      <span className="ns-row-title">{m.name}</span>
                      <span className="ns-row-text">{m.what}</span>
                    </span>
                    <span className="ns-row-go" aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Penyaluran */}
        <section id="penyaluran" className="ns-sec ns-ink" aria-labelledby="h-jalur">
          <div className="wrap ns-split">
            <div>
              <h2 id="h-jalur" className="ns-h2">Sisa disalurkan ke jalur yang paling bernilai dulu</h2>
              <p>
                No Sisa memeriksa jenis sisa, kemasan, suhu simpan, dan kandungannya, lalu menyarankan jalur
                dari atas ke bawah. Manusia lebih dulu, kompos paling akhir.
              </p>
              <p className="ns-small">
                Harga per kg di bawah berasal dari mitra contoh di prototipe, sebagai gambaran cara kerja.
              </p>
            </div>
            <ol className="ns-paths">
              {PATHWAY_ORDER.map((id) => (
                <li key={id}>
                  <span className="ns-path-name">{PATHWAYS[id].label}</span>
                  <span className="ns-mono ns-path-price">{priceRange(id)}</span>
                  <span className="ns-path-note">{PATH_NOTES[id]}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Harga */}
        <section className="ns-sec" aria-labelledby="h-harga">
          <div className="wrap">
            <h2 id="h-harga" className="ns-h2">Rencana harga langganan</h2>
            <div className="ns-table-wrap">
              <table className="ns-table">
                <caption className="sr-only">Rencana paket langganan No Sisa</caption>
                <thead>
                  <tr>
                    <th scope="col">Paket</th>
                    <th scope="col">Harga</th>
                    <th scope="col">Cocok untuk</th>
                  </tr>
                </thead>
                <tbody>
                  {PRICING.map((p) => (
                    <tr key={p.tier}>
                      <th scope="row">{p.tier}</th>
                      <td>
                        <span className="ns-mono">{p.price}</span>
                        {p.per && <span className="ns-per">{p.per}</span>}
                      </td>
                      <td>{p.fit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="ns-small ns-muted">
              Pilot pertama direncanakan untuk 15 outlet di Badung dan Denpasar, gratis atau bersubsidi.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="ns-sec ns-paper" aria-labelledby="h-faq">
          <div className="wrap ns-split">
            <h2 id="h-faq" className="ns-h2">Pertanyaan yang sering muncul</h2>
            <div className="ns-faq">
              {FAQ.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="ns-footer">
        <div className="wrap">
          <p className="ns-footer-big" aria-hidden="true">No Sisa</p>
          <div className="ns-footer-row">
            <p>Predict better. Waste less. Prototipe untuk dapur di Badung dan Denpasar.</p>
            <ul>
              <li><a href="#/app" className="ns-link">Buka prototipe</a></li>
              <li><a href={REPO} className="ns-link" target="_blank" rel="noreferrer">Kode sumber di GitHub</a></li>
              <li><a href="/llms.txt" className="ns-link">Ringkasan untuk AI</a></li>
            </ul>
          </div>
          <p className="ns-small ns-muted">© {new Date().getFullYear()} Tim No Sisa, Universitas Brawijaya.</p>
        </div>
      </footer>
    </div>
  );
}
