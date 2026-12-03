import { useEffect, useRef, useState } from "react";
import { Check, Plus, ArrowRight } from "lucide-react";
import { SiteHeader, SiteFooter } from "./Chrome";
import RingCanvas from "../three/RingCanvas";
import { Link, useMeta } from "../lib/router";
import { PLANS } from "../lib/plans";
import { DISCREPANCY_THRESHOLD_PCT } from "../lib/circularRecovery";

const FACTS = [
  { v: "23-48", u: "juta ton", t: "pangan terbuang di Indonesia per tahun", src: "Bappenas 2021" },
  { v: "Rp213-551", u: "triliun", t: "kerugian ekonomi per tahun", src: "Bappenas 2021" },
  { v: "3.436", u: "ton/hari", t: "sampah di Bali, sekitar 65% organik", src: "SIPSN 2024" },
  { v: "29%", u: "", t: "sampah Bali yang terkelola", src: "SIPSN 2024" },
];

const STATIONS = [
  { k: "Beli", h: "Belanja sesuai prediksi, bukan kebiasaan.", p: "Stok berkurang otomatis dari setiap transaksi. No Sisa menghitung berapa hari tiap bahan bertahan dan apa yang perlu dibeli besok." },
  { k: "Masak", h: "Siapkan porsi yang benar-benar akan terjual.", p: "Prediksi porsi per menu dari pola hari yang sama empat minggu terakhir. Simpan rencana produksi, dapur memasak dari angka, bukan perasaan." },
  { k: "Jual", h: "Kasir yang tahu bahan mana yang harus habis hari ini.", p: "Menu yang memakai bahan hampir kedaluwarsa ditandai di kasir dan disarankan ke pelanggan. Bahan berisiko terjual sebelum terbuang." },
  { k: "Salurkan", h: "Yang tersisa ditimbang, lalu dijemput mitra.", p: "Sisa layak konsumsi ke bank pangan, sisa organik ke peternak maggot, biogas, atau kompos. Sebagian mitra membeli per kg." },
  { k: "Kembali", h: "Lingkaran tertutup. Tidak ada yang ke TPA.", p: "Kompos dan pakan kembali ke kebun dan peternakan pemasok. Riwayat penyaluran menjadi bukti untuk pelaporan dan audit." },
];

const MODULES = [
  { n: "01", t: "Ringkasan harian", p: "Penjualan kemarin, prediksi besok, bahan yang berisiko, dan tiga tindakan yang paling berdampak hari ini.", img: "/shots/dashboard.webp", alt: "Halaman ringkasan No Sisa dengan grafik porsi terjual dan prediksi" },
  { n: "02", t: "Stok dan belanja", p: "Pemakaian per hari, ketahanan stok dalam hari, tanggal kedaluwarsa, dan daftar belanja yang bisa dikirim ke WhatsApp pemasok.", img: "/shots/stok.webp", alt: "Tabel stok bahan dengan status dan saran beli" },
  { n: "03", t: "Prediksi dan rencana produksi", p: "Porsi per menu untuk tujuh hari dengan rentang wajar. Rencana yang disimpan dipakai untuk menghitung kerugian keesokan harinya.", img: "/shots/prediksi.webp", alt: "Grafik prediksi porsi tujuh hari dan tabel rencana produksi" },
  { n: "04", t: "Circular Recovery", p: "Catat berat sisa, pilih jalur sesuai hierarki pangan, cocokkan dengan mitra terdekat, dan pantau penjemputan sampai ditimbang ulang.", img: "/shots/sirkular.webp", alt: "Ringkasan Circular Recovery dengan status penyaluran" },
];

