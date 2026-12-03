const REPO = "https://github.com/adikaananda/no-sisa";

export default function Footer() {
  return (
    <footer className="border-t border-[var(--color-forest-900)]/10">
      <div className="max-w-[1400px] mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between text-xs text-[var(--color-ink-600)]">
        <p>No Sisa prototipe. Data contoh dan catatan Anda tersimpan di browser ini.</p>
        <nav aria-label="Tautan footer" className="flex gap-5">
          <a href="#/" className="hover:text-[var(--color-forest-900)] transition-colors">Beranda</a>
          <a href={REPO} target="_blank" rel="noreferrer" className="hover:text-[var(--color-forest-900)] transition-colors">
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
