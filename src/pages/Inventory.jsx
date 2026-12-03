import { useEffect, useMemo, useState } from "react";
import { PackagePlus, Plus, Download, Search, Pencil, Trash2, Truck, ClipboardList, Package, Printer, Send } from "lucide-react";
import { Button, Card, Chip, Empty, Field, Modal, PageHead, Tabs, useToast } from "../components/ui";
import { useInventory, useStored, upsertItem, deleteItem, receiveStock, adjustStock, UNITS, ITEM_CATEGORIES } from "../lib/data";
import { useOutlook } from "../lib/alerts";
import { KEYS } from "../lib/storage";
import { navigate, useQuery } from "../lib/router";
import { fmtRp, fmtNum, fmtDateTime, isoDate, addDays, downloadFile, toCSV } from "../lib/format";

const STATUS = {
  habis: ["danger", "Habis"],
  kritis: ["danger", "Kritis"],
  menipis: ["amber", "Menipis"],
  aman: ["leaf", "Aman"],
};

function expiryChip(i) {
  if (i.toExpiry === null) return <span className="muted">-</span>;
  const label = i.toExpiry < 0 ? "Lewat" : i.toExpiry === 0 ? "Hari ini" : i.toExpiry === 1 ? "Besok" : `${i.toExpiry} hari`;
  const tone = i.toExpiry <= 1 ? "danger" : i.toExpiry <= 3 ? "amber" : "muted";
  return <Chip tone={tone}>{label}</Chip>;
}