const FAQ = [
  { q: "Apakah No Sisa menggantikan POS yang sudah saya pakai?", a: "Bisa, karena kasir No Sisa sudah lengkap: struk, diskon, pajak, service, metode bayar, pembatalan, dan rekap kas. Kalau Anda tetap memakai POS lain, penjualannya bisa diimpor lewat CSV atau endpoint REST supaya prediksi dan analisis kerugian tetap jalan." },
  { q: "Bagaimana AI-nya bekerja tanpa data saya dikirim ke mana-mana?", a: "Prediksi porsi, saran belanja, dan menu dari bahan berisiko dihitung oleh Mesin No Sisa langsung di perangkat. Gemini hanya dipakai bila Anda mengaktifkannya, untuk ide menu yang lebih beragam dan analisis jalur sisa yang lebih rinci." },
  { q: "Apakah pembayaran pelanggan diproses di aplikasi?", a: "Tidak. Pembayaran non-tunai tetap diproses di mesin EDC atau QRIS Anda. Kasir No Sisa mencatat metode dan nominalnya sehingga rekap kas cocok dengan laci dan mutasi rekening." },
  { q: "Bagaimana mitra membayar sisa organik per kg?", a: `Berat dicatat dapur sebelum dijemput, lalu ditimbang ulang saat diterima mitra. Pembayaran memakai berat yang diterima. Selisih di atas ${DISCREPANCY_THRESHOLD_PCT}% ditandai untuk ditinjau.` },
  { q: "Kenapa ini mendesak untuk dapur di Bali?", a: "Sejak 1 April 2026 TPA Suwung tidak lagi menerima sampah organik. Dapur perlu jalur lain untuk sisa organiknya dan bukti bahwa sisa itu benar disalurkan. Riwayat penyaluran di No Sisa bisa dipakai sebagai bukti tersebut." },
  { q: "Di mana data saya disimpan?", a: "Secara bawaan di perangkat Anda. Dengan sinkron cloud, data tersimpan di server dan bisa dibuka dari beberapa perangkat dengan akun yang sama. Cadangan lengkap bisa diunduh kapan saja." },
];

const PHOTOS = [
  { src: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1100&q=75", t: "Restoran", s: "Prediksi porsi harian dan kasir dalam satu layar", h: "h-[340px] md:h-[520px]" },
  { src: "https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=900&q=75", t: "Katering", s: "Rencana produksi per pesanan besar", h: "h-[300px] md:h-[420px]" },
  { src: "https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=700&q=75", t: "Kafe dan hotel", s: "Menu harian dari bahan yang harus habis", h: "h-[260px] md:h-[340px]" },
];

function useMotion(root, loopRef, setStation) {
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      loopRef.current?.setProgress(1);
      return;
    }
    let ctx;
    let lenis;
    let tickerFn;
    let onFocus;
    const el = root.current;
    let alive = true;
    Promise.all([import("gsap"), import("gsap/ScrollTrigger"), import("gsap/SplitText"), import("lenis")]).then(([{ gsap }, { ScrollTrigger }, { SplitText }, { default: Lenis }]) => {
      if (!alive || !root.current) return;
      gsap.registerPlugin(ScrollTrigger, SplitText);
      lenis = new Lenis({ lerp: 0.12 });
      lenis.on("scroll", ScrollTrigger.update);
      tickerFn = (t) => lenis.raf(t * 1000);
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);
      root.current.classList.add("js-motion");
      // Elemen yang difokus lewat keyboard langsung ditampilkan walau belum digulir
      onFocus = (e) => {
        const el = e.target.closest?.("[data-reveal]");
        if (el) gsap.to(el, { opacity: 1, y: 0, duration: 0.3, overwrite: true });
      };
      root.current.addEventListener("focusin", onFocus);

      ctx = gsap.context(() => {
        const ease = "expo.out";
        // Hero: judul berputar masuk per baris lalu mengunci
        const split = new SplitText(".hero h1", { type: "lines", mask: "lines" });
        gsap.from(split.lines, { yPercent: 110, rotate: 3, duration: 1.3, ease, stagger: 0.08, delay: 0.1 });
        gsap.from(".hero [data-intro]", { y: 20, opacity: 0, duration: 1, ease, stagger: 0.06, delay: 0.45 });

        ScrollTrigger.batch("[data-reveal]", {
          start: "top 88%",
          onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1.1, ease, stagger: 0.07, overwrite: true }),
        });

        // Lingkaran: dipin selama lima stasiun; cincin berputar lalu menutup
        const mm = gsap.matchMedia();
        mm.add("(min-width: 1px)", () => {
          ScrollTrigger.create({
            trigger: ".loop-stage",
            start: "top top",
            end: () => `+=${window.innerHeight * 4}`,
            pin: true,
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              loopRef.current?.setProgress(self.progress);
              setStation(Math.min(STATIONS.length - 1, Math.floor(self.progress * STATIONS.length * 0.999)));
            },
          });
        });
        ScrollTrigger.refresh();
      }, root);
      if (window.location.hash) {
        const el = document.getElementById(window.location.hash.slice(1));
        if (el) lenis.scrollTo(el, { immediate: true });
      }
    });
    return () => {
      alive = false;
      ctx?.revert();
      if (tickerFn) import("gsap").then(({ gsap }) => gsap.ticker.remove(tickerFn));
      lenis?.destroy();
      el?.classList.remove("js-motion");
      if (onFocus) el?.removeEventListener("focusin", onFocus);
    };
  }, [root, loopRef, setStation]);
}

