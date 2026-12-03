import { Menu } from "lucide-react";

export default function Topbar({ title, subtitle, onMenuClick }) {
  return (
    <header className="sticky top-0 z-20 bg-[var(--color-cream-50)]/90 backdrop-blur-sm border-b border-leaf-100/70">
      <div className="flex items-center gap-3 px-5 sm:px-8 py-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden w-10 h-10 grid place-items-center rounded-xl bg-white border border-leaf-100 text-[var(--color-forest-900)]"
          aria-label="Buka menu"
        >
          <Menu size={20} />
        </button>

        <div className="flex-1 min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-[var(--color-forest-900)] truncate">{title}</h1>
          {subtitle && <p className="text-sm text-[var(--color-ink-600)] truncate">{subtitle}</p>}
        </div>

        <span className="hidden sm:inline-flex shrink-0 items-center text-xs font-medium text-[var(--color-ink-600)] border border-leaf-100 bg-white rounded-full px-3 py-1.5">
          Prototipe · data contoh
        </span>
      </div>
    </header>
  );
}
