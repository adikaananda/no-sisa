import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, ChefHat, Sparkles, Loader2, Leaf, ScanLine } from "lucide-react";
import { Button, Card, Chip, Empty, Field, Modal, Notice, PageHead, Tabs, useToast } from "../components/ui";
import { useInventory, useMenus, useProfile, upsertMenu, deleteMenu, itemMap, recipeCost, portionsAvailable, MENU_CATEGORIES } from "../lib/data";
import { useOutlook } from "../lib/alerts";
import { localMenuPlan } from "../lib/forecast";
import { aiEngine, ENGINE_LABEL, generateMenuPlan } from "../lib/gemini";
import { getJSON, setJSON, KEYS } from "../lib/storage";
import { navigate, useQuery } from "../lib/router";
import { fmtRp, fmtNum, fmtDateTime } from "../lib/format";

export default function Menus() {
  const query = useQuery();
  const [tab, setTab] = useState(query.get("tab") === "ai" ? "ai" : "daftar");
  const [edit, setEdit] = useState(null);
  const menus = useMenus();
  const inventory = useInventory();
  const toast = useToast();
  const [q] = useState(query.get("q") || "");
  const [del, setDel] = useState(null);

  useEffect(() => {
    if (query.get("new")) {
      setEdit({});
      navigate("/app/menu", { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <PageHead
        title="Menu & resep"
        desc="Resep menentukan bahan yang dipotong kasir per porsi, sekaligus menghitung food cost dan margin."
        actions={
          <>
            <Tabs label="Bagian menu" value={tab} onChange={setTab} options={[{ id: "daftar", label: `Daftar menu (${menus.length})` }, { id: "ai", label: "Menu dari bahan berisiko" }]} />
            {tab === "daftar" && (
              <Button icon={Plus} onClick={() => setEdit({})}>
                Tambah menu
              </Button>
            )}
          </>
        }
      />
      {tab === "daftar" ? (
        <MenuList menus={menus} inventory={inventory} q={q} onEdit={setEdit} onDelete={setDel} />
      ) : (
        <AiPlanner onCreate={(draft) => setEdit(draft)} />
      )}
      <MenuForm menu={edit} inventory={inventory} onClose={() => setEdit(null)} onSaved={(n) => toast(`${n} tersimpan dan langsung tampil di kasir.`)} />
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
                deleteMenu(del.id);
                toast(`${del.name} dihapus.`);
                setDel(null);
              }}
            >
              Hapus menu
            </Button>
          </>
        }
      >
        <p className="muted text-[14px]">Menu hilang dari kasir. Transaksi lama tetap tersimpan di laporan.</p>
      </Modal>
    </div>
  );
}

function MenuList({ menus, inventory, q, onEdit, onDelete }) {
  const inv = useMemo(() => itemMap(inventory), [inventory]);
  const list = menus.filter((m) => m.name.toLowerCase().includes(q.toLowerCase()));
  if (!menus.length)
    return (
      <Card>
        <Empty icon={ChefHat} title="Belum ada menu" action={<Button onClick={() => onEdit({})}>Tambah menu pertama</Button>}>
          Isi nama, harga jual, dan resep per porsi. Kasir memakai resep ini untuk memotong stok.
        </Empty>
      </Card>
    );
  return (
    <Card pad={false} className="overflow-x-auto">
      <table className="table min-w-[780px]">
        <thead>
          <tr>
            <th>Menu</th>
            <th className="num">Harga jual</th>
            <th className="num">Food cost</th>
            <th className="num">Margin</th>
            <th className="num">Bisa dibuat</th>
            <th>Status</th>
            <th>
              <span className="sr-only">Aksi</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {list.map((m) => {
            const cost = recipeCost(m, inv);
            const margin = m.price ? Math.round(((m.price - cost) / m.price) * 100) : 0;
            const can = portionsAvailable(m, inv);
            return (
              <tr key={m.id}>
                <td>
                  <span className="block font-semibold">{m.name}</span>
                  <span className="block text-[12.5px] muted">
                    {m.category} · {m.recipe?.length || 0} bahan
                  </span>
                </td>
                <td className="num">{fmtRp(m.price)}</td>
                <td className="num">{cost ? fmtRp(cost) : "-"}</td>
                <td className="num">
                  <span style={{ color: margin < 55 ? "#b45c00" : "var(--brand)" }}>{cost ? `${margin}%` : "-"}</span>
                </td>
                <td className="num">{can === Infinity ? "-" : `${can} porsi`}</td>
                <td>{m.active === false ? <Chip tone="muted">Nonaktif</Chip> : can === 0 ? <Chip tone="danger">Bahan habis</Chip> : <Chip>Dijual</Chip>}</td>
                <td className="text-right whitespace-nowrap">
                  <button type="button" className="btn btn-quiet btn-sm btn-icon" onClick={() => onEdit(m)} aria-label={`Ubah ${m.name}`}>
                    <Pencil size={15} />
                  </button>
                  <button type="button" className="btn btn-quiet btn-sm btn-icon" onClick={() => onDelete(m)} aria-label={`Hapus ${m.name}`}>
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}

function MenuForm({ menu, inventory, onClose, onSaved }) {
  const [f, setF] = useState(null);
  const [err, setErr] = useState({});
  useEffect(() => {
    if (menu) setF({ name: "", category: "Makanan", price: 0, active: true, recipe: [], ...menu });
    setErr({});
  }, [menu]);
  const inv = useMemo(() => itemMap(inventory), [inventory]);
  if (!menu || !f) return null;
  const cost = recipeCost(f, inv);
  const sorted = inventory.slice().sort((a, b) => a.name.localeCompare(b.name, "id"));
  function save(e) {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = "Isi nama menu.";
    if (!(f.price > 0)) er.price = "Isi harga jual.";
    setErr(er);
    if (Object.keys(er).length) return;
    const recipe = f.recipe.filter((r) => r.itemId && r.qty > 0);
    upsertMenu({ id: f.id, name: f.name.trim(), category: f.category, price: Number(f.price), active: f.active, recipe });
    onSaved(f.name.trim());
    onClose();
  }
  return (
    <Modal open onClose={onClose} title={f.id ? `Ubah ${menu.name}` : "Tambah menu"} width={640}>
      <form onSubmit={save} className="grid gap-4" noValidate>
        <div className="grid sm:grid-cols-[2fr_1fr_1fr] gap-4">
          <Field label="Nama menu" error={err.name}>
            <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus aria-invalid={!!err.name} />
          </Field>
          <Field label="Kategori">
            <select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
              {MENU_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Harga jual" error={err.price}>
            <input className="input" type="number" min="0" step="500" value={f.price || ""} onChange={(e) => setF({ ...f, price: Number(e.target.value) })} aria-invalid={!!err.price} />
          </Field>
        </div>
        <fieldset>
          <legend className="label mb-2">Resep per porsi</legend>
          {inventory.length === 0 && <Notice>Tambahkan bahan di halaman Stok dulu agar resep bisa dihubungkan ke stok.</Notice>}
          <ul className="grid gap-2">
            {f.recipe.map((r, k) => (
              <li key={k} className="grid grid-cols-[1fr_120px_40px] gap-2 items-center">
                <label>
                  <span className="sr-only">Bahan {k + 1}</span>
                  <select className="input" value={r.itemId} onChange={(e) => setF({ ...f, recipe: f.recipe.map((x, j) => (j === k ? { ...x, itemId: e.target.value } : x)) })}>
                    <option value="">Pilih bahan</option>
                    {sorted.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="relative">
                  <span className="sr-only">Jumlah</span>
                  <input className="input !pr-12" type="number" step="0.001" min="0" value={r.qty} onChange={(e) => setF({ ...f, recipe: f.recipe.map((x, j) => (j === k ? { ...x, qty: Number(e.target.value) } : x)) })} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] muted">{inv[r.itemId]?.unit || ""}</span>
                </label>
                <button type="button" className="btn btn-quiet btn-icon btn-sm" onClick={() => setF({ ...f, recipe: f.recipe.filter((_, j) => j !== k) })} aria-label="Hapus bahan dari resep">
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-ghost btn-sm mt-2" onClick={() => setF({ ...f, recipe: [...f.recipe, { itemId: "", qty: 0 }] })} disabled={!inventory.length}>
            <Plus size={15} /> Tambah bahan ke resep
          </button>
        </fieldset>
        <div className="rounded-[12px] bg-[var(--color-leaf-50)] border border-[var(--line)] px-4 py-3 grid grid-cols-3 gap-2 text-[14px]">
          <span>
            <span className="block muted text-[12px]">Food cost</span>
            <b className="font-mono">{fmtRp(cost)}</b>
          </span>
          <span>
            <span className="block muted text-[12px]">Margin kotor</span>
            <b className="font-mono">{f.price ? `${Math.round(((f.price - cost) / f.price) * 100)}%` : "-"}</b>
          </span>
          <label className="check self-center justify-self-end">
            <input type="checkbox" checked={f.active !== false} onChange={(e) => setF({ ...f, active: e.target.checked })} />
            Dijual
          </label>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <button type="submit" className="btn">
            Simpan menu
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AiPlanner({ onCreate }) {
  const outlook = useOutlook();
  const menus = useMenus();
  const inventory = useInventory();
  const profile = useProfile();
  const toast = useToast();
  const [engine, setEngine] = useState(null);
  const [portions, setPortions] = useState(Math.max(10, Math.round((profile.dailyPortions || 100) / 5)));
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(() => getJSON(KEYS.MENU_PLAN_HISTORY, [])[0] || null);
  const [err, setErr] = useState("");
  useEffect(() => {
    aiEngine().then(setEngine);
  }, []);

  const risky = outlook.items.filter((i) => i.surplus > 0 || (i.toExpiry !== null && i.toExpiry <= 2 && i.qty > 0)).sort((a, b) => (a.toExpiry ?? 99) - (b.toExpiry ?? 99));

  async function run() {
    setBusy(true);
    setErr("");
    let plan;
    let used = "lokal";
    try {
      if (engine && engine !== "lokal") {
        const ingredients = outlook.items
          .filter((i) => i.qty > 0)
          .map((i) => `- ${i.name}: ${fmtNum(i.qty, 2)} ${i.unit}${i.toExpiry !== null ? `, kedaluwarsa ${i.toExpiry} hari lagi` : ""}${i.surplus > 0 ? ` (BERISIKO: ${fmtNum(i.surplus, 2)} ${i.unit} tidak terpakai)` : ""}`)
          .join("\n");
        plan = await generateMenuPlan({ ingredients, portions, notes: `${notes}\nMenu yang sudah dijual: ${menus.map((m) => m.name).join(", ")}` });
        used = engine;
      }
    } catch (e) {
      setErr(`${e.message} Hasil di bawah memakai Mesin No Sisa.`);
    }
    if (!plan) plan = localMenuPlan({ outlookItems: outlook.items, ownMenus: menus, portions });
    const entry = { at: new Date().toISOString(), engine: used, portions, ...plan };
    setResult(entry);
    setJSON(KEYS.MENU_PLAN_HISTORY, [entry, ...getJSON(KEYS.MENU_PLAN_HISTORY, [])].slice(0, 20));
    setBusy(false);
  }

  function toDraft(m) {
    if (m.own_menu_id) {
      navigate("/app/kasir");
      return;
    }
    const recipe = [];
    for (const name of m.main_ingredients || []) {
      const it = inventory.find((i) => i.name.toLowerCase() === String(name).toLowerCase() || String(name).toLowerCase().includes(i.name.toLowerCase().split(" ")[0]));
      if (it && !recipe.some((r) => r.itemId === it.id)) recipe.push({ itemId: it.id, qty: it.unit === "kg" || it.unit === "L" ? 0.1 : 1 });
    }
    onCreate({ name: m.name, category: "Makanan", price: 0, active: true, recipe });
    toast("Draf menu dibuat. Lengkapi harga dan takaran resep.");
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)] items-start">
      <Card>
        <h2 className="h2">Bahan berisiko</h2>
        <p className="text-[13px] muted mt-1">Tidak habis sebelum kedaluwarsa menurut prediksi penjualan.</p>
        {risky.length === 0 ? (
          <p className="text-[14px] mt-5 rounded-[12px] bg-[var(--color-leaf-100)] px-4 py-3">Tidak ada bahan berisiko saat ini. Rekomendasi tetap bisa disusun dari stok yang ada.</p>
        ) : (
          <ul className="mt-4 grid gap-2">
            {risky.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-2 text-[14px]">
                <span className="truncate">{i.name}</span>
                <span className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[12.5px] muted">
                    {fmtNum(i.surplus || i.qty, 2)} {i.unit}
                  </span>
                  <Chip tone={i.toExpiry <= 1 ? "danger" : "amber"}>{i.toExpiry <= 0 ? "Hari ini" : `${i.toExpiry} hr`}</Chip>
                </span>
              </li>
            ))}
          </ul>
        )}
        <hr className="my-5 border-[var(--line)]" />
        <div className="grid gap-4">
          <Field label="Target porsi per menu">
            <input className="input" type="number" min="1" value={portions} onChange={(e) => setPortions(Number(e.target.value))} />
          </Field>
          <Field label="Catatan untuk AI" hint="mis. tanpa santan, menu sarapan, untuk katering kantor">
            <textarea className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <button type="button" className="btn btn-lg" onClick={run} disabled={busy || !inventory.length}>
            {busy ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
            {busy ? "Menyusun menu" : "Susun rekomendasi"}
          </button>
          <p className="text-[12.5px] muted">Mesin: {engine ? ENGINE_LABEL[engine] : "memeriksa"}{engine === "lokal" ? ". Aktifkan Gemini di Pengaturan untuk ide menu yang lebih beragam." : ""}</p>
        </div>
      </Card>

      <div className="grid gap-4">
        {err && <Notice tone="warn">{err}</Notice>}
        {!result ? (
          <Card>
            <Empty icon={Sparkles} title="Belum ada rekomendasi">
              Tekan Susun rekomendasi. Menu Anda sendiri yang memakai bahan berisiko diprioritaskan, lalu ide menu baru dari bahan yang sama.
            </Empty>
          </Card>
        ) : (
          <>
            <p className="text-[13px] muted">
              Disusun {fmtDateTime(result.at)} oleh {ENGINE_LABEL[result.engine] || "Mesin No Sisa"} untuk {result.portions} porsi per menu.
            </p>
            {result.menus.length === 0 && (
              <Card>
                <Empty icon={Leaf} title="Tidak ada menu yang cocok">Stok berisiko terlalu sedikit untuk disusun menjadi menu. Pantau lagi besok.</Empty>
              </Card>
            )}
            {result.menus.map((m, k) => (
              <Card key={k}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-[21px] font-bold tracking-[-0.02em]">{m.name}</h3>
                      {m.own_menu_id ? <Chip tone="forest">Menu Anda</Chip> : <Chip tone="gold">Ide baru</Chip>}
                      {m.uses_expiring_stock && <Chip tone="amber">Memakai bahan berisiko</Chip>}
                    </div>
                    <p className="mt-2 text-[14.5px] max-w-[62ch]">{m.description}</p>
                  </div>
                  <Button variant={m.own_menu_id ? "" : "ghost"} size="sm" icon={m.own_menu_id ? ScanLine : Plus} onClick={() => toDraft(m)}>
                    {m.own_menu_id ? "Dorong di kasir" : "Jadikan menu"}
                  </Button>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {(m.main_ingredients || []).map((x) => (
                    <span key={x} className="chip chip-muted">
                      {x}
                    </span>
                  ))}
                </div>
                <dl className="mt-4 grid grid-cols-4 gap-2 max-w-[420px]">
                  {[
                    ["Kalori", m.nutrition?.calories_kcal, "kkal"],
                    ["Protein", m.nutrition?.protein_g, "g"],
                    ["Karbo", m.nutrition?.carbs_g, "g"],
                    ["Lemak", m.nutrition?.fat_g, "g"],
                  ].map(([l, v, u]) => (
                    <div key={l} className="rounded-[10px] bg-[var(--color-leaf-50)] border border-[var(--line)] px-2.5 py-2">
                      <dt className="text-[11.5px] muted">{l}</dt>
                      <dd className="font-mono text-[14px] font-medium">
                        {Math.round(v || 0)}
                        <span className="text-[11px] muted"> {u}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
                {m.waste_reduction_note && <p className="mt-3 text-[13.5px] text-[var(--brand)] font-medium">{m.waste_reduction_note}</p>}
              </Card>
            ))}
            {result.procurement_tip && (
              <Notice>
                <b>Saran belanja:</b> {result.procurement_tip}
              </Notice>
            )}
            <p className="text-[12px] muted">Nilai gizi adalah perkiraan per porsi dari tabel komposisi umum, bukan hasil uji laboratorium.</p>
          </>
        )}
      </div>
    </div>
  );
}
