import { useMemo, useState } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from "recharts";
import { Download, Printer, BarChart3 } from "lucide-react";
import { Button, Card, Empty, PageHead, Tabs, Bar } from "../components/ui";
import { useInventory, useMenus, useOrders, useStored, itemMap, recipeCost, PAY_METHODS } from "../lib/data";
import { KEYS } from "../lib/storage";
import { computeCircularStats } from "../lib/circularRecovery";
import { fmtRp, fmtRpShort, fmtNum, fmtDay, isoDate, addDays, downloadFile, toCSV, fmtDateTime } from "../lib/format";

export default function Reports() {
  const orders = useOrders();
  const menus = useMenus();
  const inventory = useInventory();
  const records = useStored(KEYS.CR_RECORDS, []);
  const pickups = useStored(KEYS.CR_PICKUPS, []);
  const [days, setDays] = useState("30");

  const r = useMemo(() => {
    const n = Number(days);
    const from = isoDate(addDays(new Date(), -(n - 1)));
    const inRange = orders.filter((o) => o.status === "paid" && isoDate(o.at) >= from);
    const inv = itemMap(inventory);
    const byDay = {};
    for (let k = n - 1; k >= 0; k--) byDay[isoDate(addDays(new Date(), -k))] = 0;
    const byMenu = {};
    const byMethod = {};
    let cost = 0;
    for (const o of inRange) {
      byDay[isoDate(o.at)] = (byDay[isoDate(o.at)] || 0) + o.total;
      byMethod[o.method] = (byMethod[o.method] || 0) + o.total;
      for (const l of o.lines) {
        const m = menus.find((x) => x.id === l.menuId);
        const c = m ? recipeCost(m, inv) : 0;
        cost += c * l.qty;
        const e = (byMenu[l.name] = byMenu[l.name] || { name: l.name, qty: 0, revenue: 0, cost: 0 });
        e.qty += l.qty;
        e.revenue += l.qty * l.price;
        e.cost += l.qty * c;
      }
    }
    const revenue = inRange.reduce((s, o) => s + o.total, 0);
    const from2 = isoDate(addDays(new Date(), -(2 * n - 1)));
    const prev = orders.filter((o) => o.status === "paid" && isoDate(o.at) >= from2 && isoDate(o.at) < from).reduce((s, o) => s + o.total, 0);
    return {
      inRange,
      revenue,
      prev,
      count: inRange.length,
      avg: inRange.length ? revenue / inRange.length : 0,
      foodCostPct: revenue ? (cost / revenue) * 100 : 0,
      series: Object.entries(byDay).map(([d, v]) => ({ label: fmtDay(d, { day: "numeric", month: "short" }), v })),
      menus: Object.values(byMenu).sort((a, b) => b.revenue - a.revenue),
      methods: Object.entries(byMethod).sort((a, b) => b[1] - a[1]),
    };
  }, [orders, menus, inventory, days]);
  const circ = useMemo(() => computeCircularStats(records, pickups), [records, pickups]);
  const growth = r.prev ? Math.round(((r.revenue - r.prev) / r.prev) * 100) : null;

  function exportOrders() {
    downloadFile(
      `transaksi-${days}hari-${isoDate()}.csv`,
      toCSV(r.inRange.map((o) => ({ nomor: o.no, waktu: fmtDateTime(o.at), isi: o.lines.map((l) => `${l.qty}x ${l.name}`).join("; "), subtotal: o.subtotal, diskon: o.discount, service: o.service, pajak: o.tax, total: o.total, metode: o.method, kasir: o.cashier, sumber: o.source })))
    );
  }

  if (!orders.length)
    return (
      <div>
        <PageHead title="Laporan" desc="Omzet, food cost, menu terlaris, dan sisa yang tersalurkan." />
        <Card>
          <Empty icon={BarChart3} title="Belum ada transaksi" action={<Button to="/app/kasir">Buka kasir</Button>}>
            Laporan terisi otomatis dari transaksi kasir dan penjualan yang diimpor.
          </Empty>
        </Card>
      </div>
    );

  return (
    <div className="space-y-6 print-area">
      <PageHead
        title="Laporan"
        desc="Omzet, food cost, menu terlaris, dan sisa yang tersalurkan dalam satu tempat."
        actions={
          <>
            <Tabs label="Periode" value={days} onChange={setDays} options={[{ id: "7", label: "7 hari" }, { id: "30", label: "30 hari" }, { id: "90", label: "90 hari" }]} />
            <Button variant="ghost" icon={Download} onClick={exportOrders}>
              Ekspor transaksi
            </Button>
            <Button variant="ghost" icon={Printer} onClick={() => window.print()}>
              Cetak
            </Button>
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <p className="stat-label">Omzet</p>
          <p className="stat-value mt-2">{fmtRpShort(r.revenue)}</p>
          <p className="text-[13px] muted mt-2">
            {growth !== null ? (
              <span className={growth >= 0 ? "text-[var(--brand)] font-semibold" : "text-[var(--danger)] font-semibold"}>
                {growth >= 0 ? "+" : ""}
                {growth}% dari periode sebelumnya
              </span>
            ) : (
              "periode sebelumnya belum ada data"
            )}
          </p>
        </Card>
        <Card>
          <p className="stat-label">Transaksi</p>
          <p className="stat-value mt-2">{fmtNum(r.count)}</p>
          <p className="text-[13px] muted mt-2">rata-rata {fmtRp(r.avg)}</p>
        </Card>
        <Card>
          <p className="stat-label">Food cost</p>
          <p className="stat-value mt-2" style={{ color: r.foodCostPct > 40 ? "#b45c00" : undefined }}>
            {fmtNum(r.foodCostPct, 1)}%
          </p>
          <p className="text-[13px] muted mt-2">dari resep dan harga beli bahan</p>
        </Card>
        <Card>
          <p className="stat-label">Sisa tersalurkan</p>
          <p className="stat-value mt-2">
            {fmtNum(circ.receivedKg, 1)}
            <span className="stat-unit"> kg</span>
          </p>
          <p className="text-[13px] muted mt-2">{fmtRp(circ.incomePaid)} dibayar mitra</p>
        </Card>
      </div>

      <Card>
        <h2 className="h2">Omzet harian</h2>
        <div className="h-[260px] mt-4 -ml-3">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={r.series} margin={{ top: 10, right: 12 }}>
              <defs>
                <linearGradient id="omzet" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#4caf50" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#4caf50" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#e6eee5" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#4c5c53", fontSize: 12 }} minTickGap={20} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: "#4c5c53", fontSize: 12 }} width={56} tickFormatter={(v) => fmtRpShort(v).replace("Rp", "")} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid rgba(15,51,32,.12)", fontSize: 13 }} formatter={(v) => [fmtRp(v), "Omzet"]} />
              <Area dataKey="v" stroke="#1e5e3a" strokeWidth={2.2} fill="url(#omzet)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card pad={false} className="overflow-x-auto">
          <div className="p-5 sm:p-6 pb-0 sm:pb-0">
            <h2 className="h2">Kinerja menu</h2>
          </div>
          <table className="table min-w-[560px] mt-3">
            <thead>
              <tr>
                <th>Menu</th>
                <th className="num">Terjual</th>
                <th className="num">Omzet</th>
                <th className="num">Margin kotor</th>
              </tr>
            </thead>
            <tbody>
              {r.menus.map((m) => (
                <tr key={m.name}>
                  <td className="font-medium">{m.name}</td>
                  <td className="num">{fmtNum(m.qty)}</td>
                  <td className="num">{fmtRp(m.revenue)}</td>
                  <td className="num">{m.revenue ? `${Math.round(((m.revenue - m.cost) / m.revenue) * 100)}%` : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card>
          <h2 className="h2">Metode pembayaran</h2>
          <ul className="mt-4 grid gap-4">
            {r.methods.map(([m, v]) => (
              <li key={m}>
                <div className="flex justify-between text-[14px] mb-1.5">
                  <span>{PAY_METHODS.find((x) => x.id === m)?.label || (m === "impor" ? "Impor POS lain" : m)}</span>
                  <span className="font-mono text-[13px]">{fmtRp(v)}</span>
                </div>
                <Bar value={(v / r.revenue) * 100} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
