// Komponen lama yang masih dipakai modul Circular Recovery, dipetakan ke sistem desain baru.
export function Card({ children, className = "", as: As = "div", ...props }) {
  return (
    <As className={`card ${className}`} {...props}>
      {children}
    </As>
  );
}

const TONES = { leaf: "leaf", amber: "amber", gold: "gold", forest: "forest", danger: "danger", outline: "muted" };

export function Badge({ children, tone = "leaf", className = "" }) {
  return <span className={`chip chip-${TONES[tone] || "leaf"} ${className}`}>{children}</span>;
}

export function SectionHeading({ title, subtitle, action }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-4">
      <div>
        <h2 className="h2">{title}</h2>
        {subtitle && <p className="text-sm muted mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
