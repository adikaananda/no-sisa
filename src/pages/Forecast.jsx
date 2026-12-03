import { useEffect, useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, ErrorBar } from "recharts";
import { TrendingUp, Printer, Save } from "lucide-react";
import { Button, Card, Chip, Empty, Field, PageHead, useToast } from "../components/ui";
import { useInventory, useMenus, useOrders, useStored, itemMap } from "../lib/data";
import { forecastDays, backtestAccuracy } from "../lib/forecast";
import { productionPlanFor } from "../lib/salesIntegration";
import { setJSON, KEYS } from "../lib/storage";
import { fmtNum, fmtDay, isoDate, addDays } from "../lib/format";

export default function Forecast() {
  const orders = useOrders();
  const menus = useMenus();
  const inventory = useInventory();
  const plans = useStored(KEYS.PROD_PLANS, {});
  const toast = useToast();
  const [date, setDate] = useState(isoDate(addDays(new Date(), 1)));

  const fc = useMemo(() => forecastDays(orders, menus, { start: addDays(new Date(), 1), days: 7 }), [orders, menus]);
  const accuracy = useMemo(() => backtestAccuracy(orders, menus), [orders, menus]);
  const dayFc = useMemo(() => forecastDays(orders, menus, { start: new Date(`${date}T00:00:00`), days: 1 })[0], [orders, menus, date]);
  const saved = plans[date];
  const [draft, setDraft] = useState({});

  useEffect(() => {
    const { plan } = productionPlanFor(date, { plans, orders, menus });
    setDraft(plan);
  }, [date, plans, orders, menus]);

  const inv = itemMap(inventory);
  const need = {};
  for (const m of menus) {
    const n = Number(draft[m.id] || 0);
    for (const r of m.recipe || []) need[r.itemId] = (need[r.itemId] || 0) + r.qty * n;
  }
  const needRows = Object.entries(need)
    .map(([id, q]) => ({ it: inv[id], q }))
    .filter((x) => x.it && x.q > 0)
    .map((x) => ({ ...x, short: Math.max(0, x.q - x.it.qty) }))
    .sort((a, b) => b.short - a.short || a.it.name.localeCompare(b.it.name));
  const chart = fc.map((d) => ({ label: fmtDay(d.date), total: d.total, err: [d.total - d.lo, d.hi - d.total] }));
  const week = fc.reduce((s, d) => s + d.total, 0);
  const busiest = fc.slice().sort((a, b) => b.total - a.total)[0];
  const hasData = fc.some((d) => d.has);

  function save() {
    const clean = Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, Math.max(0, Math.round(Number(v) || 0))]));
    setJSON(KEYS.PROD_PLANS, { ...plans, [date]: clean });
    toast(`Rencana produksi ${fmtDay(date, { weekday: "long", day: "numeric", month: "long" })} disimpan.`);
  }

  if (!hasData)
    return (
      <div>
        <PageHead title="Prediksi" desc="Perkiraan porsi per menu untuk 7 hari ke depan." />
        <Card>
          <Empty icon={TrendingUp} title="Prediksi butuh riwayat penjualan" action={<Button to="/app/kasir">Buka kasir</Button>}>
            Prediksi mulai berjalan setelah ada transaksi. Semakin banyak hari yang tercatat, semakin sempit rentangnya. Penjualan dari POS lain bisa diimpor di Pengaturan.
          </Empty>
        </Card>
      </div>
    );

  return (
    <div className="space-y-6">
      <PageHead title="Prediksi" desc="Perkiraan porsi dari pola hari yang sama 4 minggu terakhir dan tren 7 hari terakhir. Simpan rencana produksi supaya kerugian bisa dihitung." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <p className="stat-label">Akurasi 7 hari terakhir</p>
          <p className="stat-value mt-2">{accuracy !== null ? `${accuracy}%` : "-"}</p>
          <p className="text-[13px] muted mt-2">prediksi dibanding penjualan nyata</p>
        </Card>
        <Card>
          <p className="stat-label">Besok</p>
          <p className="stat-value mt-2">
            {fc[0].total}
            <span className="stat-unit"> porsi</span>
          </p>
          <p className="text-[13px] muted mt-2">
            rentang {fc[0].lo} sampai {fc[0].hi}
          </p>
        </Card>
        <Card>
          <p className="stat-label">7 hari ke depan</p>
          <p className="stat-value mt-2">
            {fmtNum(week)}
            <span className="stat-unit"> porsi</span>
          </p>
          <p className="text-[13px] muted mt-2">rata-rata {Math.round(week / 7)} per hari</p>
        </Card>
        <Card>
          <p className="stat-label">Hari tersibuk</p>
          <p className="stat-value mt-2">{fmtDay(busiest.date, { weekday: "long" })}</p>
          <p className="text-[13px] muted mt-2">{busiest.total} porsi diperkirakan</p>
        </Card>
      </div>

      <Card>
        <h2 className="h2">Porsi per hari</h2>
        <div className="h-[260px] mt-4 -ml-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#e6eee5" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#4c5c53", fontSize: 12 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: "#4c5c53", fontSize: 12 }} width={40} />
              <Tooltip cursor={{ fill: "rgba(76,175,80,0.08)" }} contentStyle={{ borderRadius: 12, border: "1px solid rgba(15,51,32,.12)", fontSize: 13 }} formatter={(v, n) => (n === "total" ? [`${v} porsi`, "Prediksi"] : null)} />
              <Bar dataKey="total" fill="#4caf50" radius={[8, 8, 0, 0]} maxBarSize={48}>
                <ErrorBar dataKey="err" width={8} stroke="#0f3320" strokeWidth={1.5} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-[12.5px] muted mt-2">Garis hitam menunjukkan rentang wajar (satu simpangan baku).</p>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-start">
        <Card className="print-area">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="h2">Rencana produksi</h2>
              <p className="text-[13px] muted mt-1">{saved ? "Tersimpan. Ubah lalu simpan ulang bila perlu." : "Belum disimpan. Angka awal diambil dari prediksi."}</p>
            </div>
            <Field label="Tanggal" className="w-[170px]">
              <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
          </div>
          <div className="overflow-x-auto mt-4 -mx-5 sm:-mx-6">
            <table className="table min-w-[520px]">
              <thead>
                <tr>
                  <th>Menu</th>
                  <th className="num">Prediksi</th>
                  <th className="num">Rentang</th>
                  <th className="num">Disiapkan</th>
                </tr>
              </thead>
              <tbody>
                {menus
                  .filter((m) => m.active !== false)
                  .map((m) => {
                    const f = dayFc?.perMenu[m.id];
                    return (
                      <tr key={m.id}>
                        <td className="font-medium">{m.name}</td>
                        <td className="num">{f ? Math.round(f.point) : "-"}</td>
                        <td className="num muted">{f ? `${Math.round(f.lo)} sampai ${Math.round(f.hi)}` : "-"}</td>
                        <td className="num">
                          <label>
                            <span className="sr-only">Porsi {m.name} disiapkan</span>
                            <input className="input !w-[90px] !min-h-[36px] text-right font-mono" type="number" min="0" value={draft[m.id] ?? ""} onChange={(e) => setDraft({ ...draft, [m.id]: e.target.value })} />
                          </label>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-2 justify-end mt-4">
            <Button variant="ghost" icon={Printer} onClick={() => window.print()}>
              Cetak untuk dapur
            </Button>
            <Button icon={Save} onClick={save}>
              Simpan rencana
            </Button>
          </div>
        </Card>
        <Card>
          <h2 className="h2">Bahan yang dibutuhkan</h2>
          <p className="text-[13px] muted mt-1">Dari rencana di samping dikali resep.</p>
          <ul className="mt-4 divide-y divide-[var(--line)]">
            {needRows.map(({ it, q, short }) => (
              <li key={it.id} className="py-2.5 flex items-center gap-3 text-[14px]">
                <span className="flex-1 truncate">{it.name}</span>
                <span className="font-mono text-[13px]">
                  {fmtNum(q, 2)} {it.unit}
                </span>
                {short > 0 ? <Chip tone="danger">kurang {fmtNum(short, 2)}</Chip> : <Chip>cukup</Chip>}
              </li>
            ))}
            {!needRows.length && <li className="py-6 text-center muted">Isi porsi yang disiapkan.</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
