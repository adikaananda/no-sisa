import { useMemo } from "react";
import { ComposedChart, Bar, Area, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from "recharts";
import { ScanLine, Recycle, ArrowUpRight, AlertTriangle, Info, CircleCheck, Clock } from "lucide-react";
import { Button, Card, Chip, Empty } from "../components/ui";
import { Link } from "../lib/router";
import { useAuth } from "../lib/auth";
import { useInventory, useMenus, useOrders, useProfile, useStored } from "../lib/data";
import { useOutlook } from "../lib/alerts";
import { dailySales, dailyRevenue, dailyBrief, backtestAccuracy } from "../lib/forecast";
import { KEYS } from "../lib/storage";
import { computeCircularStats } from "../lib/circularRecovery";
import { fmtRp, fmtRpShort, fmtNum, isoDate, addDays, fmtDay, greeting } from "../lib/format";

const TONE_ICON = { warn: AlertTriangle, danger: AlertTriangle, info: Info, ok: CircleCheck };
const TONE_CLS = { warn: "text-[#9a4f00] bg-[#fff1df]", danger: "text-[var(--danger)] bg-[var(--danger-bg)]", info: "text-[var(--brand)] bg-[var(--color-leaf-100)]", ok: "text-[var(--brand)] bg-[var(--color-leaf-100)]" };

export default function Dashboard() {
  const { session } = useAuth();
  const profile = useProfile();
  const orders = useOrders();
  const menus = useMenus();
  const inventory = useInventory();
  const outlook = useOutlook();
  const records = useStored(KEYS.CR_RECORDS, []);
  const pickups = useStored(KEYS.CR_PICKUPS, []);

  const data = useMemo(() => {
    const today = isoDate();
    const rev = dailyRevenue(orders);
    const sales = dailySales(orders);
    const lastWeek = isoDate(addDays(new Date(), -7));
    const portions = (d) => Object.values(sales[d] || {}).reduce((a, b) => a + b, 0);
    const series = [];
    for (let k = 13; k >= 0; k--) {
      const d = isoDate(addDays(new Date(), -k));
      series.push({ d, label: fmtDay(d, { day: "numeric", month: "short" }), aktual: portions(d) || (k === 0 ? portions(d) : null) });
    }
    outlook.forecast.slice(1).forEach((f) => series.push({ d: f.date, label: fmtDay(f.date, { day: "numeric", month: "short" }), prediksi: f.has ? f.total : null, band: f.has ? [f.lo, f.hi] : null }));
    // sambungkan garis prediksi dengan hari ini
    const todayRow = series.find((x) => x.d === today);
    if (todayRow && outlook.forecast[0]?.has) todayRow.prediksi = outlook.forecast[0].total;
    const risky = outlook.items.filter((i) => i.surplus > 0).sort((a, b) => (a.toExpiry ?? 99) - (b.toExpiry ?? 99));
    const top = {};
    for (let k = 0; k < 7; k++) {
      const d = isoDate(addDays(new Date(), -k));
      for (const [id, q] of Object.entries(sales[d] || {})) top[id] = (top[id] || 0) + q;
    }
    const topMenus = Object.entries(top)
      .map(([id, q]) => ({ m: menus.find((x) => x.id === id), q }))
      .filter((x) => x.m)
      .sort((a, b) => b.q - a.q)
      .slice(0, 5);
    return {
      today: rev[today] || { revenue: 0, count: 0 },
      lastWeek: rev[lastWeek] || { revenue: 0, count: 0 },
      series,
      risky,
      riskyValue: risky.reduce((s, i) => s + i.surplusValue, 0),
      tomorrow: outlook.forecast[1],
      accuracy: backtestAccuracy(orders, menus),
      topMenus,
      brief: dailyBrief({ outlook, menus, orders }),
      circ: computeCircularStats(records, pickups),
    };
  }, [orders, menus, outlook, records, pickups]);

  const change = data.lastWeek.revenue ? Math.round(((data.today.revenue - data.lastWeek.revenue) / data.lastWeek.revenue) * 100) : null;
  const first = (session?.name || "").split(" ")[0];
  const empty = !inventory.length && !menus.length;

  return (
    <div className="space-y-6">
      <div className="page-head">
        <div>
          <p className="text-[13px] font-semibold muted">{new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
          <h1 className="mt-1">
            {greeting()}, {first}.
          </h1>
          <p>{profile.business ? `Ini keadaan ${profile.business} hari ini.` : "Ini keadaan dapur Anda hari ini."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" to="/app/sirkular/catat" icon={Recycle}>
            Catat sisa
          </Button>
          <Button to="/app/kasir" icon={ScanLine} arrow>
            Buka kasir
          </Button>
        </div>
      </div>

      {empty && (
        <Card>
          <Empty
            title="Dapur Anda masih kosong"
            action={
              <>
                <Button to="/app/stok?new=1">Tambah bahan pertama</Button>
                <Button variant="ghost" to="/app/pengaturan?tab=data">
                  Pakai template
                </Button>
              </>
            }
          >
            Masukkan bahan dan menu beserta resepnya. Setelah itu kasir memotong stok otomatis dan prediksi mulai belajar dari penjualan.
          </Empty>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <p className="stat-label">Penjualan hari ini</p>
          <p className="stat-value mt-2">{fmtRpShort(data.today.revenue)}</p>
          <p className="mt-3 text-[13px] muted">
            {data.today.count ? `${data.today.count} transaksi` : "Belum ada transaksi hari ini"}
            {change !== null && data.today.count > 0 && (
              <span className={`ml-2 font-semibold ${change >= 0 ? "text-[var(--brand)]" : "text-[var(--danger)]"}`}>
                {change >= 0 ? "+" : ""}
                {change}% dari {fmtDay(isoDate(addDays(new Date(), -7)), { weekday: "long" })} lalu
              </span>
            )}
          </p>
        </Card>
        <Card>
          <p className="stat-label">Prediksi porsi besok</p>
          <p className="stat-value mt-2">
            {data.tomorrow?.has ? fmtNum(data.tomorrow.total) : "Belum ada"}
            {data.tomorrow?.has && <span className="stat-unit"> porsi</span>}
          </p>
          <p className="mt-3 text-[13px] muted">
            {data.tomorrow?.has ? `Rentang ${data.tomorrow.lo} sampai ${data.tomorrow.hi}` : "Butuh riwayat penjualan"}
            {data.accuracy !== null && <span className="ml-2 font-semibold text-[var(--brand)]">akurasi {data.accuracy}%</span>}
          </p>
        </Card>
        <Card>
          <p className="stat-label">Bahan berisiko terbuang</p>
          <p className="stat-value mt-2" style={{ color: data.riskyValue ? "#b45c00" : undefined }}>
            {fmtRpShort(data.riskyValue)}
          </p>
          <p className="mt-3 text-[13px] muted">{data.risky.length} bahan tidak habis sebelum kedaluwarsa</p>
        </Card>
        <Card>
          <p className="stat-label">Sisa tersalurkan</p>
          <p className="stat-value mt-2">
            {fmtNum(data.circ.receivedKg, 1)}
            <span className="stat-unit"> kg</span>
          </p>
          <p className="mt-3 text-[13px] muted">
            {data.circ.incomePaid ? `${fmtRp(data.circ.incomePaid)} dibayar mitra` : "Belum ada penyaluran diterima"}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="h2">Porsi terjual dan prediksi</h2>
              <p className="text-[13px] muted mt-1">14 hari terakhir dan 6 hari ke depan</p>
            </div>
            <Link to="/app/prediksi" className="link text-[14px]">
              Rencana produksi
            </Link>
          </div>
          <div className="h-[280px] mt-4 -ml-3">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#e6eee5" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#4c5c53", fontSize: 12 }} interval="preserveStartEnd" minTickGap={18} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "#4c5c53", fontSize: 12 }} width={40} />
                <Tooltip
                  cursor={{ fill: "rgba(76,175,80,0.08)" }}
                  contentStyle={{ borderRadius: 12, border: "1px solid rgba(15,51,32,.12)", fontSize: 13 }}
                  formatter={(v, n) => (n === "band" ? [`${v[0]} sampai ${v[1]}`, "Rentang"] : [`${v} porsi`, n === "aktual" ? "Terjual" : "Prediksi"])}
                />
                <Area dataKey="band" stroke="none" fill="#ffd166" fillOpacity={0.35} isAnimationActive={false} />
                <Bar dataKey="aktual" fill="#1e5e3a" radius={[6, 6, 0, 0]} maxBarSize={22} />
                <Line dataKey="prediksi" stroke="#ff8a00" strokeWidth={2.5} strokeDasharray="5 4" dot={false} connectNulls />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-5 text-[12.5px] muted mt-2">
            <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-[var(--brand)]" />Terjual</span>
            <span className="inline-flex items-center gap-2"><span className="w-4 h-0.5 bg-[var(--amber)]" />Prediksi</span>
            <span className="inline-flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-[var(--gold)] opacity-60" />Rentang</span>
          </div>
        </Card>

        <Card>
          <h2 className="h2">Yang paling berdampak hari ini</h2>
          <ul className="mt-4 grid gap-2.5">
            {data.brief.map((b, i) => {
              const Icon = TONE_ICON[b.tone];
              return (
                <li key={i}>
                  <Link to={b.to} className="group flex gap-3 rounded-[12px] border border-[var(--line)] p-3.5 hover:border-[var(--brand)] transition-colors">
                    <span className={`w-8 h-8 rounded-full grid place-items-center shrink-0 ${TONE_CLS[b.tone]}`}>
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    <span className="text-[14px] leading-[1.45] flex-1">{b.text}</span>
                    <ArrowUpRight size={16} className="shrink-0 muted transition-transform duration-300 group-hover:rotate-45 group-hover:text-[var(--brand)]" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-end justify-between gap-3">
            <h2 className="h2">Segera kedaluwarsa</h2>
            <Link to="/app/menu?tab=ai" className="link text-[14px]">
              Jadikan menu
            </Link>
          </div>
          {data.risky.length === 0 ? (
            <p className="muted text-[14px] mt-6 mb-2">Tidak ada bahan yang diperkirakan terbuang. Pertahankan.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--line)]">
              {data.risky.slice(0, 5).map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-3">
                  <span className="w-9 h-9 rounded-full grid place-items-center bg-[#fff1df] text-[#9a4f00] shrink-0">
                    <Clock size={16} aria-hidden="true" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold text-[14.5px] truncate">{i.name}</span>
                    <span className="block text-[13px] muted">
                      {fmtNum(i.surplus, 2)} {i.unit} dari {fmtNum(i.qty, 2)} {i.unit} tidak terpakai
                    </span>
                  </span>
                  <Chip tone={i.toExpiry <= 1 ? "danger" : "amber"}>{i.toExpiry <= 0 ? "Hari ini" : i.toExpiry === 1 ? "Besok" : `${i.toExpiry} hari`}</Chip>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <div className="flex items-end justify-between gap-3">
            <h2 className="h2">Menu terlaris 7 hari</h2>
            <Link to="/app/laporan" className="link text-[14px]">
              Laporan lengkap
            </Link>
          </div>
          {data.topMenus.length === 0 ? (
            <p className="muted text-[14px] mt-6 mb-2">Belum ada penjualan dalam 7 hari terakhir.</p>
          ) : (
            <ol className="mt-4 grid gap-3.5">
              {data.topMenus.map(({ m, q }, k) => (
                <li key={m.id} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 items-center">
                  <span className="text-[14.5px] font-medium truncate">{m.name}</span>
                  <span className="font-mono text-[13px] tabular">{q} porsi</span>
                  <span className="col-span-2 bar">
                    <i style={{ width: `${(q / data.topMenus[0].q) * 100}%`, background: k === 0 ? "var(--brand)" : "var(--leaf)" }} />
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}
