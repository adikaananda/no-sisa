import { SiteHeader } from "./Chrome";
import { Link, useMeta } from "../lib/router";
import RingCanvas from "../three/RingCanvas";

export default function NotFound() {
  useMeta("Halaman tidak ditemukan · No Sisa", "Halaman yang Anda cari tidak ada.");
  return (
    <div className="site">
      <SiteHeader tone="dark" />
      <main id="main" className="hero !min-h-svh">
        <div className="site-wrap hero-grid items-center">
          <div>
            <p className="font-mono text-[14px] text-[var(--gold)]">404</p>
            <h1 className="display d-xl mt-4">Halaman ini sudah habis terjual.</h1>
            <p className="lede mt-6 text-[var(--color-leaf-100)]">Alamatnya mungkin salah ketik, atau halaman sudah dipindah. Menu lain masih tersedia.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/" className="btn btn-gold btn-lg">
                Ke beranda
              </Link>
              <Link to="/app" className="btn btn-lg" style={{ "--bg": "transparent", "--bd": "rgba(255,255,255,.5)", "--flood": "rgba(255,255,255,.14)" }}>
                Buka dasbor
              </Link>
            </div>
          </div>
        </div>
        <div className="hero-ring hidden lg:block">
          <RingCanvas className="absolute inset-0" />
        </div>
      </main>
    </div>
  );
}
