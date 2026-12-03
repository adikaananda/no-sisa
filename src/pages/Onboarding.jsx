import { useState } from "react";
import { ArrowLeft, Check, LocateFixed, Store, Coffee, Soup, Building2, ChefHat } from "lucide-react";
import RingCanvas from "../three/RingCanvas";
import LogoMark from "../components/LogoMark";
import { Field } from "../components/ui";
import { useAuth } from "../lib/auth";
import { setJSON, KEYS, getJSON } from "../lib/storage";
import { applyTemplate, DEFAULT_POS, DEFAULT_PROFILE, PAY_METHODS } from "../lib/data";
import { TEMPLATES } from "../lib/templates";
import { navigate } from "../lib/router";
import { DEFAULT_KITCHEN_LOCATION } from "../lib/circularRecovery";

const TYPES = [
  { id: "restoran", label: "Restoran / warung", icon: Store },
  { id: "kafe", label: "Kafe / kedai kopi", icon: Coffee },
  { id: "katering", label: "Katering", icon: Soup },
  { id: "cloud", label: "Cloud kitchen", icon: ChefHat },
  { id: "hotel", label: "Hotel / resort", icon: Building2 },
];

const CITIES = {
  Denpasar: [-8.6705, 115.2126],
  Badung: [-8.5819, 115.1771],
  Gianyar: [-8.5443, 115.3253],
  Tabanan: [-8.5376, 115.1247],
  Jakarta: [-6.2088, 106.8456],
  Bandung: [-6.9175, 107.6191],
  Yogyakarta: [-7.7956, 110.3695],
  Surabaya: [-7.2575, 112.7521],
};

const STEPS = [
  { t: "Profil usaha", d: "Supaya prediksi dan laporan memakai satuan dan skala yang tepat." },
  { t: "Isi dapur", d: "Mulai dari template yang paling mirip dengan dapur Anda, atau dari nol." },
  { t: "Kasir", d: "Atur cara bayar dan biaya tambahan yang muncul di struk." },
  { t: "Penyaluran sisa", d: "Lokasi dapur dipakai untuk mencari mitra pengolah terdekat." },
  { t: "Siap dipakai", d: "Dapur Anda sudah tersusun. Tinggal mulai." },
];
const FILL = [0, 2, 3, 5, 6];

