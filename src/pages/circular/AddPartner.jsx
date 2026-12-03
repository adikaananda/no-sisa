import { useState } from "react";
import { Modal, Field } from "../../components/ui";
import { PATHWAYS, PATHWAY_ORDER, WASTE_CATEGORIES, DAY_LABELS } from "../../lib/circularRecovery";

/** Tambah mitra pengolah milik sendiri (mis. peternak maggot langganan). */
export default function AddPartner({ open, onClose, origin, onSave }) {
  const [f, setF] = useState({ name: "", type: "bsf", area: "", phone: "", capacity: 200, price: 0, accepts: ["sayur_buah", "nasi_pati", "campuran"], days: [1, 3, 5], slot: "07.00-09.00" });
  const [err, setErr] = useState("");
  const toggle = (k, v) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] });
  function save(e) {
    e.preventDefault();
    if (!f.name.trim()) return setErr("Isi nama mitra.");
    if (!f.accepts.length || !f.days.length) return setErr("Pilih kategori yang diterima dan hari jemput.");
    if (!/^\d{2}\.\d{2}-\d{2}\.\d{2}$/.test(f.slot)) return setErr("Format jam jemput: 07.00-09.00");
    onSave({
      id: `own-${Date.now().toString(36)}`,
      name: f.name.trim(),
      type: f.type,
      area: f.area.trim() || origin.label,
      phone: f.phone.trim(),
      lat: origin.lat,
      lng: origin.lng,
      accepts: f.accepts,
      rejectFlags: [],
      requirements: ["Sesuai kesepakatan langsung dengan mitra"],
      capacityKgPerWeek: Number(f.capacity) || 100,
      minPickupKg: 1,
      serviceRadiusKm: 30,
      pickupDays: f.days.sort(),
      timeSlots: [f.slot],
      transportFeeFlat: 0,
      transportFeePerKg: 0,
      pricePerKg: Object.fromEntries(f.accepts.map((c) => [c, Number(f.price) || 0])),
      own: true,
    });
    onClose();
  }
  return (
    <Modal open={open} onClose={onClose} title="Tambah mitra sendiri" width={600}>
      <form onSubmit={save} className="grid gap-4" noValidate>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Nama mitra">
            <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus />
          </Field>
          <Field label="Jalur">
            <select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
              {PATHWAY_ORDER.map((p) => (
                <option key={p} value={p}>
                  {PATHWAYS[p].label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Area">
            <input className="input" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} placeholder={origin.label} />
          </Field>
          <Field label="WhatsApp mitra">
            <input className="input" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="628xx" />
          </Field>
          <Field label="Kapasitas (kg/minggu)">
            <input className="input" type="number" min="1" value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} />
          </Field>
          <Field label="Harga beli (Rp/kg)" hint="0 bila gratis atau berbayar ongkos">
            <input className="input" type="number" min="0" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
          </Field>
        </div>
        <fieldset>
          <legend className="label mb-2">Kategori yang diterima</legend>
          <div className="flex flex-wrap gap-3">
            {WASTE_CATEGORIES.map((c) => (
              <label key={c.id} className="check text-[13.5px]">
                <input type="checkbox" checked={f.accepts.includes(c.id)} onChange={() => toggle("accepts", c.id)} />
                {c.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid sm:grid-cols-[1fr_180px] gap-4 items-end">
          <fieldset>
            <legend className="label mb-2">Hari jemput</legend>
            <div className="flex flex-wrap gap-1.5">
              {DAY_LABELS.map((d, i) => (
                <button key={d} type="button" aria-pressed={f.days.includes(i)} onClick={() => toggle("days", i)} className={`min-w-[44px] min-h-[36px] rounded-full border text-[13px] font-semibold ${f.days.includes(i) ? "bg-[var(--brand)] text-white border-[var(--brand)]" : "border-[var(--line-strong)]"}`}>
                  {d}
                </button>
              ))}
            </div>
          </fieldset>
          <Field label="Jam jemput">
            <input className="input font-mono" value={f.slot} onChange={(e) => setF({ ...f, slot: e.target.value })} />
          </Field>
        </div>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button type="submit" className="btn">
            Simpan mitra
          </button>
        </div>
      </form>
    </Modal>
  );
}
