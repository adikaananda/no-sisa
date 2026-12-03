import { useMemo, useState } from "react";
import { Search, Minus, Plus, Trash2, Sparkles, Printer, ShoppingBag, Undo2, Banknote, QrCode, Landmark, CreditCard, ChevronUp } from "lucide-react";
import { Button, Card, Chip, Empty, Modal, PageHead, Tabs, useToast } from "../components/ui";
import { useInventory, useMenus, useOrders, usePosSettings, useProfile, portionsAvailable, computeTotals, commitOrder, voidOrder, PAY_METHODS } from "../lib/data";
import { useOutlook } from "../lib/alerts";
import { rescueMenus } from "../lib/forecast";
import { fmtRp, fmtTime, isoDate, fmtDateTime } from "../lib/format";

const CAT_COLOR = { Makanan: "#1e5e3a", Minuman: "#ff8a00", Camilan: "#ffd166", Paket: "#4caf50", Lainnya: "#6b7a70" };
const METHOD_ICON = { tunai: Banknote, qris: QrCode, transfer: Landmark, kartu: CreditCard };

export function Receipt({ order, profile, pos }) {
  return (
    <div className="receipt">
      <p style={{ textAlign: "center", fontWeight: 600, fontSize: 14 }}>{profile.business || "No Sisa"}</p>
      {profile.address && <p style={{ textAlign: "center" }}>{profile.address}</p>}
      {profile.phone && <p style={{ textAlign: "center" }}>{profile.phone}</p>}
      <hr />
      <p>No. {order.no}</p>
      <p>{fmtDateTime(order.at)} · {order.cashier}</p>
      <hr />
      {order.lines.map((l) => (
        <div key={l.menuId}>
          <p>{l.name}</p>
          <p style={{ display: "flex", justifyContent: "space-between" }}>
            <span>
              {l.qty} x {fmtRp(l.price)}
            </span>
            <span>{fmtRp(l.qty * l.price)}</span>
          </p>
        </div>
      ))}
      <hr />
      {[
        ["Subtotal", order.subtotal],
        order.discount ? ["Diskon", -order.discount] : null,
        order.service ? [`Service ${pos.servicePct}%`, order.service] : null,
        order.tax ? [`Pajak ${pos.taxPct}%`, order.tax] : null,
      ]
        .filter(Boolean)
        .map(([k, v]) => (
          <p key={k} style={{ display: "flex", justifyContent: "space-between" }}>
            <span>{k}</span>
            <span>{fmtRp(v)}</span>
          </p>
        ))}
      <p style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 14 }}>
        <span>Total</span>
        <span>{fmtRp(order.total)}</span>
      </p>
      <p style={{ display: "flex", justifyContent: "space-between" }}>
        <span>{PAY_METHODS.find((m) => m.id === order.method)?.label || order.method}</span>
        <span>{fmtRp(order.paid)}</span>
      </p>
      {order.change > 0 && (
        <p style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Kembali</span>
          <span>{fmtRp(order.change)}</span>
        </p>
      )}
      <hr />
      <p style={{ textAlign: "center" }}>{pos.footer}</p>
    </div>
  );
}

