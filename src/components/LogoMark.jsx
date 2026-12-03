export default function LogoMark({ size = 36, className = "", light = false }) {
  return (
    <span
      className={`inline-grid place-items-center rounded-full shrink-0 ${className}`}
      style={{ width: size, height: size, background: light ? "transparent" : "#fff" }}
    >
      <img src="/logo-96.webp" width={size - 4} height={size - 4} alt="" decoding="async" style={{ width: size - 4, height: size - 4 }} />
    </span>
  );
}

export function LogoLockup({ size = 34, dark = false, tagline = false }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="leading-none">
        <span
          className="block font-display font-bold tracking-[-0.03em]"
          style={{ fontSize: size * 0.6, color: dark ? "#fff" : "var(--brand)" }}
        >
          No Sisa
        </span>
        {tagline && (
          <span className="block mt-1 text-[11px] font-medium" style={{ color: dark ? "var(--color-leaf-100)" : "var(--muted)" }}>
            Predict better. Waste less.
          </span>
        )}
      </span>
    </span>
  );
}