export default function Onboarding() {
  const { session, updateSession } = useAuth();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState(() => ({
    ...DEFAULT_PROFILE,
    business: session?.business || "",
    ...getJSON(KEYS.PROFILE, {}),
  }));
  const [seed, setSeed] = useState("template");
  const [pos, setPos] = useState(DEFAULT_POS);
  const [loc, setLoc] = useState(() => getJSON(KEYS.CR_KITCHEN_LOCATION, DEFAULT_KITCHEN_LOCATION));
  const [err, setErr] = useState("");
  const [locating, setLocating] = useState(false);
  const templateKind = profile.type === "kafe" ? "kafe" : profile.type === "katering" || profile.type === "cloud" ? "katering" : "restoran";

  function next() {
    setErr("");
    if (step === 0) {
      if (!profile.business.trim()) return setErr("Isi nama usaha.");
      setJSON(KEYS.PROFILE, profile);
      if (profile.business !== session?.business) updateSession({ business: profile.business });
    }
    if (step === 1) {
      if (seed === "template") applyTemplate(templateKind);
    }
    if (step === 2) {
      if (!pos.methods.length) return setErr("Pilih minimal satu metode pembayaran.");
      setJSON(KEYS.POS_SETTINGS, pos);
    }
    if (step === 3) setJSON(KEYS.CR_KITCHEN_LOCATION, loc);
    setStep((s) => s + 1);
  }

  function finish() {
    setJSON(KEYS.PLAN, { id: "tunas", status: "pilot", since: new Date().toISOString() });
    setJSON(KEYS.ONBOARDING, { done: true, at: new Date().toISOString(), seed });
    navigate("/app", { replace: true });
  }

  function locate() {
    if (!navigator.geolocation) return setErr("Browser tidak mendukung lokasi. Pilih kota.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLoc({ lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5), label: "Lokasi dapur (GPS)" });
        setLocating(false);
      },
      () => {
        setErr("Izin lokasi ditolak. Pilih kota dari daftar.");
        setLocating(false);
      },
      { timeout: 8000 }
    );
  }

  const set = (k) => (e) => setProfile({ ...profile, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });

  return (
    <div className="min-h-dvh grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] bg-white">
      <main className="order-2 lg:order-1 flex flex-col px-5 sm:px-10 lg:px-16 py-8">
        <div className="flex items-center gap-3">
          <LogoMark size={34} />
          <span className="font-display font-bold text-[18px] text-[var(--brand)]">No Sisa</span>
          <span className="ml-auto text-[13px] muted tabular">Langkah {step + 1} dari {STEPS.length}</span>
        </div>
        <ol className="mt-6 grid grid-cols-5 gap-1.5" aria-label="Progres">
          {STEPS.map((s, i) => (
            <li key={s.t} className="h-1.5 rounded-full overflow-hidden bg-[#e6eee5]">
              <span className="block h-full bg-[var(--brand)] origin-left transition-transform duration-500" style={{ transform: `scaleX(${i <= step ? 1 : 0})` }} />
              <span className="sr-only">{s.t}{i < step ? " (selesai)" : i === step ? " (sekarang)" : ""}</span>
            </li>
          ))}
        </ol>

        <div className="flex-1 max-w-[560px] w-full mt-10" key={step}>
          <div className="page-enter">
            <h1 className="font-display text-[clamp(30px,3.2vw,42px)] leading-[1.02] tracking-[-0.035em] font-bold">
              {step === 0 ? `Halo ${session?.name?.split(" ")[0] || ""}, kita siapkan dapurnya.` : STEPS[step].t}
            </h1>
            <p className="mt-3 muted text-[16px]">{STEPS[step].d}</p>

            <div className="mt-8 grid gap-5">
              {step === 0 && (
                <>
                  <Field label="Nama usaha">
                    <input className="input" value={profile.business} onChange={set("business")} autoFocus placeholder="mis. Warung Bu Made" />
                  </Field>
                  <fieldset>
                    <legend className="label mb-2">Jenis usaha</legend>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {TYPES.map((t) => (
                        <label key={t.id} className={`cursor-pointer rounded-[12px] border p-3 flex items-center gap-2.5 text-[14px] font-medium transition-colors ${profile.type === t.id ? "border-[var(--brand)] bg-[var(--color-leaf-100)]" : "border-[var(--line-strong)] hover:border-[var(--brand)]"}`}>
                          <input type="radio" name="type" className="sr-only" checked={profile.type === t.id} onChange={() => setProfile({ ...profile, type: t.id })} />
                          <t.icon size={18} className="text-[var(--brand)] shrink-0" aria-hidden="true" />
                          {t.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <Field label="Kota">
                      <input className="input" value={profile.city} onChange={set("city")} />
                    </Field>
                    <Field label="Jumlah outlet">
                      <input className="input" type="number" min="1" value={profile.outlets} onChange={set("outlets")} />
                    </Field>
                    <Field label="Porsi per hari">
                      <input className="input" type="number" min="0" value={profile.dailyPortions} onChange={set("dailyPortions")} />
                    </Field>
                  </div>
                  <Field label="Nomor WhatsApp usaha" hint="Dipakai mitra pengolah untuk konfirmasi penjemputan.">
                    <input className="input" inputMode="tel" value={profile.phone} onChange={set("phone")} placeholder="08xx" />
                  </Field>
                </>
              )}

              {step === 1 && (
                <div className="grid gap-3">
                  {[
                    {
                      id: "template",
                      t: `Template ${TEMPLATES[templateKind].label.toLowerCase()}`,
                      d: `${TEMPLATES[templateKind].blurb} Berisi bahan, menu dengan resep, dan 4 minggu riwayat penjualan contoh agar prediksi langsung berjalan. Hapus kapan saja di Pengaturan.`,
                    },
                    { id: "kosong", t: "Mulai dari nol", d: "Masukkan bahan dan menu Anda sendiri. Prediksi aktif setelah sekitar 7 hari transaksi di kasir." },
                  ].map((o) => (
                    <label key={o.id} className={`cursor-pointer rounded-[14px] border p-4 flex gap-3 transition-colors ${seed === o.id ? "border-[var(--brand)] bg-[var(--color-leaf-100)]" : "border-[var(--line-strong)] hover:border-[var(--brand)]"}`}>
                      <input type="radio" name="seed" className="mt-1 accent-[var(--brand)] w-4 h-4" checked={seed === o.id} onChange={() => setSeed(o.id)} />
                      <span>
                        <span className="block font-semibold">{o.t}</span>
                        <span className="block text-[14px] muted mt-1">{o.d}</span>
                      </span>
                    </label>
                  ))}
                </div>
              )}

              {step === 2 && (
                <>
                  <fieldset>
                    <legend className="label mb-2">Metode pembayaran yang diterima</legend>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {PAY_METHODS.map((m) => (
                        <label key={m.id} className="check rounded-[12px] border border-[var(--line-strong)] px-3 py-3">
                          <input
                            type="checkbox"
                            checked={pos.methods.includes(m.id)}
                            onChange={(e) => setPos({ ...pos, methods: e.target.checked ? [...pos.methods, m.id] : pos.methods.filter((x) => x !== m.id) })}
                          />
                          {m.label}
                        </label>
                      ))}
                    </div>
                    <p className="hint mt-2">Kasir mencatat metode bayar. Pembayaran non-tunai diproses di mesin EDC atau QRIS Anda yang sudah ada.</p>
                  </fieldset>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <Field label="Pajak (%)">
                      <input className="input" type="number" min="0" max="20" value={pos.taxPct} onChange={(e) => setPos({ ...pos, taxPct: Number(e.target.value) })} />
                    </Field>
                    <Field label="Service (%)">
                      <input className="input" type="number" min="0" max="20" value={pos.servicePct} onChange={(e) => setPos({ ...pos, servicePct: Number(e.target.value) })} />
                    </Field>
                    <Field label="Nama kasir">
                      <input className="input" value={pos.cashier} onChange={(e) => setPos({ ...pos, cashier: e.target.value })} />
                    </Field>
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <button type="button" className="btn btn-ghost w-fit" onClick={locate} disabled={locating}>
                    <LocateFixed size={16} /> {locating ? "Mencari lokasi" : "Pakai lokasi saya sekarang"}
                  </button>
                  <Field label="Atau pilih kota terdekat">
                    <select
                      className="input"
                      value={CITIES[loc.label] ? loc.label : ""}
                      onChange={(e) => {
                        const c = CITIES[e.target.value];
                        if (c) setLoc({ lat: c[0], lng: c[1], label: e.target.value });
                      }}
                    >
                      <option value="" disabled>
                        {loc.label}
                      </option>
                      {Object.keys(CITIES).map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </Field>
                  <p className="text-[14px] rounded-[12px] bg-[var(--color-leaf-50)] border border-[var(--line)] px-4 py-3">
                    Titik dapur: <b>{loc.label}</b> <span className="muted tabular">({loc.lat}, {loc.lng})</span>
                  </p>
                </>
              )}

              {step === 4 && (
                <ul className="grid gap-2.5 text-[15px]">
                  {[
                    `Profil ${profile.business} tersimpan`,
                    seed === "template" ? "Bahan, menu, resep, dan riwayat penjualan terisi" : "Dapur kosong, siap diisi bahan dan menu",
                    `Kasir menerima ${pos.methods.length} metode pembayaran`,
                    `Mitra penyaluran dicari dari ${loc.label}`,
                    "Program pilot aktif: semua fitur paket Rimbun terbuka",
                  ].map((t) => (
                    <li key={t} className="flex gap-3 items-start">
                      <span className="mt-0.5 w-5 h-5 rounded-full bg-[var(--brand)] text-white grid place-items-center shrink-0">
                        <Check size={13} strokeWidth={3} />
                      </span>
                      {t}
                    </li>
                  ))}
                </ul>
              )}

              {err && <p className="err text-[14px]" role="alert">{err}</p>}
            </div>
          </div>
        </div>

        <div className="max-w-[560px] w-full mt-10 flex items-center gap-3">
          {step > 0 && step < 4 && (
            <button type="button" className="btn btn-quiet" onClick={() => setStep(step - 1)}>
              <ArrowLeft size={16} /> Kembali
            </button>
          )}
          <div className="ml-auto">
            {step < 4 ? (
              <button type="button" className="btn btn-lg" onClick={next}>
                {step === 1 && seed === "template" ? "Isi dapur dengan template" : "Lanjut"}
                <span className="btn-arrow" aria-hidden="true">→</span>
              </button>
            ) : (
              <button type="button" className="btn btn-lg" onClick={finish} autoFocus>
                Buka dasbor <span className="btn-arrow" aria-hidden="true">→</span>
              </button>
            )}
          </div>
        </div>
      </main>

      <aside className="order-1 lg:order-2 relative bg-[var(--brand)] text-white overflow-hidden h-[220px] lg:h-auto lg:min-h-dvh lg:sticky lg:top-0">
        <RingCanvas mode="bowl" fill={FILL[step]} className="absolute inset-0" label="Mangkuk No Sisa terisi bahan setiap langkah selesai" />
        <div className="hidden lg:block absolute left-10 right-10 bottom-10">
          <p className="font-display text-[28px] leading-[1.1] tracking-[-0.02em] font-semibold max-w-[16ch]">Setiap langkah menutup satu bagian lingkaran.</p>
          <p className="mt-2 text-[var(--color-leaf-100)] text-[15px]">Saat lingkaran tertutup, tidak ada yang tersisa.</p>
        </div>
      </aside>
    </div>
  );
}
