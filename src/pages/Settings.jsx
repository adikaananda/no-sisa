import { useEffect, useRef, useState } from "react";
import { Upload, Download, RefreshCw, Trash2, KeyRound, Cloud, HardDrive } from "lucide-react";
import { Button, Card, Chip, Field, Modal, Notice, PageHead, Tabs, useToast } from "../components/ui";
import { useAuth, deviceChangePassword } from "../lib/auth";
import { useProfile, usePosSettings, useStored, PAY_METHODS, applyTemplate, clearOperationalData, exportWorkspace, importWorkspace, importSales } from "../lib/data";
import { setJSON, getSetting, KEYS } from "../lib/storage";
import { aiEngine, ENGINE_LABEL, GEMINI_MODELS, testGeminiKey } from "../lib/gemini";
import { parseSalesCSV, fetchCustomPOSSales } from "../lib/salesIntegration";
import { TEMPLATES } from "../lib/templates";
import { useQuery, navigate } from "../lib/router";
import { downloadFile, isoDate } from "../lib/format";

const TABS = [
  { id: "profil", label: "Profil usaha" },
  { id: "kasir", label: "Kasir" },
  { id: "ai", label: "AI" },
  { id: "integrasi", label: "Integrasi POS" },
  { id: "data", label: "Data" },
  { id: "akun", label: "Akun" },
];

export default function Settings() {
  const query = useQuery();
  const [tab, setTab] = useState(TABS.some((t) => t.id === query.get("tab")) ? query.get("tab") : "profil");
  return (
    <div>
      <PageHead title="Pengaturan" desc="Profil usaha, kasir, AI, integrasi, data, dan akun." />
      <div className="overflow-x-auto pb-1 mb-6">
        <Tabs label="Bagian pengaturan" value={tab} onChange={setTab} options={TABS} />
      </div>
      <div className="max-w-[860px]">
        {tab === "profil" && <ProfileTab />}
        {tab === "kasir" && <PosTab />}
        {tab === "ai" && <AiTab />}
        {tab === "integrasi" && <IntegrationTab />}
        {tab === "data" && <DataTab />}
        {tab === "akun" && <AccountTab />}
      </div>
    </div>
  );
}

function ProfileTab() {
  const profile = useProfile();
  const { updateSession } = useAuth();
  const toast = useToast();
  const [f, setF] = useState(profile);
  const set = (k, n) => (e) => setF({ ...f, [k]: n ? Number(e.target.value) : e.target.value });
  return (
    <Card>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          setJSON(KEYS.PROFILE, f);
          updateSession({ business: f.business });
          toast("Profil usaha disimpan.");
        }}
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Nama usaha">
            <input className="input" value={f.business} onChange={set("business")} required />
          </Field>
          <Field label="Jenis usaha">
            <select className="input" value={f.type} onChange={set("type")}>
              <option value="restoran">Restoran / warung</option>
              <option value="kafe">Kafe / kedai kopi</option>
              <option value="katering">Katering</option>
              <option value="cloud">Cloud kitchen</option>
              <option value="hotel">Hotel / resort</option>
            </select>
          </Field>
          <Field label="Kota">
            <input className="input" value={f.city} onChange={set("city")} />
          </Field>
          <Field label="WhatsApp usaha">
            <input className="input" value={f.phone} onChange={set("phone")} inputMode="tel" />
          </Field>
          <Field label="Jumlah outlet">
            <input className="input" type="number" min="1" value={f.outlets} onChange={set("outlets", true)} />
          </Field>
          <Field label="Rata-rata porsi per hari">
            <input className="input" type="number" min="0" value={f.dailyPortions} onChange={set("dailyPortions", true)} />
          </Field>
        </div>
        <Field label="Alamat (tampil di struk)">
          <input className="input" value={f.address} onChange={set("address")} />
        </Field>
        <button type="submit" className="btn w-fit">
          Simpan profil
        </button>
      </form>
    </Card>
  );
}

