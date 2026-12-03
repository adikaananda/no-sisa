import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Link, usePath } from "../lib/router";
import { useAuth } from "../lib/auth";
import LogoMark from "../components/LogoMark";
import { SALES_EMAIL } from "../lib/plans";
import "./site.css";

export function SiteHeader({ tone = "light" }) {
  const path = usePath();
  const { session } = useAuth();
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setSolid(y > 40);
      setHidden(y > 200 && y > last);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const links = [
    { to: "/#produk", label: "Produk" },
    { to: "/#lingkaran", label: "Cara kerja" },
    { to: "/paket", label: "Paket" },
    { to: "/#faq", label: "Tanya jawab" },
  ];

  return (
    <>
      <a href="#main" className="skip">
        Lewati ke konten
      </a>
      <header className="s-head" data-solid={solid} data-hidden={hidden && !open} data-tone={tone}>
        <div className="site-wrap s-head-in">
          <Link to="/" className="logo-link inline-flex items-center gap-2.5" aria-label="No Sisa, beranda">
            <LogoMark size={36} />
            <span className="s-word font-display font-bold text-[20px] tracking-[-0.03em] text-[var(--brand)]">No Sisa</span>
          </Link>
          <nav className="s-nav" aria-label="Utama">
            {links.map((l) => (
              <Link key={l.to} to={l.to} aria-current={path === l.to ? "page" : undefined}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {session ? (
              <Link to="/app" className="btn">
                Buka dasbor
              </Link>
            ) : (
              <>
                <Link to="/masuk" className="btn btn-ghost hidden sm:inline-flex">
                  Masuk
                </Link>
                <Link to="/daftar" className={`btn ${tone === "dark" && !solid ? "btn-gold" : ""}`}>
                  Coba gratis
                </Link>
              </>
            )}
            <button type="button" className="s-menu-btn btn btn-ghost btn-icon" onClick={() => setOpen(true)} aria-label="Buka menu" aria-expanded={open}>
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>
      {open && (
        <div className="s-menu" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute top-4 right-5 btn btn-light btn-icon" onClick={() => setOpen(false)} aria-label="Tutup menu" autoFocus>
            <X size={18} />
          </button>
          {links.map((l) => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <Link to={session ? "/app" : "/masuk"} onClick={() => setOpen(false)}>
            {session ? "Dasbor" : "Masuk"}
          </Link>
          <div className="mt-auto">
            <Link to="/daftar" className="btn btn-gold btn-lg w-full" onClick={() => setOpen(false)}>
              Coba gratis
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="s-foot pt-20 pb-8 overflow-hidden">
      <div className="site-wrap">
        <div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <p className="font-display text-[28px] font-bold tracking-[-0.03em] text-white max-w-[18ch] leading-[1.05]">Predict better. Waste less.</p>
            <p className="mt-3 text-[15px] max-w-[40ch]">Platform operasional dapur yang mencegah sisa makanan sejak dari kasir, lalu menyalurkan yang tersisa ke mitra pengolah.</p>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-white/60 mb-3">Produk</p>
            <ul className="grid gap-1 text-[15px] [&_a]:inline-block [&_a]:py-1">
              <li><Link to="/#produk">Modul</Link></li>
              <li><Link to="/#lingkaran">Cara kerja</Link></li>
              <li><Link to="/paket">Paket layanan</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-white/60 mb-3">Akun</p>
            <ul className="grid gap-1 text-[15px] [&_a]:inline-block [&_a]:py-1">
              <li><Link to="/daftar">Daftar</Link></li>
              <li><Link to="/masuk">Masuk</Link></li>
              <li><Link to="/paket#ajukan">Ajukan pilot</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-white/60 mb-3">Perusahaan</p>
            <ul className="grid gap-1 text-[15px] [&_a]:inline-block [&_a]:py-1">
              <li><a href={`mailto:${SALES_EMAIL}`}>{SALES_EMAIL}</a></li>
              <li><Link to="/privasi">Kebijakan privasi</Link></li>
              <li><Link to="/ketentuan">Ketentuan layanan</Link></li>
            </ul>
          </div>
        </div>
        <p className="foot-word mt-20" aria-hidden="true">
          No Sisa
        </p>
        <div className="mt-6 flex flex-wrap justify-between gap-3 text-[13px] text-white/60">
          <span>© {new Date().getFullYear()} No Sisa. Denpasar, Bali.</span>
          <span>Dibuat untuk dapur Indonesia.</span>
        </div>
      </div>
    </footer>
  );
}
