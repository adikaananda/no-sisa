import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Field } from "./ui";
import { PLANS, submitLead, contactLinks } from "../lib/plans";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function LeadForm({ initial = {}, plan: planInit = "tunas", dark = false, onDone }) {
  const [f, setF] = useState({ name: "", business: "", email: "", phone: "", city: "", outlets: 1, plan: planInit, message: "", ...initial });
  const [err, setErr] = useState({});
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = "Isi nama Anda.";
    if (!f.business.trim()) er.business = "Isi nama usaha.";
    if (!EMAIL_RE.test(f.email) && !f.phone.trim()) er.email = "Isi email atau nomor WhatsApp.";
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const r = await submitLead(f);
    setBusy(false);
    setDone({ ...r, links: contactLinks(f) });
    onDone?.(r);
  }

  if (done)
    return (
      <div role="status" className={`rounded-[16px] p-6 ${dark ? "bg-white/10" : "bg-[var(--color-leaf-100)]"}`}>
        <CheckCircle2 size={28} className={dark ? "text-[var(--gold)]" : "text-[var(--brand)]"} />
        <p className="mt-3 font-display text-[22px] font-bold tracking-[-0.02em]">Permintaan diterima.</p>
        <p className="mt-2 text-[15px] opacity-90">
          {done.delivered ? "Tim kami menghubungi Anda dalam 1 hari kerja." : "Kirim pesan ini ke tim kami supaya langsung ditindaklanjuti:"}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {done.links.whatsapp && (
            <a className={`btn ${dark ? "btn-gold" : ""}`} href={done.links.whatsapp} target="_blank" rel="noreferrer">
              Kirim via WhatsApp
            </a>
          )}
          <a className={`btn ${dark ? "btn-light" : "btn-ghost"}`} href={done.links.email}>
            Kirim via email
          </a>
        </div>
      </div>
    );

  const inputCls = dark ? "input !bg-white/95" : "input";
  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Nama" error={err.name}>
          <input className={inputCls} value={f.name} onChange={set("name")} autoComplete="name" aria-invalid={!!err.name} />
        </Field>
        <Field label="Nama usaha" error={err.business}>
          <input className={inputCls} value={f.business} onChange={set("business")} autoComplete="organization" aria-invalid={!!err.business} />
        </Field>
        <Field label="Email" error={err.email}>
          <input className={inputCls} type="email" value={f.email} onChange={set("email")} autoComplete="email" aria-invalid={!!err.email} />
        </Field>
        <Field label="WhatsApp">
          <input className={inputCls} inputMode="tel" value={f.phone} onChange={set("phone")} autoComplete="tel" />
        </Field>
        <Field label="Kota">
          <input className={inputCls} value={f.city} onChange={set("city")} autoComplete="address-level2" />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Outlet">
            <input className={inputCls} type="number" min="1" value={f.outlets} onChange={set("outlets")} />
          </Field>
          <Field label="Paket">
            <select className={inputCls} value={f.plan} onChange={set("plan")}>
              {PLANS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
              <option value="pilot">Program pilot</option>
              <option value="mitra">Mitra pengolah</option>
            </select>
          </Field>
        </div>
      </div>
      <Field label="Ceritakan dapur Anda (opsional)">
        <textarea className={inputCls} value={f.message} onChange={set("message")} placeholder="mis. 2 outlet, sekitar 300 porsi per hari, sisa sayur banyak tiap Senin" />
      </Field>
      <button type="submit" className={`btn btn-lg w-fit ${dark ? "btn-gold" : ""}`} disabled={busy}>
        {busy ? "Mengirim" : "Kirim permintaan"}
      </button>
    </form>
  );
}
