import { useState } from "react";
import { Eye, EyeOff, CheckCircle2, AlertTriangle, Loader2, ExternalLink, ShieldCheck } from "lucide-react";
import { Card, SectionHeading } from "../components/Card";
import { getSetting, setSetting, KEYS } from "../lib/storage";
import { testGeminiKey, GEMINI_MODELS } from "../lib/gemini";

export default function Settings() {
  const [apiKey, setApiKey] = useState(() => getSetting(KEYS.GEMINI_API_KEY));
  const [model, setModel] = useState(() => getSetting(KEYS.GEMINI_MODEL, GEMINI_MODELS[0].id));
  const [kitchenName, setKitchenName] = useState(() => getSetting(KEYS.KITCHEN_NAME, "Dapur Kitchen Team"));
  const [showKey, setShowKey] = useState(false);
  const [status, setStatus] = useState(null); // null | "testing" | "ok" | "error"
  const [statusMsg, setStatusMsg] = useState("");
  const [saved, setSaved] = useState(false);

  function handleSave() {
    setSetting(KEYS.GEMINI_API_KEY, apiKey.trim());
    setSetting(KEYS.GEMINI_MODEL, model);
    setSetting(KEYS.KITCHEN_NAME, kitchenName.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  async function handleTest() {
    setStatus("testing");
    setStatusMsg("");
    try {
      await testGeminiKey({ apiKey: apiKey.trim(), model });
      setStatus("ok");
    } catch (e) {
      setStatus("error");
      setStatusMsg(e.message);
    }
  }

  return (
    <div className="space-y-6 animate-rise max-w-2xl">
      <Card className="p-6 sm:p-8">
        <SectionHeading
          eyebrow="Pengaturan"
          title="Koneksi API"
          subtitle="Diperlukan supaya AI Menu Planner bisa menyusun rekomendasi menu"
        />

        <div className="flex items-start gap-3 bg-leaf-50 rounded-xl px-4 py-3 mb-6 text-sm text-[var(--color-forest-900)]">
          <ShieldCheck size={18} className="shrink-0 mt-0.5" />
          <p>
            API key disimpan hanya di browser kamu (localStorage), tidak dikirim ke server manapun selain
            Google Generative Language API.{" "}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="font-semibold underline underline-offset-2 inline-flex items-center gap-0.5"
            >
              Ambil API key gratis di Google AI Studio <ExternalLink size={12} />
            </a>
          </p>
        </div>

        <div className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-[var(--color-forest-900)] mb-1.5">
              API Key
            </label>
            <div className="relative">
              <input
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="API Key..."
                className="w-full rounded-xl border border-leaf-100 focus:border-[var(--color-leaf-500)] px-3.5 py-2.5 pr-11 text-sm outline-none font-mono"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-400)]"
                aria-label={showKey ? "Sembunyikan key" : "Tampilkan key"}
              >
                {showKey ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[var(--color-forest-900)] mb-1.5">
              Model
            </label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-xl border border-leaf-100 focus:border-[var(--color-leaf-500)] px-3.5 py-2.5 text-sm outline-none bg-white"
            >
              {GEMINI_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[var(--color-forest-900)] mb-1.5">
              Nama Dapur / Tim
            </label>
            <input
              type="text"
              value={kitchenName}
              onChange={(e) => setKitchenName(e.target.value)}
              className="w-full rounded-xl border border-leaf-100 focus:border-[var(--color-leaf-500)] px-3.5 py-2.5 text-sm outline-none"
            />
          </div>
        </div>

        {status === "ok" && (
          <div className="flex items-center gap-2 text-sm text-[var(--color-leaf-500)] bg-leaf-50 rounded-xl px-4 py-2.5 mt-5">
            <CheckCircle2 size={16} /> Koneksi berhasil — API key valid.
          </div>
        )}
        {status === "error" && (
          <div className="flex items-center gap-2 text-sm text-[#c0392b] bg-[#fdecec] rounded-xl px-4 py-2.5 mt-5">
            <AlertTriangle size={16} className="shrink-0" /> {statusMsg}
          </div>
        )}

        <div className="flex flex-wrap gap-3 mt-6">
          <button
            onClick={handleSave}
            className="bg-[var(--color-forest-900)] hover:bg-[var(--color-forest-800)] text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
          >
            {saved ? "Tersimpan" : "Simpan pengaturan"}
          </button>
          <button
            onClick={handleTest}
            disabled={!apiKey || status === "testing"}
            className="inline-flex items-center gap-2 bg-white border border-leaf-100 hover:bg-leaf-50 disabled:opacity-50 text-[var(--color-forest-900)] text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
          >
            {status === "testing" && <Loader2 size={15} className="animate-spin" />}
            Tes koneksi
          </button>
        </div>
      </Card>
    </div>
  );
}