function PosTab() {
  const pos = usePosSettings();
  const toast = useToast();
  const [f, setF] = useState(pos);
  return (
    <Card>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!f.methods.length) return toast("Pilih minimal satu metode bayar.", "error");
          setJSON(KEYS.POS_SETTINGS, f);
          toast("Pengaturan kasir disimpan.");
        }}
      >
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Pajak (%)">
            <input className="input" type="number" min="0" max="20" step="0.5" value={f.taxPct} onChange={(e) => setF({ ...f, taxPct: Number(e.target.value) })} />
          </Field>
          <Field label="Service (%)">
            <input className="input" type="number" min="0" max="20" step="0.5" value={f.servicePct} onChange={(e) => setF({ ...f, servicePct: Number(e.target.value) })} />
          </Field>
          <Field label="Nama kasir default">
            <input className="input" value={f.cashier} onChange={(e) => setF({ ...f, cashier: e.target.value })} />
          </Field>
        </div>
        <fieldset>
          <legend className="label mb-2">Metode pembayaran</legend>
          <div className="grid sm:grid-cols-2 gap-2">
            {PAY_METHODS.map((m) => (
              <label key={m.id} className="check rounded-[12px] border border-[var(--line-strong)] px-3 py-3">
                <input type="checkbox" checked={f.methods.includes(m.id)} onChange={(e) => setF({ ...f, methods: e.target.checked ? [...f.methods, m.id] : f.methods.filter((x) => x !== m.id) })} />
                {m.label}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Pesan di bawah struk">
          <input className="input" value={f.footer} onChange={(e) => setF({ ...f, footer: e.target.value })} />
        </Field>
        <Notice>Pembayaran non-tunai diproses di mesin EDC atau QRIS yang sudah Anda miliki. Kasir No Sisa mencatat metode dan nominalnya untuk rekap kas.</Notice>
        <button type="submit" className="btn w-fit">
          Simpan pengaturan kasir
        </button>
      </form>
    </Card>
  );
}

function AiTab() {
  const toast = useToast();
  const [engine, setEngine] = useState(null);
  const [key, setKey] = useState(() => getSetting(KEYS.GEMINI_API_KEY, ""));
  const [model, setModel] = useState(() => getSetting(KEYS.GEMINI_MODEL, GEMINI_MODELS[0].id));
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    aiEngine().then(setEngine);
  }, [key]);
  return (
    <div className="grid gap-4">
      <Card>
        <p className="stat-label">Mesin aktif</p>
        <p className="mt-2 flex items-center gap-2 flex-wrap">
          <span className="font-display text-[24px] font-bold tracking-[-0.02em]">{engine ? ENGINE_LABEL[engine] : "Memeriksa"}</span>
          {engine === "gemini-server" && <Chip>Dikelola server</Chip>}
        </p>
        <p className="text-[14px] muted mt-2 max-w-[64ch]">
          Prediksi porsi, saran belanja, dan menu dari bahan berisiko selalu berjalan dengan Mesin No Sisa di perangkat ini. Gemini menambah ide menu yang lebih beragam dan analisis jalur sisa yang lebih rinci.
        </p>
      </Card>
      {engine !== "gemini-server" && (
        <Card>
          <h2 className="h2">Hubungkan Gemini</h2>
          <p className="text-[14px] muted mt-1 mb-4">
            Buat kunci di Google AI Studio. Kunci disimpan hanya di perangkat ini dan tidak ikut sinkron cloud. Untuk pemakaian tim, minta admin memasang kunci di server (GEMINI_API_KEY).
          </p>
          <div className="grid sm:grid-cols-[2fr_1fr] gap-4">
            <Field label="Kunci API Gemini">
              <input className="input font-mono" type="password" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" />
            </Field>
            <Field label="Model">
              <select className="input" value={model} onChange={(e) => setModel(e.target.value)}>
                {GEMINI_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <Button
              onClick={() => {
                setJSON(KEYS.GEMINI_API_KEY, key.trim());
                setJSON(KEYS.GEMINI_MODEL, model);
                toast(key.trim() ? "Kunci Gemini disimpan." : "Kunci dihapus. Kembali ke Mesin No Sisa.");
                aiEngine().then(setEngine);
              }}
            >
              Simpan
            </Button>
            <Button
              variant="ghost"
              disabled={!key || busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await testGeminiKey({ apiKey: key.trim(), model });
                  toast("Koneksi Gemini berhasil.");
                } catch (e) {
                  toast(e.message, "error");
                }
                setBusy(false);
              }}
            >
              {busy ? "Menguji" : "Uji koneksi"}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

function IntegrationTab() {
  const toast = useToast();
  const fileRef = useRef(null);
  const [endpoint, setEndpoint] = useState(() => getSetting(KEYS.POS_ENDPOINT, ""));
  const [apiKey, setApiKey] = useState(() => getSetting(KEYS.POS_API_KEY, ""));
  const lastSync = useStored(KEYS.POS_LAST_SYNC, null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  function report(r, source) {
    setResult(r);
    setJSON(KEYS.POS_LAST_SYNC, { at: new Date().toISOString(), source, count: r.count });
    toast(`${r.count} baris penjualan diimpor.`);
  }

  return (
    <div className="grid gap-4">
      <Card>
        <h2 className="h2">Impor CSV dari POS lain</h2>
        <p className="text-[14px] muted mt-1">
          Ekspor laporan penjualan per menu dari Moka, Pawoon, Olsera, majoo, ESB, atau POS lain. Kolom wajib: <code className="font-mono">menu</code> dan <code className="font-mono">qty</code>; opsional <code className="font-mono">price</code> dan <code className="font-mono">date</code> (YYYY-MM-DD). Nama menu harus sama dengan di No Sisa.
        </p>
        <div className="flex flex-wrap gap-2 mt-4">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            aria-label="Pilih file CSV"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const rows = parseSalesCSV(await file.text());
                report(importSales(rows), `CSV ${file.name}`);
              } catch (er) {
                toast(er.message, "error");
              }
              e.target.value = "";
            }}
          />
          <Button icon={Upload} onClick={() => fileRef.current?.click()}>
            Pilih file CSV
          </Button>
          <Button variant="ghost" icon={Download} onClick={() => downloadFile("contoh-impor-penjualan.csv", `menu,qty,price,date\nNasi goreng kampung,32,25000,${isoDate()}\nEs teh manis,40,6000,${isoDate()}\n`)}>
            Unduh format CSV
          </Button>
        </div>
      </Card>
      <Card>
        <h2 className="h2">Endpoint REST</h2>
        <p className="text-[14px] muted mt-1 mb-4">
          Untuk POS atau ERP internal. Endpoint harus HTTPS, mengizinkan CORS, dan mengembalikan array <code className="font-mono">{"[{ menu, qty, price?, date? }]"}</code>.
        </p>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="URL endpoint">
            <input className="input font-mono" value={endpoint} onChange={(e) => setEndpoint(e.target.value)} placeholder="https://pos.usaha-anda.id/api/sales" />
          </Field>
          <Field label="Token (opsional)">
            <input className="input font-mono" type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} autoComplete="off" />
          </Field>
        </div>
        <Button
          className="mt-4"
          icon={RefreshCw}
          disabled={busy || !endpoint}
          onClick={async () => {
            setBusy(true);
            setJSON(KEYS.POS_ENDPOINT, endpoint);
            setJSON(KEYS.POS_API_KEY, apiKey);
            try {
              report(importSales(await fetchCustomPOSSales({ endpoint, apiKey })), "REST");
            } catch (er) {
              toast(er.message, "error");
            }
            setBusy(false);
          }}
        >
          {busy ? "Mengambil data" : "Simpan dan tarik penjualan"}
        </Button>
      </Card>
      {(result || lastSync) && (
        <Notice tone={result?.unknown?.length ? "warn" : "info"}>
          {lastSync && (
            <p>
              Impor terakhir: {new Date(lastSync.at).toLocaleString("id-ID")} dari {lastSync.source}, {lastSync.count} baris.
            </p>
          )}
          {result?.unknown?.length > 0 && <p className="mt-1">Menu tidak dikenali dan dilewati: {result.unknown.join(", ")}. Tambahkan menu dengan nama yang sama lalu impor ulang.</p>}
        </Notice>
      )}
    </div>
  );
}