export default function Inventory() {
  const query = useQuery();
  const inventory = useInventory();
  const outlook = useOutlook();
  const moves = useStored(KEYS.STOCK_MOVES, []);
  const toast = useToast();
  const [view, setView] = useState(query.get("filter") === "belanja" ? "belanja" : query.get("filter") === "risiko" ? "risiko" : "semua");
  const [q, setQ] = useState(query.get("q") || "");
  const [cat, setCat] = useState("");
  const [edit, setEdit] = useState(null); // item | {} untuk baru
  const [receive, setReceive] = useState(null); // itemId | ""
  const [opname, setOpname] = useState(null);
  const [del, setDel] = useState(null);

  useEffect(() => {
    if (query.get("new")) setEdit({});
    if (query.get("receive")) setReceive("");
    if (query.get("new") || query.get("receive")) navigate("/app/stok", { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const items = outlook.items;
  const stockValue = items.reduce((s, i) => s + i.qty * (i.cost || 0), 0);
  const toBuy = items.filter((i) => i.reorder > 0 && (i.status !== "aman" || i.cover < 2.5)).sort((a, b) => a.cover - b.cover);
  const risky = items.filter((i) => i.surplus > 0 || (i.toExpiry !== null && i.toExpiry <= 1 && i.qty > 0));

  const list = useMemo(() => {
    let l = view === "belanja" ? toBuy : view === "risiko" ? risky : items;
    if (cat) l = l.filter((i) => i.category === cat);
    if (q) l = l.filter((i) => i.name.toLowerCase().includes(q.toLowerCase()));
    if (view === "semua") l = l.slice().sort((a, b) => a.name.localeCompare(b.name, "id"));
    return l;
  }, [view, items, toBuy, risky, cat, q]);

  function exportCSV() {
    downloadFile(
      `stok-${isoDate()}.csv`,
      toCSV(items.map((i) => ({ bahan: i.name, kategori: i.category, stok: i.qty, satuan: i.unit, harga_per_satuan: i.cost, pemakaian_per_hari: +i.daily.toFixed(2), tahan_hari: i.cover === Infinity ? "" : +i.cover.toFixed(1), kedaluwarsa: i.expiresAt || "", status: i.status, saran_beli: i.reorder })))
    );
  }

  function shareList() {
    const text = `Daftar belanja ${new Date().toLocaleDateString("id-ID")}:\n` + toBuy.map((i) => `- ${i.name}: ${fmtNum(Math.ceil(i.reorder * 10) / 10, 1)} ${i.unit}`).join("\n");
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  return (
    <div>
      <PageHead
        title="Stok bahan"
        desc="Stok berkurang otomatis dari kasir. Pemakaian per hari dan saran belanja dihitung dari prediksi penjualan 7 hari."
        actions={
          <>
            <Button variant="ghost" icon={Download} onClick={exportCSV} disabled={!items.length}>
              Ekspor
            </Button>
            <Button variant="ghost" icon={Truck} onClick={() => setReceive("")} disabled={!items.length}>
              Catat pembelian
            </Button>
            <Button icon={Plus} onClick={() => setEdit({})}>
              Tambah bahan
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6">
        <Card>
          <p className="stat-label">Nilai stok</p>
          <p className="stat-value mt-2">{fmtRp(stockValue)}</p>
          <p className="text-[13px] muted mt-2">{items.length} bahan</p>
        </Card>
        <Card>
          <p className="stat-label">Perlu dibeli</p>
          <p className="stat-value mt-2">{toBuy.length}</p>
          <p className="text-[13px] muted mt-2">perkiraan {fmtRp(toBuy.reduce((s, i) => s + i.reorderValue, 0))}</p>
        </Card>
        <Card>
          <p className="stat-label">Berisiko kedaluwarsa</p>
          <p className="stat-value mt-2" style={{ color: risky.length ? "#b45c00" : undefined }}>{risky.length}</p>
          <p className="text-[13px] muted mt-2">senilai {fmtRp(risky.reduce((s, i) => s + i.surplusValue, 0))}</p>
        </Card>
        <Card>
          <p className="stat-label">Mutasi tercatat</p>
          <p className="stat-value mt-2">{moves.length}</p>
          <p className="text-[13px] muted mt-2">penjualan, pembelian, opname</p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3 items-center mb-4">
        <Tabs
          label="Tampilan stok"
          value={view}
          onChange={setView}
          options={[
            { id: "semua", label: "Semua" },
            { id: "belanja", label: `Perlu dibeli (${toBuy.length})` },
            { id: "risiko", label: `Berisiko (${risky.length})` },
            { id: "mutasi", label: "Mutasi" },
          ]}
        />
        {view !== "mutasi" && (
          <>
            <label className="relative flex-1 min-w-[180px] max-w-[320px]">
              <span className="sr-only">Cari bahan</span>
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 muted" aria-hidden="true" />
              <input className="input !pl-9 !rounded-full" placeholder="Cari bahan" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <label>
              <span className="sr-only">Kategori</span>
              <select className="input !rounded-full !w-auto" value={cat} onChange={(e) => setCat(e.target.value)}>
                <option value="">Semua kategori</option>
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {view === "belanja" && toBuy.length > 0 && (
          <div className="ml-auto flex gap-2">
            <Button variant="ghost" size="sm" icon={Send} onClick={shareList}>
              Kirim ke WhatsApp
            </Button>
            <Button variant="ghost" size="sm" icon={Printer} onClick={() => window.print()}>
              Cetak
            </Button>
          </div>
        )}
      </div>

      {view === "mutasi" ? (
        <Moves moves={moves} inventory={inventory} />
      ) : items.length === 0 ? (
        <Card>
          <Empty icon={Package} title="Belum ada bahan" action={<Button onClick={() => setEdit({})}>Tambah bahan</Button>}>
            Tambahkan bahan yang dipakai dapur Anda, lengkap dengan satuan, harga beli, dan tanggal kedaluwarsa.
          </Empty>
        </Card>
      ) : (
        <Card pad={false} className="overflow-x-auto print-area">
          <table className="table min-w-[860px]">
            <thead>
              <tr>
                <th>Bahan</th>
                <th className="num">Stok</th>
                <th className="num">Pakai/hari</th>
                <th className="num">Tahan</th>
                <th>Kedaluwarsa</th>
                <th>Status</th>
                <th className="num">{view === "risiko" ? "Berisiko terbuang" : "Saran beli"}</th>
                <th>
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((i) => (
                <tr key={i.id}>
                  <td>
                    <span className="block font-semibold">{i.name}</span>
                    <span className="block text-[12.5px] muted">
                      {i.category} · {fmtRp(i.cost)}/{i.unit}
                    </span>
                  </td>
                  <td className="num">
                    {fmtNum(i.qty, 2)} {i.unit}
                  </td>
                  <td className="num">{i.daily ? fmtNum(i.daily, 2) : "-"}</td>
                  <td className="num">{i.cover === Infinity ? "-" : `${fmtNum(i.cover, 1)} hr`}</td>
                  <td>{expiryChip(i)}</td>
                  <td>
                    <Chip tone={STATUS[i.status][0]}>{STATUS[i.status][1]}</Chip>
                  </td>
                  <td className="num">
                    {view === "risiko" ? (
                      i.surplus > 0 ? `${fmtNum(i.surplus, 2)} ${i.unit}` : "-"
                    ) : i.reorder > 0 ? (
                      <span>
                        {fmtNum(Math.ceil(i.reorder * 10) / 10, 1)} {i.unit}
                        <span className="block text-[11.5px] muted">{fmtRp(i.reorderValue)}</span>
                      </span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <button type="button" className="btn btn-quiet btn-sm btn-icon" onClick={() => setReceive(i.id)} aria-label={`Catat pembelian ${i.name}`} title="Catat pembelian">
                      <PackagePlus size={15} />
                    </button>
                    <button type="button" className="btn btn-quiet btn-sm btn-icon" onClick={() => setOpname(i)} aria-label={`Koreksi stok ${i.name}`} title="Koreksi stok">
                      <ClipboardList size={15} />
                    </button>
                    <button type="button" className="btn btn-quiet btn-sm btn-icon" onClick={() => setEdit(i)} aria-label={`Ubah ${i.name}`} title="Ubah">
                      <Pencil size={15} />
                    </button>
                    <button type="button" className="btn btn-quiet btn-sm btn-icon" onClick={() => setDel(i)} aria-label={`Hapus ${i.name}`} title="Hapus">
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center muted py-10">
                    {view === "belanja" ? "Tidak ada yang perlu dibeli sekarang." : view === "risiko" ? "Tidak ada bahan berisiko." : "Tidak ada bahan yang cocok."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>
      )}

      <ItemForm item={edit} onClose={() => setEdit(null)} onSaved={(n) => toast(`${n} tersimpan.`)} />
      <ReceiveForm itemId={receive} inventory={inventory} onClose={() => setReceive(null)} onSaved={(n) => toast(`Pembelian ${n} dicatat. Stok bertambah.`)} />
      <OpnameForm item={opname} onClose={() => setOpname(null)} onSaved={(n) => toast(`Stok ${n} dikoreksi.`)} />
      <Modal
        open={!!del}
        onClose={() => setDel(null)}
        title={`Hapus ${del?.name || ""}?`}
        width={440}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDel(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                deleteItem(del.id);
                toast(`${del.name} dihapus.`);
                setDel(null);
              }}
            >
              Hapus bahan
            </Button>
          </>
        }
      >
        <p className="muted text-[14px]">Bahan ini juga dilepas dari semua resep menu. Riwayat transaksi tidak berubah.</p>
      </Modal>
    </div>
  );
}

function ItemForm({ item, onClose, onSaved }) {
  const [f, setF] = useState({});
  const [err, setErr] = useState({});
  useEffect(() => {
    if (item) setF({ name: "", category: "Sayur", unit: "kg", qty: 0, par: 0, cost: 0, expiresAt: isoDate(addDays(new Date(), 5)), ...item });
    setErr({});
  }, [item]);
  if (!item) return null;
  const set = (k, num) => (e) => setF({ ...f, [k]: num ? Number(e.target.value) : e.target.value });
  function save(e) {
    e.preventDefault();
    const er = {};
    if (!f.name?.trim()) er.name = "Isi nama bahan.";
    if (f.qty < 0) er.qty = "Tidak boleh negatif.";
    if (!(f.cost >= 0)) er.cost = "Isi harga beli.";
    setErr(er);
    if (Object.keys(er).length) return;
    const clean = { id: f.id, name: f.name.trim(), category: f.category, unit: f.unit, qty: f.qty, par: f.par, cost: f.cost, expiresAt: f.expiresAt };
    if (!clean.id) delete clean.id;
    upsertItem(clean);
    onSaved(f.name.trim());
    onClose();
  }
  return (
    <Modal open onClose={onClose} title={item.id ? `Ubah ${item.name}` : "Tambah bahan"}>
      <form onSubmit={save} className="grid gap-4" noValidate>
        <Field label="Nama bahan" error={err.name}>
          <input className="input" value={f.name || ""} onChange={set("name")} autoFocus aria-invalid={!!err.name} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Kategori">
            <select className="input" value={f.category} onChange={set("category")}>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Satuan">
            <select className="input" value={f.unit} onChange={set("unit")}>
              {UNITS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label={`Stok sekarang (${f.unit})`} error={err.qty}>
            <input className="input" type="number" step="0.01" min="0" value={f.qty} onChange={set("qty", true)} disabled={!!item.id} />
          </Field>
          <Field label={`Stok minimum (${f.unit})`} hint="Peringatan bila di bawah ini">
            <input className="input" type="number" step="0.01" min="0" value={f.par} onChange={set("par", true)} />
          </Field>
          <Field label={`Harga beli per ${f.unit}`} error={err.cost}>
            <input className="input" type="number" min="0" step="100" value={f.cost} onChange={set("cost", true)} />
          </Field>
          <Field label="Kedaluwarsa">
            <input className="input" type="date" value={f.expiresAt || ""} onChange={set("expiresAt")} />
          </Field>
        </div>
        {item.id && <p className="hint">Ubah jumlah stok lewat Catat pembelian atau Koreksi stok supaya tercatat di mutasi.</p>}
        <div className="flex justify-end gap-2 mt-2">
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <button type="submit" className="btn">
            Simpan
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ReceiveForm({ itemId, inventory, onClose, onSaved }) {
  const [f, setF] = useState({});
  const [err, setErr] = useState("");
  useEffect(() => {
    if (itemId === null) return;
    const it = inventory.find((i) => i.id === itemId) || inventory[0];
    setF({ itemId: it?.id || "", qty: "", cost: it?.cost || 0, expiresAt: isoDate(addDays(new Date(), 5)), supplier: "" });
    setErr("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemId]);
  if (itemId === null) return null;
  const it = inventory.find((i) => i.id === f.itemId);
  function save(e) {
    e.preventDefault();
    if (!(Number(f.qty) > 0)) return setErr("Isi jumlah yang diterima.");
    receiveStock(f.itemId, Number(f.qty), { cost: Number(f.cost), expiresAt: f.expiresAt, supplier: f.supplier });
    onSaved(it.name);
    onClose();
  }
  return (
    <Modal open onClose={onClose} title="Catat pembelian">
      <form onSubmit={save} className="grid gap-4" noValidate>
        <Field label="Bahan">
          <select className="input" value={f.itemId} onChange={(e) => setF({ ...f, itemId: e.target.value, cost: inventory.find((i) => i.id === e.target.value)?.cost || 0 })}>
            {inventory
              .slice()
              .sort((a, b) => a.name.localeCompare(b.name, "id"))
              .map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} (stok {fmtNum(i.qty, 2)} {i.unit})
                </option>
              ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label={`Jumlah diterima (${it?.unit || ""})`} error={err}>
            <input className="input" type="number" step="0.01" min="0" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} autoFocus />
          </Field>
          <Field label={`Harga per ${it?.unit || ""}`} hint="Harga rata-rata diperbarui otomatis">
            <input className="input" type="number" min="0" step="100" value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} />
          </Field>
          <Field label="Kedaluwarsa">
            <input className="input" type="date" value={f.expiresAt} onChange={(e) => setF({ ...f, expiresAt: e.target.value })} />
          </Field>
          <Field label="Pemasok">
            <input className="input" value={f.supplier} onChange={(e) => setF({ ...f, supplier: e.target.value })} placeholder="mis. Pasar Badung" />
          </Field>
        </div>
        {Number(f.qty) > 0 && <p className="text-[14px]">Total belanja <b className="font-mono">{fmtRp(Number(f.qty) * Number(f.cost))}</b></p>}
        <div className="flex justify-end gap-2 mt-2">
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <button type="submit" className="btn">
            Simpan pembelian
          </button>
        </div>
      </form>
    </Modal>
  );
}

function OpnameForm({ item, onClose, onSaved }) {
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("opname");
  useEffect(() => {
    if (item) {
      setQty(String(item.qty));
      setReason("opname");
    }
  }, [item]);
  if (!item) return null;
  return (
    <Modal open onClose={onClose} title={`Koreksi stok ${item.name}`} width={460}>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          adjustStock(item.id, Math.max(0, Number(qty)), reason);
          onSaved(item.name);
          onClose();
        }}
      >
        <p className="text-[14px] muted">
          Tercatat {fmtNum(item.qty, 2)} {item.unit}. Isi jumlah hasil hitung fisik.
        </p>
        <Field label={`Stok sebenarnya (${item.unit})`}>
          <input className="input" type="number" step="0.01" min="0" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
        </Field>
        <Field label="Alasan">
          <select className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
            <option value="opname">Hasil stock opname</option>
            <option value="rusak">Rusak atau busuk</option>
            <option value="terbuang">Terbuang saat persiapan</option>
            <option value="lainnya">Lainnya</option>
          </select>
        </Field>
        {(reason === "rusak" || reason === "terbuang") && <p className="hint">Sisa organik bisa dicatat di Circular Recovery agar tetap tersalurkan, bukan ke TPA.</p>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <button type="submit" className="btn">
            Simpan koreksi
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Moves({ moves, inventory }) {
  const names = Object.fromEntries(inventory.map((i) => [i.id, i]));
  const last = moves.slice(-150).reverse();
  if (!last.length)
    return (
      <Card>
        <Empty icon={ClipboardList} title="Belum ada mutasi">Penjualan, pembelian, dan koreksi stok tercatat di sini.</Empty>
      </Card>
    );
  return (
    <Card pad={false} className="overflow-x-auto">
      <table className="table min-w-[600px]">
        <thead>
          <tr>
            <th>Waktu</th>
            <th>Bahan</th>
            <th>Jenis</th>
            <th className="num">Perubahan</th>
            <th>Ref.</th>
          </tr>
        </thead>
        <tbody>
          {last.map((m) => (
            <tr key={m.id}>
              <td className="font-mono text-[12.5px]">{fmtDateTime(m.at)}</td>
              <td>{names[m.itemId]?.name || "Bahan terhapus"}</td>
              <td className="capitalize">{m.reason}</td>
              <td className="num" style={{ color: m.delta < 0 ? "var(--danger)" : "var(--brand)" }}>
                {m.delta > 0 ? "+" : ""}
                {fmtNum(m.delta, 3)} {names[m.itemId]?.unit || ""}
              </td>
              <td className="font-mono text-[12.5px] muted">{m.ref || ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