export default function Landing() {
  useMeta("No Sisa · Kasir, stok, dan prediksi porsi untuk dapur tanpa sisa", "No Sisa menghubungkan kasir, stok, dan prediksi porsi untuk restoran, kafe, dan katering, lalu menyalurkan sisa organik ke mitra pengolah. Coba gratis.");
  const root = useRef(null);
  const loop = useRef(null);
  const [station, setStation] = useState(0);
  const [reduced] = useState(() => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  useMotion(root, loop, setStation);

  useEffect(() => {
    if (window.location.hash && reduced) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [reduced]);

  return (
    <div className="site" ref={root}>
      <SiteHeader tone="dark" />
      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="site-wrap hero-grid">
            <div className="flex flex-col">
              <p data-intro className="text-[15px] font-medium text-[var(--color-leaf-100)]">Untuk restoran, kafe, dan katering di Indonesia</p>
              <h1 id="hero-title" className="display d-xxl mt-6">
                Masak secukupnya. Jual semuanya. <span className="hl">Salurkan sisanya.</span>
              </h1>
              <p data-intro className="lede mt-8 text-[var(--color-leaf-100)]">
                No Sisa menghubungkan kasir, stok, dan prediksi porsi dalam satu aplikasi, lalu mengantar sisa organik ke mitra pengolah. Kerugian bahan turun, dan tidak ada yang berakhir di TPA.
              </p>
              <div data-intro className="mt-9 flex flex-wrap gap-3">
                <Link to="/daftar" className="btn btn-gold btn-lg">
                  Mulai gratis <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
                </Link>
                <Link to="/#lingkaran" className="btn btn-lg" style={{ "--bg": "transparent", "--bd": "rgba(255,255,255,.5)", "--flood": "rgba(255,255,255,.14)" }}>
                  Lihat cara kerja
                </Link>
              </div>
              <div className="hero-ring lg:hidden">
                <RingCanvas className="absolute inset-0" />
              </div>
              <dl data-intro className="hero-facts">
                {FACTS.map((f) => (
                  <div key={f.t}>
                    <dt>
                      {f.v} {f.u && <small>{f.u}</small>}
                    </dt>
                    <dd>
                      {f.t} <cite>({f.src})</cite>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <div className="hero-ring hidden lg:block">
            <RingCanvas className="absolute inset-0" />
          </div>
        </section>

        <div className="ribbon">
          <div className="site-wrap">
            <p>
              <b>1 April 2026.</b> TPA Suwung berhenti menerima sampah organik. Dapur di Denpasar dan Badung butuh jalur penyaluran yang tercatat.{" "}
              <Link to="/#faq" className="underline underline-offset-4 decoration-1 hover:decoration-2 hover:text-[var(--brand)] transition-colors font-semibold">
                Apa artinya untuk dapur Anda
              </Link>
            </p>
          </div>
        </div>

        <section className="sec" aria-labelledby="masalah">
          <div className="site-wrap grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-end">
            <h2 id="masalah" className="display d-l" data-reveal>
              Sisa makanan dimulai jauh sebelum piring kembali ke dapur.
            </h2>
            <div data-reveal className="grid sm:grid-cols-2 gap-8 text-[17px]">
              <p>Belanja dari kebiasaan, bukan dari penjualan. Porsi disiapkan berlebih supaya aman. Bahan yang hampir kedaluwarsa baru ketahuan saat sudah layu.</p>
              <p className="muted">Semua itu tercatat sebagai biaya, tapi jarang terlihat di laporan. No Sisa membuatnya terlihat dalam rupiah per menu, per hari, lalu membantu memperbaikinya.</p>
            </div>
          </div>
        </section>

        <section id="lingkaran" className="loop" aria-labelledby="loop-title">
          {reduced ? (
            <div className="site-wrap sec loop-static relative">
              <div className="hidden lg:block absolute right-0 top-24 w-[46%] h-[640px]">
                <RingCanvas ref={loop} className="absolute inset-0" pointer={false} progress={1} />
              </div>
              <h2 id="loop-title" className="display d-l text-white max-w-[16ch] mb-16">Satu lingkaran, lima stasiun.</h2>
              {STATIONS.map((s, i) => (
                <div key={s.k} className="station">
                  <p className="font-mono text-[13px] text-[var(--gold)]">
                    {String(i + 1).padStart(2, "0")} · {s.k}
                  </p>
                  <h3 className="display d-m mt-3 max-w-[22ch]">{s.h}</h3>
                  <p className="mt-3 text-[var(--color-leaf-100)] max-w-[52ch]">{s.p}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="loop-stage">
              <div className="loop-canvas">
                <RingCanvas ref={loop} className="absolute inset-0" pointer={false} label="Cincin No Sisa berputar melewati lima stasiun lalu menutup" />
              </div>
              <div className="site-wrap loop-copy">
                <h2 id="loop-title" className="text-[15px] font-medium text-[var(--color-leaf-100)] mb-6">
                  Satu lingkaran, lima stasiun
                </h2>
                <ol className="loop-steps" aria-hidden="true">
                  {STATIONS.map((s, i) => (
                    <li key={s.k} data-on={i <= station}>
                      <i />
                    </li>
                  ))}
                </ol>
                {STATIONS.map((s, i) => (
                  <div key={s.k} className="station" data-on={i === station} aria-hidden={i !== station}>
                    <p className="font-mono text-[13px] text-[var(--gold)]">
                      {String(i + 1).padStart(2, "0")} / 05 · {s.k}
                    </p>
                    <h3 className="display d-m mt-3 max-w-[20ch]">{s.h}</h3>
                    <p className="mt-4 text-[var(--color-leaf-100)] max-w-[46ch]">{s.p}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section id="produk" className="sec" aria-labelledby="produk-title">
          <div className="site-wrap">
            <div className="flex flex-wrap items-end justify-between gap-6 mb-14">
              <h2 id="produk-title" className="display d-l max-w-[14ch]" data-reveal>
                Semua yang dapur butuhkan setiap hari.
              </h2>
              <p className="lede muted" data-reveal>
                Satu akun, satu data. Kasir mengisi stok, stok mengisi prediksi, prediksi mengisi rencana belanja dan produksi.
              </p>
            </div>
            <div className="idx">
              {MODULES.map((m) => (
                <article key={m.n} className="idx-row" data-reveal>
                  <span className="idx-n">{m.n}</span>
                  <div>
                    <h3>{m.t}</h3>
                    <p>{m.p}</p>
                  </div>
                  <figure className="idx-shot">
                    <img src={m.img} alt={m.alt} width="1440" height="900" loading="lazy" decoding="async" />
                  </figure>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="sec pos-sec" aria-labelledby="kasir-title">
          <div className="site-wrap pos-split">
            <figure className="idx-shot !rounded-[18px]" data-reveal>
              <img src="/shots/kasir.webp" alt="Kasir No Sisa: menu bertanda Habiskan stok dan keranjang pesanan" width="1440" height="900" loading="lazy" decoding="async" />
            </figure>
            <div>
              <h2 id="kasir-title" className="display d-l" data-reveal>
                Kasir yang ikut menjaga dapur.
              </h2>
              <ul className="pos-points mt-10" data-reveal>
                <li>
                  <h3>Stok terpotong dari resep</h3>
                  <p>Satu porsi nasi goreng mengurangi beras, telur, dan bumbu sesuai takaran. Tidak perlu hitung manual di akhir hari.</p>
                </li>
                <li>
                  <h3>Menu yang harus habis, ditandai</h3>
                  <p>Bahan yang kedaluwarsa besok membuat menu terkait muncul bertanda oranye, lengkap dengan saran tambahan untuk pelanggan.</p>
                </li>
                <li>
                  <h3>Porsi tersisa terlihat</h3>
                  <p>Setiap tombol menu menunjukkan berapa porsi lagi yang bisa dibuat dari stok. Menu yang bahannya habis tidak bisa terjual tanpa sengaja.</p>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="sec" aria-labelledby="who-title">
          <div className="site-wrap">
            <h2 id="who-title" className="display d-l max-w-[18ch] mb-12" data-reveal>
              Dibuat untuk dapur yang memasak setiap hari.
            </h2>
            <div className="who">
              {PHOTOS.map((p) => (
                <figure key={p.t} className={p.h} data-reveal>
                  <img src={p.src} alt="" loading="lazy" decoding="async" onError={(e) => (e.currentTarget.style.display = "none")} />
                  <figcaption>
                    <b>{p.t}</b>
                    <span>{p.s}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="sec-tight bg-[var(--color-leaf-50)]" aria-labelledby="paket-title">
          <div className="site-wrap">
            <div className="flex flex-wrap items-end justify-between gap-6 mb-12">
              <h2 id="paket-title" className="display d-l" data-reveal>
                Tiga paket, satu tujuan.
              </h2>
              <Link to="/paket" className="btn btn-ghost" data-reveal>
                Bandingkan semua fitur <ArrowRight size={17} className="btn-arrow" aria-hidden="true" />
              </Link>
            </div>
            <div className="plans" data-reveal>
              {PLANS.map((p) => (
                <article key={p.id} className="plan" data-hl={!!p.highlight}>
                  <h3>{p.name}</h3>
                  <p className="muted text-[15px]">{p.for}</p>
                  <ul className="mt-2">
                    {p.features.slice(0, 4).map((f) => (
                      <li key={f}>
                        <Check size={17} className="shrink-0 mt-0.5" style={{ color: p.highlight ? "var(--gold)" : "var(--brand)" }} aria-hidden="true" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link to={`/paket?paket=${p.id}#ajukan`} className={`btn mt-auto w-fit ${p.highlight ? "btn-gold" : "btn-ghost"}`}>
                    Ajukan {p.name}
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="sec" aria-labelledby="faq-title">
          <div className="site-wrap grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
            <h2 id="faq-title" className="display d-l" data-reveal>
              Tanya jawab
            </h2>
            <div className="faq" data-reveal>
              {FAQ.map((f) => (
                <details key={f.q}>
                  <summary>
                    {f.q}
                    <span className="pm" aria-hidden="true">
                      <Plus size={18} />
                    </span>
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="cta sec-tight" aria-labelledby="cta-title">
          <div className="site-wrap grid gap-8 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] items-end">
            <h2 id="cta-title" className="display d-xl">
              Tutup lingkarannya mulai besok pagi.
            </h2>
            <div>
              <p className="text-[17px]">Daftar dalam satu menit, pilih template dapur, dan prediksi pertama langsung muncul.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/daftar" className="btn btn-lg">
                  Mulai gratis <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
                </Link>
                <Link to="/paket#ajukan" className="btn btn-lg btn-ghost">
                  Ajukan pilot
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
