import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { ArrowRight, X, CheckCircle2, AlertTriangle, Info } from "lucide-react";
import { Link } from "../lib/router";

export function Button({ to, variant = "", size = "", arrow = false, icon: Icon, children, className = "", ...rest }) {
  const cls = `btn ${variant ? `btn-${variant}` : ""} ${size ? `btn-${size}` : ""} ${className}`;
  const inner = (
    <>
      {Icon && <Icon size={size === "sm" ? 15 : 17} aria-hidden="true" />}
      {children}
      {arrow && <ArrowRight className="btn-arrow" size={size === "sm" ? 15 : 17} aria-hidden="true" />}
    </>
  );
  if (to) return <Link to={to} className={cls} {...rest}>{inner}</Link>;
  return (
    <button type="button" className={cls} {...rest}>
      {inner}
    </button>
  );
}

export function Card({ children, className = "", as: As = "div", pad = true, ...rest }) {
  return (
    <As className={`card ${pad ? "card-pad" : ""} ${className}`} {...rest}>
      {children}
    </As>
  );
}

export function Chip({ tone = "leaf", children, className = "" }) {
  return <span className={`chip chip-${tone} ${className}`}>{children}</span>;
}

export function PageHead({ title, desc, actions }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Field({ label, hint, error, children, className = "" }) {
  return (
    <label className={`field ${className}`}>
      <span>{label}</span>
      {children}
      {error ? <span className="err">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </label>
  );
}

export function Stat({ label, value, unit, foot, tone }) {
  return (
    <Card>
      <p className="stat-label">{label}</p>
      <p className="stat-value mt-2" style={tone ? { color: tone } : undefined}>
        {value}
        {unit && <span className="stat-unit"> {unit}</span>}
      </p>
      {foot && <div className="mt-3 text-[13px] muted">{foot}</div>}
    </Card>
  );
}

export function Tabs({ value, onChange, options, label }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={value === o.id} className="tab" onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Empty({ icon: Icon = Info, title, children, action }) {
  return (
    <div className="text-center py-12 px-6">
      <span className="mx-auto grid place-items-center w-12 h-12 rounded-full bg-[var(--color-leaf-100)] text-[var(--brand)]">
        <Icon size={22} aria-hidden="true" />
      </span>
      <p className="mt-4 font-semibold text-[16px]">{title}</p>
      {children && <p className="mt-1 muted text-[14px] max-w-md mx-auto">{children}</p>}
      {action && <div className="mt-5 flex justify-center gap-2 flex-wrap">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, width = 560, footer }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    const el = ref.current;
    const focusables = () => el.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    (el.querySelector("[autofocus]") || focusables()[0])?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const f = [...focusables()].filter((x) => !x.disabled);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="modal" style={{ maxWidth: width }} role="dialog" aria-modal="true" aria-labelledby={id}>
        <div className="modal-head">
          <h2 id={id}>{title}</h2>
          <button type="button" className="btn btn-quiet btn-icon btn-sm" onClick={onClose} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="px-[22px] pb-[22px] flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

const ToastCtx = createContext(() => {});

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((message, tone = "ok") => {
    const id = Math.random().toString(36).slice(2);
    setItems((x) => [...x.slice(-2), { id, message, tone }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className="toast">
            {t.tone === "error" ? (
              <AlertTriangle size={18} className="text-[var(--gold)] shrink-0 mt-px" />
            ) : (
              <CheckCircle2 size={18} className="text-[var(--leaf)] shrink-0 mt-px" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  return useContext(ToastCtx);
}

export function Bar({ value, tone }) {
  return (
    <div className="bar" role="presentation">
      <i style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: tone }} />
    </div>
  );
}

export function Notice({ tone = "info", children, className = "" }) {
  const map = {
    info: "bg-[var(--color-leaf-100)] text-[var(--ink)]",
    warn: "bg-[#fff4e5] text-[#6b3a00]",
    danger: "bg-[var(--danger-bg)] text-[var(--danger)]",
  };
  const Icon = tone === "info" ? Info : AlertTriangle;
  return (
    <div className={`flex gap-3 items-start rounded-[12px] px-4 py-3 text-[14px] ${map[tone]} ${className}`}>
      <Icon size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
