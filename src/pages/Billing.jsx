import { Check, Minus } from "lucide-react";
import { Card, Chip, PageHead } from "../components/ui";
import LeadForm from "../components/LeadForm";
import { useStored, useProfile } from "../lib/data";
import { useAuth } from "../lib/auth";
import { KEYS } from "../lib/storage";
import { PLANS, COMPARE } from "../lib/plans";
import { fmtDay, isoDate } from "../lib/format";

export default function Billing() {
  const plan = useStored(KEYS.PLAN, { id: "tunas", status: "pilot" });
  const profile = useProfile();
  const { session } = useAuth();
  const current = PLANS.find((p) => p.id === plan.id) || PLANS[1];

  return (
    <div className="space-y-6">
      <PageHead title="Paket layanan" desc="Pilih paket yang sesuai skala dapur. Tagihan dan pembayaran diurus langsung oleh tim kami." />
      <Card className="!bg-[var(--brand)] !text-white !border-transparent">
        <div className="flex flex-wrap items-center gap-3">
          <Chip tone="gold">{plan.status === "pilot" ? "Program pilot" : "Aktif"}</Chip>
          {plan.since && <span className="text-[13px] text-[var(--color-leaf-100)]">sejak {fmtDay(isoDate(plan.since), { day: "numeric", month: "long", year: "numeric" })}</span>}
        </div>
        <p className="mt-4 font-display text-[34px] font-bold tracking-[-0.03em] leading-none">Paket {plan.status === "pilot" ? "Rimbun (pilot)" : current.name}</p>
        <p className="mt-3 max-w-[60ch] text-[var(--color-leaf-100)]">
          {plan.status === "pilot"
            ? "Selama program pilot, semua fitur terbuka tanpa biaya. Di akhir pilot, tim kami membantu memilih paket berdasarkan pemakaian nyata dapur Anda."
            : current.for}
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {PLANS.map((p) => (
          <Card key={p.id} className={p.highlight ? "!border-[var(--brand)] ring-1 ring-[var(--brand)]" : ""}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[24px] font-bold tracking-[-0.02em]">{p.name}</h2>
              {p.highlight && <Chip tone="forest">Paling banyak dipilih</Chip>}
            </div>
            <p className="text-[14px] muted mt-1">{p.for}</p>
            <p className="mt-4 text-[14px] font-semibold">{p.price || "Harga diumumkan saat peluncuran"}</p>
            <ul className="mt-4 grid gap-2 text-[14px]">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check size={16} className="text-[var(--brand)] shrink-0 mt-0.5" />
                  {f}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <Card pad={false} className="overflow-x-auto">
        <table className="table min-w-[620px]">
          <caption className="sr-only">Perbandingan fitur paket</caption>
          <thead>
            <tr>
              <th>Fitur</th>
              {PLANS.map((p) => (
                <th key={p.id} className="text-center">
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
                    {x ? <Check size={17} className="inline text-[var(--brand)]" aria-label="Termasuk" /> : <Minus size={17} className="inline text-[#b8c4bc]" aria-label="Tidak termasuk" />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card>
        <h2 className="h2">Ajukan paket atau perpanjangan</h2>
        <p className="text-[14px] muted mt-1 mb-5">Tim kami menyiapkan penawaran dan tagihan sesuai jumlah outlet. Tidak ada pembayaran yang diproses di aplikasi.</p>
        <LeadForm initial={{ name: session?.name || "", business: profile.business, email: session?.email || "", phone: profile.phone, city: profile.city, outlets: profile.outlets }} plan={plan.id === "tunas" ? "tunas" : plan.id} />
      </Card>
    </div>
  );
}