export default function Pos() {
  const menus = useMenus();
  const inventory = useInventory();
  const orders = useOrders();
  const pos = usePosSettings();
  const profile = useProfile();
  const outlook = useOutlook();
  const toast = useToast();

  const [tab, setTab] = useState("jual");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("Semua");
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [method, setMethod] = useState(pos.methods[0] || "tunai");
  const [paid, setPaid] = useState("");
  const [note, setNote] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [sheet, setSheet] = useState(false);
  const [err, setErr] = useState("");

  const active = menus.filter((m) => m.active !== false);
  const cats = ["Semua", ...new Set(active.map((m) => m.category))];
  const rescue = useMemo(() => rescueMenus(outlook.items, menus), [outlook, menus]);
  const pushIds = new Set(rescue.slice(0, 3).map((r) => r.menu.id));

  // Porsi tersedia dikurangi isi keranjang (resep bisa berbagi bahan)
  const availability = useMemo(() => {
    const used = {};
    for (const l of cart) {
      const m = menus.find((x) => x.id === l.menuId);
      for (const r of m?.recipe || []) used[r.itemId] = (used[r.itemId] || 0) + r.qty * l.qty;
    }
    const left = Object.fromEntries(inventory.map((i) => [i.id, { ...i, qty: i.qty - (used[i.id] || 0) }]));
    return Object.fromEntries(menus.map((m) => [m.id, portionsAvailable(m, left)]));
  }, [cart, menus, inventory]);

  const shown = active.filter((m) => (cat === "Semua" || m.category === cat) && m.name.toLowerCase().includes(q.toLowerCase()));
  const totals = computeTotals(cart, { discount, taxPct: pos.taxPct, servicePct: pos.servicePct });
  const count = cart.reduce((s, l) => s + l.qty, 0);
  const upsell = rescue.find((r) => !cart.some((l) => l.menuId === r.menu.id) && availability[r.menu.id] > 0);

  function add(m) {
    if (availability[m.id] <= 0) return;
    setErr("");
    setCart((c) => {
      const ex = c.find((l) => l.menuId === m.id);
      if (ex) return c.map((l) => (l.menuId === m.id ? { ...l, qty: l.qty + 1 } : l));
      return [...c, { menuId: m.id, name: m.name, price: m.price, qty: 1 }];
    });
  }
  function dec(id) {
    setCart((c) => c.flatMap((l) => (l.menuId === id ? (l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : []) : [l])));
  }
  function reset() {
    setCart([]);
    setDiscount(0);
    setPaid("");
    setNote("");
    setErr("");
  }
  function pay() {
    try {
      const order = commitOrder({ lines: cart, discount, method, paid: method === "tunai" ? paid || totals.total : totals.total, note, pos });
      setReceipt(order);
      reset();
      setSheet(false);
      toast(`Transaksi ${order.no} tersimpan. Stok sudah dipotong sesuai resep.`);
    } catch (e) {
      setErr(e.message);
    }
  }

  const today = isoDate();
  const todays = orders.filter((o) => isoDate(o.at) === today).slice().reverse();

  return (
    <div>
      <PageHead
        title="Kasir"
        desc="Setiap penjualan memotong stok bahan sesuai resep dan menjadi data prediksi besok."
        actions={<Tabs label="Bagian kasir" value={tab} onChange={setTab} options={[{ id: "jual", label: "Transaksi" }, { id: "riwayat", label: `Hari ini (${todays.length})` }, { id: "tutup", label: "Tutup kas" }]} />}
      />

      {tab === "jual" && (
        <>
          {active.length === 0 ? (
            <Card>
              <Empty icon={ShoppingBag} title="Belum ada menu untuk dijual" action={<Button to="/app/menu?new=1">Tambah menu</Button>}>
                Tambahkan menu beserta harga dan resepnya. Resep dipakai untuk memotong stok setiap kali menu terjual.
              </Empty>
            </Card>
          ) : (
            <div className="pos">
              <section aria-label="Daftar menu">
                {rescue[0] && (
                  <div className="mb-4 flex items-start gap-3 rounded-[14px] border border-[rgba(255,138,0,0.45)] bg-[#fff8ef] p-4">
                    <span className="w-8 h-8 rounded-full bg-[var(--amber)] text-[var(--ink)] grid place-items-center shrink-0">
                      <Sparkles size={16} aria-hidden="true" />
                    </span>
                    <p className="text-[14px] leading-[1.5]">
                      <b>Tawarkan {rescue[0].menu.name}.</b> Menu ini memakai {rescue[0].uses.map((u) => `${u.name.toLowerCase()} (kedaluwarsa ${u.toExpiry <= 0 ? "hari ini" : u.toExpiry === 1 ? "besok" : `${u.toExpiry} hari lagi`})`).join(", ")}. Menu bertanda oranye membantu menghabiskan bahan berisiko.
                    </p>
                  </div>
                )}
                <div className="flex flex-wrap gap-2 items-center mb-4">
                  <label className="relative flex-1 min-w-[200px]">
                    <span className="sr-only">Cari menu</span>
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 muted" aria-hidden="true" />
                    <input className="input !pl-9 !rounded-full" placeholder="Cari menu" value={q} onChange={(e) => setQ(e.target.value)} />
                  </label>
                  <div className="flex gap-1.5 flex-wrap" role="group" aria-label="Kategori">
                    {cats.map((c) => (
                      <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={`min-h-[36px] px-3.5 rounded-full text-[13.5px] font-semibold border transition-colors ${cat === c ? "bg-[var(--ink)] text-white border-[var(--ink)]" : "bg-white border-[var(--line-strong)] hover:border-[var(--brand)]"}`}>
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="pos-grid">
                  {shown.map((m) => {
                    const left = availability[m.id];
                    const inCart = cart.find((l) => l.menuId === m.id)?.qty;
                    return (
                      <button key={m.id} type="button" className="pos-tile" style={{ "--tile": CAT_COLOR[m.category] || "#4caf50" }} data-push={pushIds.has(m.id)} disabled={left <= 0} onClick={() => add(m)} aria-label={`${m.name}, ${fmtRp(m.price)}${left !== Infinity ? `, sisa ${left} porsi` : ""}`}>
                        {inCart && <span className="pos-qty">{inCart}</span>}
                        <span className="name pr-6">{m.name}</span>
                        <span>
                          <span className="price block">{fmtRp(m.price)}</span>
                          <span className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                            {left <= 0 ? <Chip tone="danger">Habis</Chip> : left !== Infinity && left <= 10 ? <Chip tone="amber">Sisa {left}</Chip> : left !== Infinity ? <span className="text-[12px] muted">{left} porsi</span> : null}
                            {pushIds.has(m.id) && left > 0 && <Chip tone="amber">Habiskan stok</Chip>}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="pos-spacer lg:hidden" />
              </section>

              <aside className="card pos-cart" data-open={sheet} aria-label="Keranjang">
                <button type="button" className="lg:hidden w-full flex items-center gap-3 px-5 h-[76px] shrink-0" onClick={() => setSheet((s) => !s)} aria-expanded={sheet}>
                  <ShoppingBag size={20} className="text-[var(--brand)]" />
                  <span className="text-left">
                    <span className="block font-semibold">{count} item</span>
                    <span className="block text-[13px] muted">Ketuk untuk {sheet ? "menutup" : "membayar"}</span>
                  </span>
                  <span className="ml-auto font-mono font-semibold text-[16px]">{fmtRp(totals.total)}</span>
                  <ChevronUp size={18} className={`transition-transform ${sheet ? "rotate-180" : ""}`} />
                </button>
                <div className="flex-1 overflow-auto p-5 lg:p-5 pt-0 lg:pt-5">
                  <div className="hidden lg:flex items-center justify-between">
                    <h2 className="h2">Pesanan</h2>
                    {cart.length > 0 && (
                      <button type="button" className="text-[13px] font-semibold text-[var(--danger)] hover:underline" onClick={reset}>
                        Kosongkan
                      </button>
                    )}
                  </div>
                  {cart.length === 0 ? (
                    <p className="text-[14px] muted py-10 text-center">Pilih menu untuk mulai transaksi.</p>
                  ) : (
                    <ul className="mt-3 divide-y divide-[var(--line)]">
                      {cart.map((l) => (
                        <li key={l.menuId} className="py-3 flex items-center gap-3">
                          <span className="flex-1 min-w-0">
                            <span className="block font-medium text-[14.5px] truncate">{l.name}</span>
                            <span className="block font-mono text-[12.5px] muted">{fmtRp(l.price * l.qty)}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--line-strong)] p-0.5">
                            <button type="button" className="w-8 h-8 rounded-full grid place-items-center hover:bg-[var(--color-leaf-100)]" onClick={() => dec(l.menuId)} aria-label={`Kurangi ${l.name}`}>
                              {l.qty === 1 ? <Trash2 size={14} /> : <Minus size={14} />}
                            </button>
                            <span className="w-6 text-center font-mono text-[14px] tabular">{l.qty}</span>
                            <button type="button" className="w-8 h-8 rounded-full grid place-items-center hover:bg-[var(--color-leaf-100)] disabled:opacity-40" disabled={availability[l.menuId] <= 0} onClick={() => add(menus.find((m) => m.id === l.menuId))} aria-label={`Tambah ${l.name}`}>
                              <Plus size={14} />
                            </button>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {upsell && cart.length > 0 && (
                    <button type="button" onClick={() => add(upsell.menu)} className="mt-3 w-full text-left rounded-[12px] border border-dashed border-[rgba(255,138,0,0.6)] px-3.5 py-3 text-[13.5px] hover:bg-[#fff8ef] transition-colors">
                      <span className="font-semibold">Tambah {upsell.menu.name}?</span> <span className="muted">Membantu menghabiskan {upsell.uses[0].name.toLowerCase()}.</span>
                    </button>
                  )}

                  {cart.length > 0 && (
                    <>
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <label className="field">
                          <span>Diskon (Rp)</span>
                          <input className="input" type="number" min="0" step="500" value={discount || ""} onChange={(e) => setDiscount(Number(e.target.value))} />
                        </label>
                        <label className="field">
                          <span>Catatan</span>
                          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Meja 4" />
                        </label>
                      </div>
                      <dl className="mt-4 grid gap-1.5 text-[14px]">
                        <div className="flex justify-between"><dt className="muted">Subtotal</dt><dd className="font-mono">{fmtRp(totals.subtotal)}</dd></div>
                        {totals.discount > 0 && <div className="flex justify-between"><dt className="muted">Diskon</dt><dd className="font-mono">-{fmtRp(totals.discount)}</dd></div>}
                        {totals.service > 0 && <div className="flex justify-between"><dt className="muted">Service {pos.servicePct}%</dt><dd className="font-mono">{fmtRp(totals.service)}</dd></div>}
                        {totals.tax > 0 && <div className="flex justify-between"><dt className="muted">Pajak {pos.taxPct}%</dt><dd className="font-mono">{fmtRp(totals.tax)}</dd></div>}
                        <div className="flex justify-between items-baseline pt-2 mt-1 border-t border-[var(--line)]"><dt className="font-semibold">Total</dt><dd className="font-display font-bold text-[26px] tracking-[-0.02em] tabular">{fmtRp(totals.total)}</dd></div>
                      </dl>
                      <fieldset className="mt-4">
                        <legend className="label mb-2">Metode bayar</legend>
                        <div className="grid grid-cols-2 gap-2">
                          {PAY_METHODS.filter((m) => pos.methods.includes(m.id)).map((m) => {
                            const Icon = METHOD_ICON[m.id];
                            return (
                              <button key={m.id} type="button" aria-pressed={method === m.id} onClick={() => setMethod(m.id)} className={`min-h-[42px] rounded-[12px] border text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors ${method === m.id ? "bg-[var(--brand)] text-white border-[var(--brand)]" : "bg-white border-[var(--line-strong)] hover:border-[var(--brand)]"}`}>
                                <Icon size={16} aria-hidden="true" /> {m.label.split(" ")[0]}
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>
                      {method === "tunai" && (
                        <div className="mt-3">
                          <label className="field">
                            <span>Uang diterima</span>
                            <input className="input font-mono" type="number" min="0" step="1000" value={paid} onChange={(e) => setPaid(e.target.value)} placeholder={String(totals.total)} />
                          </label>
                          <div className="flex gap-1.5 mt-2 flex-wrap">
                            {[totals.total, Math.ceil(totals.total / 50000) * 50000, Math.ceil(totals.total / 100000) * 100000]
                              .filter((v, i, a) => a.indexOf(v) === i)
                              .map((v) => (
                                <button key={v} type="button" className="btn btn-ghost btn-sm" onClick={() => setPaid(String(v))}>
                                  {v === totals.total ? "Uang pas" : fmtRp(v)}
                                </button>
                              ))}
                          </div>
                          {Number(paid) > totals.total && <p className="mt-2 text-[14px]">Kembalian <b className="font-mono">{fmtRp(Number(paid) - totals.total)}</b></p>}
                        </div>
                      )}
                      {method !== "tunai" && <p className="hint mt-2">Proses pembayaran di mesin EDC atau QRIS Anda, lalu simpan transaksi.</p>}
                      {err && <p className="err mt-3" role="alert">{err}</p>}
                      <button type="button" className="btn btn-lg w-full mt-4" onClick={pay}>
                        Simpan dan cetak struk
                      </button>
                    </>
                  )}
                </div>
              </aside>
            </div>
          )}
        </>
      )}

      {tab === "riwayat" && <History orders={todays} profile={profile} pos={pos} onReprint={setReceipt} />}
      {tab === "tutup" && <CloseShift orders={todays} />}

      <Modal
        open={!!receipt}
        onClose={() => setReceipt(null)}
        title="Transaksi berhasil"
        width={420}
        footer={
          <>
            <Button variant="ghost" icon={Printer} onClick={() => window.print()}>
              Cetak
            </Button>
            <Button onClick={() => setReceipt(null)} autoFocus>
              Transaksi baru
            </Button>
          </>
        }
      >
        {receipt && (
          <div className="print-area rounded-[12px] border border-[var(--line)] p-4 bg-white">
            <Receipt order={receipt} profile={profile} pos={pos} />
          </div>
        )}
      </Modal>
    </div>
  );
}

function History({ orders, onReprint }) {
  const toast = useToast();
  const [confirm, setConfirm] = useState(null);
  const [reason, setReason] = useState("");
  if (!orders.length)
    return (
      <Card>
        <Empty icon={ShoppingBag} title="Belum ada transaksi hari ini">Transaksi yang disimpan dari kasir muncul di sini.</Empty>
      </Card>
    );
  return (
    <Card pad={false} className="overflow-x-auto">
      <table className="table min-w-[640px]">
        <thead>
          <tr>
            <th>No.</th>
            <th>Jam</th>
            <th>Isi</th>
            <th>Metode</th>
            <th className="num">Total</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className={o.status === "void" ? "opacity-55" : ""}>
              <td className="font-mono text-[13px]">{o.no}</td>
              <td className="font-mono text-[13px]">{fmtTime(o.at)}</td>
              <td className="max-w-[280px] truncate">{o.lines.map((l) => `${l.qty}x ${l.name}`).join(", ")}</td>
              <td>{o.status === "void" ? <Chip tone="danger">Dibatalkan</Chip> : PAY_METHODS.find((m) => m.id === o.method)?.label || o.method}</td>
              <td className="num">{fmtRp(o.total)}</td>
              <td className="text-right whitespace-nowrap">
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => onReprint(o)} aria-label={`Cetak ulang ${o.no}`}>
                  <Printer size={15} />
                </button>
                {o.status !== "void" && (
                  <button type="button" className="btn btn-quiet btn-sm" onClick={() => setConfirm(o)} aria-label={`Batalkan ${o.no}`}>
                    <Undo2 size={15} />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={`Batalkan transaksi ${confirm?.no || ""}?`}
        width={440}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Tidak
            </Button>
            <Button
              variant="danger"
              disabled={!reason.trim()}
              onClick={() => {
                voidOrder(confirm.id, reason.trim());
                toast(`Transaksi ${confirm.no} dibatalkan. Stok dikembalikan.`);
                setConfirm(null);
                setReason("");
              }}
            >
              Batalkan transaksi
            </Button>
          </>
        }
      >
        <p className="muted text-[14px]">Stok bahan dikembalikan sesuai resep. Transaksi tetap tercatat dengan status dibatalkan.</p>
        <label className="field mt-4">
          <span>Alasan</span>
          <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="mis. salah input menu" autoFocus />
        </label>
      </Modal>
    </Card>
  );
}

function CloseShift({ orders }) {
  const paid = orders.filter((o) => o.status === "paid");
  const byMethod = PAY_METHODS.map((m) => ({ ...m, total: paid.filter((o) => o.method === m.id).reduce((s, o) => s + o.total, 0), n: paid.filter((o) => o.method === m.id).length }));
  const total = paid.reduce((s, o) => s + o.total, 0);
  const items = {};
  for (const o of paid) for (const l of o.lines) items[l.name] = (items[l.name] || 0) + l.qty;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card className="print-area">
        <h2 className="h2">Rekap kas {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</h2>
        <p className="stat-value mt-4">{fmtRp(total)}</p>
        <p className="muted text-[14px] mt-1">{paid.length} transaksi lunas · {orders.length - paid.length} dibatalkan</p>
        <table className="table mt-5">
          <tbody>
            {byMethod.map((m) => (
              <tr key={m.id}>
                <td>{m.label}</td>
                <td className="num">{m.n}x</td>
                <td className="num">{fmtRp(m.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint mt-4">Cocokkan baris Tunai dengan uang di laci, dan QRIS/Transfer/Kartu dengan mutasi rekening.</p>
        <Button className="mt-4" variant="ghost" icon={Printer} onClick={() => window.print()}>
          Cetak rekap
        </Button>
      </Card>
      <Card>
        <h2 className="h2">Menu terjual hari ini</h2>
        {Object.keys(items).length === 0 ? (
          <p className="muted mt-4">Belum ada.</p>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--line)]">
            {Object.entries(items)
              .sort((a, b) => b[1] - a[1])
              .map(([n, q]) => (
                <li key={n} className="flex justify-between py-2.5 text-[14px]">
                  <span>{n}</span>
                  <span className="font-mono">{q}</span>
                </li>
              ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