function DataTab() {
  const toast = useToast();
  const fileRef = useRef(null);
  const [confirm, setConfirm] = useState(null); // {kind, template?}
  const [typed, setTyped] = useState("");
  return (
    <div className="grid gap-4">
      <Card>
        <h2 className="h2">Cadangan</h2>
        <p className="text-[14px] muted mt-1 mb-4">Unduh seluruh data workspace sebagai satu file JSON, atau pulihkan dari file cadangan.</p>
        <div className="flex flex-wrap gap-2">
          <Button icon={Download} onClick={() => downloadFile(`nosisa-cadangan-${isoDate()}.json`, JSON.stringify(exportWorkspace(), null, 2), "application/json")}>
            Unduh cadangan
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Pilih file cadangan"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                importWorkspace(JSON.parse(await file.text()));
                toast("Data dipulihkan dari cadangan.");
              } catch (er) {
                toast(er.message || "File tidak valid.", "error");
              }
              e.target.value = "";
            }}
          />
          <Button variant="ghost" icon={Upload} onClick={() => fileRef.current?.click()}>
            Pulihkan
          </Button>
        </div>
      </Card>
      <Card>
        <h2 className="h2">Template dapur</h2>
        <p className="text-[14px] muted mt-1 mb-4">Ganti bahan, menu, dan riwayat penjualan dengan template. Data operasional saat ini akan tertimpa.</p>
        <div className="grid sm:grid-cols-3 gap-3">
          {Object.entries(TEMPLATES).map(([id, t]) => (
            <button key={id} type="button" className="card card-link p-4 text-left" onClick={() => setConfirm({ kind: "template", template: id })}>
              <span className="block font-semibold">{t.label}</span>
              <span className="block text-[13px] muted mt-1">{t.blurb}</span>
            </button>
          ))}
        </div>
      </Card>
      <Card className="!border-[#f3c4bd]">
        <h2 className="h2">Kosongkan data operasional</h2>
        <p className="text-[14px] muted mt-1 mb-4">Menghapus bahan, menu, transaksi, rencana produksi, dan catatan sisa. Profil dan akun tetap ada.</p>
        <Button variant="danger" icon={Trash2} onClick={() => setConfirm({ kind: "clear" })}>
          Kosongkan data
        </Button>
      </Card>
      <Modal
        open={!!confirm}
        onClose={() => {
          setConfirm(null);
          setTyped("");
        }}
        title={confirm?.kind === "clear" ? "Kosongkan semua data operasional?" : `Pakai template ${TEMPLATES[confirm?.template]?.label.toLowerCase() || ""}?`}
        width={460}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              disabled={typed.trim().toUpperCase() !== "HAPUS"}
              onClick={() => {
                if (confirm.kind === "clear") {
                  clearOperationalData();
                  toast("Data operasional dikosongkan.");
                } else {
                  applyTemplate(confirm.template);
                  toast("Template diterapkan.");
                  navigate("/app");
                }
                setConfirm(null);
                setTyped("");
              }}
            >
              Lanjutkan
            </Button>
          </>
        }
      >
        <p className="text-[14px] muted">Tindakan ini tidak bisa dibatalkan. Unduh cadangan dulu bila ragu. Ketik HAPUS untuk melanjutkan.</p>
        <label className="field mt-4">
          <span>Konfirmasi</span>
          <input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus />
        </label>
      </Modal>
    </div>
  );
}

