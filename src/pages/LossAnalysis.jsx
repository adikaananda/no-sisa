import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, LineChart, Line } from "recharts";
import { Wallet, Download } from "lucide-react";
import { Button, Card, Chip, Empty, Field, Notice, PageHead } from "../components/ui";
import { useInventory, useMenus, useOrders, useStored } from "../lib/data";
import { computeLoss } from "../lib/salesIntegration";
import { KEYS } from "../lib/storage";
import { fmtRp, fmtRpShort, fmtDay, isoDate, addDays, downloadFile, toCSV } from "../lib/format";

export default function LossAnalysis() {
  const orders = useOrders();
  const menus = useMenus();
  const inventory = useInventory();
  const plans = useStored(KEYS.PROD_PLANS, {});
  const [date, setDate] = useState(isoDate(addDays(new Date(), -1)));

  const r = useMemo(() => computeLoss({ date, orders, menus, inventory, plans }), [date, orders, menus, inventory, plans]);
  const trend = useMemo(() => {
    const out = [];
    for (let k = 14; k >= 1; k--) {
      const d = isoDate(addDays(new Date(), -k));
      const x = computeLoss({ date: d, orders, menus, inventory, plans });
      out.push({ label: fmtDay(d, { day: "numeric", month: "short" }), loss: x.totalLoss });
    }
    return out;
  }, [orders, menus, inventory, plans]);
  const total14 = trend.reduce((s, x) => s + x.loss, 0);

  if (!orders.length)
    return (
      <div>
        <PageHead title="Analisis kerugian" desc="Porsi yang disiapkan dibanding yang terjual, dihitung dalam rupiah dari biaya bahan." />
        <Card>
          <Empty icon={Wallet} title="Belum ada penjualan untuk dianalisis" action={<Button to="/app/kasir">Buka kasir</Button>}>
            Analisis membandingkan rencana produksi dengan penjualan di kasir. Mulai catat transaksi untuk melihat kerugian per menu.
          </Empty>
        </Card>
      </div>
    );

  return (
    <div className="space-y-6">
      <PageHead
        title="Analisis kerugian"
        desc="Porsi yang disiapkan dibanding yang terjual. Kerugian dihitung dari biaya bahan per porsi sesuai resep."
        actions={
          <>
            <Field label="Tanggal" className="w-[170px]">
              <input className="input" type="date" value={date} max={isoDate()} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Button
              variant="ghost"
              icon={Download}
              className="self-end"
              onClick={() => downloadFile(`kerugian-${date}.csv`, toCSV(r.perMenu.map((m) => ({ menu: m.menu, disiapkan: m.prepared, terjual: m.sold, selisih_persen: m.deviationPct, biaya_per_porsi: m.unitCost, kerugian: m.loss, penyebab: m.cause }))))}
            >
              Ekspor
            </Button>
          </>
        }
      />
      {!r.planSaved && <Notice tone="warn">Rencana produksi tanggal ini tidak disimpan, jadi angka &quot;disiapkan&quot; memakai prediksi. Simpan rencana harian di halaman Prediksi agar hasil lebih tepat.</Notice>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <p className="stat-label">Kerugian bahan</p>
          <p className="stat-value mt-2" style={{ color: r.totalLoss ? "#b45c00" : undefined }}>
            {fmtRp(r.totalLoss)}
          </p>
          <p className="text-[13px] muted mt-2">{fmtDay(date, { weekday: "long", day: "numeric", month: "long" })}</p>
        </Card>
        <Card>
          <p className="stat-label">Porsi berlebih</p>
          <p className="stat-value mt-2">{r.perMenu.reduce((s, m) => s + m.excess, 0)}</p>
          <p className="text-[13px] muted mt-2">
            dari {r.totalPrepared} disiapkan, {r.totalSold} terjual
          </p>
        </Card>
        <Card>
          <p className="stat-label">Ketepatan rencana</p>
          <p className="stat-value mt-2">{r.accuracy !== null ? `${r.accuracy}%` : "-"}</p>
          <p className="text-[13px] muted mt-2">100% berarti tidak ada selisih</p>
        </Card>
        <Card>
          <p className="stat-label">14 hari terakhir</p>
          <p className="stat-value mt-2">{fmtRpShort(total14)}</p>
          <p className="text-[13px] muted mt-2">sekitar {fmtRpShort((total14 / 14) * 30)} per bulan bila dibiarkan</p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <h2 className="h2">Disiapkan dan terjual</h2>
          <div className="h-[300px] mt-4 -ml-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={r.perMenu} layout="vertical" margin={{ left: 8, right: 12 }}>
                <CartesianGrid horizontal={false} stroke="#e6eee5" />
                <XAxis type="number" tickLine={false} axisLine={false} tick={{ fill: "#4c5c53", fontSize: 12 }} />
                <YAxis type="category" dataKey="menu" width={130} tickLine={false} axisLine={false} tick={{ fill: "#0f3320", fontSize: 12 }} />
                <Tooltip cursor={{ fill: "rgba(76,175,80,0.08)" }} contentStyle={{ borderRadius: 12, border: "1px solid rgba(15,51,32,.12)", fontSize: 13 }} />
                <Bar dataKey="prepared" name="Disiapkan" fill="#ffd166" radius={[0, 6, 6, 0]} barSize={10} />
                <Bar dataKey="sold" name="Terjual" fill="#1e5e3a" radius={[0, 6, 6, 0]} barSize={10} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h2 className="h2">Kerugian harian</h2>
          <div className="h-[300px] mt-4 -ml-3">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 10, right: 12 }}>
                <CartesianGrid vertical={false} stroke="#e6eee5" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#4c5c53", fontSize: 12 }} minTickGap={16} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "#4c5c53", fontSize: 12 }} width={56} tickFormatter={(v) => fmtRpShort(v).replace("Rp", "")} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid rgba(15,51,32,.12)", fontSize: 13 }} formatter={(v) => [fmtRp(v), "Kerugian"]} />
                <Line dataKey="loss" stroke="#ff8a00" strokeWidth={2.5} dot={{ r: 3, fill: "#ff8a00" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card pad={false} className="overflow-x-auto">
        <table className="table min-w-[760px]">
          <thead>
            <tr>
              <th>Menu</th>
              <th className="num">Disiapkan</th>
              <th className="num">Terjual</th>
              <th className="num">Selisih</th>
              <th className="num">Biaya/porsi</th>
              <th className="num">Kerugian</th>
              <th>Penyebab</th>
            </tr>
          </thead>
          <tbody>
            {r.perMenu
              .slice()
              .sort((a, b) => b.loss - a.loss)
              .map((m) => (
                <tr key={m.menuId}>
                  <td className="font-medium">{m.menu}</td>
                  <td className="num">{m.prepared}</td>
                  <td className="num">{m.sold}</td>
                  <td className="num" style={{ color: m.deviationPct <= -10 ? "#b45c00" : m.deviationPct >= 10 ? "var(--brand)" : undefined }}>
                    {m.deviationPct > 0 ? "+" : ""}
                    {m.deviationPct}%
                  </td>
                  <td className="num">{fmtRp(m.unitCost)}</td>
                  <td className="num font-semibold">{m.loss ? fmtRp(m.loss) : "-"}</td>
                  <td>
                    <Chip tone={m.cause === "Produksi berlebih" ? "amber" : m.cause === "Sesuai rencana" ? "leaf" : "gold"}>{m.cause}</Chip>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </Card>
      {r.worst?.loss > 0 && (
        <Notice>
          <b>{r.worst.menu}</b> menyumbang kerugian terbesar ({fmtRp(r.worst.loss)}). Kurangi persiapan sekitar {r.worst.excess} porsi pada hari yang sama minggu depan, atau sisihkan bahan mentahnya untuk menu lain.
        </Notice>
      )}
    </div>
  );
}
