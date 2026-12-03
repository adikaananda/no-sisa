import { useEffect } from "react";
import { Check, Minus, Handshake } from "lucide-react";
import { SiteHeader, SiteFooter } from "./Chrome";
import LeadForm from "../components/LeadForm";
import { useMeta, useQuery } from "../lib/router";
import { PLANS, COMPARE, PARTNER_PROGRAM } from "../lib/plans";

export default function Packages() {
  useMeta("Paket layanan · No Sisa", "Paket Benih, Tunas, dan Rimbun untuk warung, restoran, kafe, katering, dan hotel. Ajukan pilot atau penawaran.");
  const query = useQuery();
  const pick = query.get("paket") || "tunas";
  useEffect(() => {
    if (window.location.hash) setTimeout(() => document.getElementById(window.location.hash.slice(1))?.scrollIntoView(), 60);
  }, []);
  return (
    <div className="site">
      <SiteHeader />
      <main id="main" className="pt-[140px]">
        <section className="site-wrap grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] items-end">
          <div>
            <h1 className="display d-xl max-w-[12ch]">Paket untuk setiap skala dapur.</h1>
            <p className="lede muted mt-6">Semua paket memakai aplikasi yang sama. Bedanya ada di modul yang aktif dan seberapa dekat tim kami mendampingi.</p>
          </div>
          <aside className="rounded-[18px] bg-[var(--gold)] p-7">
            <p className="font-mono text-[13px]">Program pilot</p>
            <p className="font-display text-[44px] font-bold tracking-[-0.04em] leading-none mt-3">30 hari</p>
            <p className="mt-3 text-[15px]">Semua fitur Rimbun aktif, pendampingan input menu dan resep, lalu evaluasi hasil bersama tim kami.</p>
            <a href="#ajukan" className="btn mt-5">Ajukan pilot</a>
          </aside>
        </section>

        <section className="site-wrap mt-16">
          <div className="plans">
            {PLANS.map((p) => (
              <article key={p.id} className="plan" data-hl={!!p.highlight}>
                <h2 className="font-display text-[40px] font-bold tracking-[-0.035em] leading-none">{p.name}</h2>
                <p className="muted text-[15px]">{p.for}</p>
                <p className="text-[15px] font-semibold">{p.price || "Harga diumumkan saat peluncuran"}</p>
                <ul className="mt-2">
                  {p.features.map((f) => (
                    <li key={f}>
                      <Check size={17} className="shrink-0 mt-0.5" style={{ color: p.highlight ? "var(--gold)" : "var(--brand)" }} aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
                <a href={`?paket=${p.id}#ajukan`} className={`btn mt-auto w-fit ${p.highlight ? "btn-gold" : "btn-ghost"}`}>
                  Ajukan {p.name}
                </a>
              </article>
            ))}
          </div>
        </section>

        <section className="site-wrap mt-24" aria-labelledby="banding">
          <h2 id="banding" className="display d-m mb-6">
            Perbandingan fitur
          </h2>
          <div className="overflow-x-auto rounded-[18px] border border-[var(--line-strong)]">
            <table className="table min-w-[620px] text-[15px]">
              <thead>
                <tr>
                  <th className="!bg-white">Fitur</th>
                  {PLANS.map((p) => (
                    <th key={p.id} className="text-center !bg-white !text-[14px] !text-[var(--ink)]">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([f, ...v]) => (
                  <tr key={f}>
                    <td>{f}</td>
                    {v.map((x, i) => (
                      <td key={i} className="text-center">
                        {x ? <Check size={18} className="inline text-[var(--brand)]" aria-label="Termasuk" /> : <Minus size={18} className="inline text-[#a9b6ad]" aria-label="Tidak termasuk" />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="site-wrap mt-24">
          <div className="rounded-[18px] bg-[var(--color-leaf-100)] p-8 md:p-10 grid gap-6 md:grid-cols-[auto_1fr_auto] items-center">
            <span className="w-14 h-14 rounded-full bg-[var(--brand)] text-white grid place-items-center">
              <Handshake size={24} />
            </span>
            <div>
              <h2 className="font-display text-[26px] font-bold tracking-[-0.02em]">{PARTNER_PROGRAM.name}</h2>
              <p className="muted mt-1">{PARTNER_PROGRAM.for}. {PARTNER_PROGRAM.features.join(". ")}.</p>
            </div>
            <a href="?paket=mitra#ajukan" className="btn">
              Daftar sebagai mitra
            </a>
          </div>
        </section>

        <section id="ajukan" className="mt-24 bg-[var(--brand)] text-white sec-tight scroll-mt-20">
          <div className="site-wrap grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div>
              <h2 className="display d-l">Ajukan pilot atau penawaran.</h2>
              <p className="mt-6 text-[var(--color-leaf-100)] max-w-[40ch]">
                Pilot berjalan 30 hari dengan semua fitur Rimbun aktif. Tim kami membantu memasukkan menu dan resep, lalu meninjau hasilnya bersama Anda di akhir periode.
              </p>
            </div>
            <div className="text-[var(--ink)] [&_.field>span]:text-white">
              <LeadForm key={pick} plan={pick} dark />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