function AccountTab() {
  const { session, updateSession, cloud, signOut } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(session?.name || "");
  const [pw, setPw] = useState({ current: "", next: "" });
  return (
    <div className="grid gap-4">
      <Card>
        <div className="flex items-center gap-3">
          {cloud ? <Cloud size={20} className="text-[var(--brand)]" /> : <HardDrive size={20} className="text-[var(--brand)]" />}
          <p className="font-semibold">{cloud ? "Mode cloud: data tersinkron ke server" : "Mode perangkat: data tersimpan di browser ini"}</p>
        </div>
        <p className="text-[14px] muted mt-2 max-w-[66ch]">
          {cloud
            ? "Masuk dari perangkat lain dengan email yang sama untuk melihat data yang sama."
            : "Cocok untuk satu kasir di satu perangkat. Untuk banyak perangkat, aktifkan sinkron cloud (paket Rimbun) atau unduh cadangan secara berkala."}
        </p>
      </Card>
      <Card>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            updateSession({ name: name.trim() || session.name });
            toast("Nama diperbarui.");
          }}
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Nama">
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Email">
              <input className="input" value={session?.email || ""} readOnly />
            </Field>
          </div>
          <button type="submit" className="btn w-fit">
            Simpan
          </button>
        </form>
      </Card>
      {!cloud && (
        <Card>
          <h2 className="h2 flex items-center gap-2">
            <KeyRound size={18} /> Ganti kata sandi
          </h2>
          <form
            className="grid sm:grid-cols-2 gap-4 mt-4"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await deviceChangePassword(session.email, pw.current, pw.next);
                setPw({ current: "", next: "" });
                toast("Kata sandi diganti.");
              } catch (er) {
                toast(er.message, "error");
              }
            }}
          >
            <Field label="Kata sandi saat ini">
              <input className="input" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
            </Field>
            <Field label="Kata sandi baru" hint="Minimal 8 karakter">
              <input className="input" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
            </Field>
            <button type="submit" className="btn w-fit">
              Ganti kata sandi
            </button>
          </form>
        </Card>
      )}
      <Button
        variant="danger"
        className="w-fit"
        onClick={async () => {
          await signOut();
          navigate("/masuk", { replace: true });
        }}
      >
        Keluar dari akun
      </Button>
    </div>
  );
}
