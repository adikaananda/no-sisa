import { useEffect, useState } from "react";
import { Eye, EyeOff, ArrowLeft } from "lucide-react";
import { Link, navigate, useMeta, useQuery } from "../lib/router";
import { useAuth, validateSignup } from "../lib/auth";
import { Field } from "../components/ui";
import LogoMark from "../components/LogoMark";
import RingCanvas from "../three/RingCanvas";
import "./site.css";

const COPY = {
  masuk: { title: "Masuk", h: "Selamat datang kembali.", d: "Masuk untuk membuka kasir, stok, dan prediksi dapur Anda.", meta: "Masuk · No Sisa" },
  daftar: { title: "Daftar", h: "Mulai dalam satu menit.", d: "Gratis selama program pilot. Tidak perlu kartu kredit.", meta: "Daftar gratis · No Sisa" },
  "lupa-sandi": { title: "Atur ulang kata sandi", h: "Lupa kata sandi?", d: "Masukkan email akun Anda.", meta: "Lupa kata sandi · No Sisa" },
};

export default function Auth({ mode }) {
  const c = COPY[mode];
  useMeta(c.meta, c.d);
  const query = useQuery();
  const { session, ready, signIn, signUp, resetPassword, cloud } = useAuth();
  const [f, setF] = useState({ name: "", business: "", email: "", password: "" });
  const [err, setErr] = useState({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const next = query.get("next");

  useEffect(() => {
    if (ready && session && mode !== "lupa-sandi") navigate(next && next.startsWith("/app") ? next : "/app", { replace: true });
  }, [ready, session, mode, next]);
  useEffect(() => {
    setErr({});
    setMsg("");
  }, [mode]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    if (mode === "daftar") {
      const er = validateSignup(f);
      setErr(er);
      if (Object.keys(er).length) return;
    } else if (!f.email || (mode === "masuk" && !f.password)) {
      setErr({ email: !f.email ? "Isi email." : undefined, password: mode === "masuk" && !f.password ? "Isi kata sandi." : undefined });
      return;
    }
    setBusy(true);
    try {
      if (mode === "masuk") await signIn(f);
      else if (mode === "daftar") {
        const r = await signUp(f);
        if (r.needsConfirmation) setMsg("Cek email Anda untuk konfirmasi akun, lalu masuk.");
      } else {
        const r = await resetPassword(f.email);
        setMsg(r.device ? "Akun di mode perangkat tidak bisa diatur ulang lewat email. Hubungi admin usaha Anda atau buat akun baru." : "Tautan atur ulang terkirim ke email Anda.");
      }
    } catch (er) {
      setErr({ form: er.message });
    }
    setBusy(false);
  }

  return (
    <div className="auth">
      <a href="#main" className="skip">
        Lewati ke formulir
      </a>
      <main id="main" className="flex flex-col px-6 sm:px-12 lg:px-16 py-8 bg-white order-2 lg:order-1">
        <div className="flex items-center justify-between">
          <Link to="/" className="logo-link inline-flex items-center gap-2.5" aria-label="No Sisa, beranda">
            <LogoMark size={36} />
            <span className="font-display font-bold text-[20px] tracking-[-0.03em] text-[var(--brand)]">No Sisa</span>
          </Link>
          <Link to="/" className="text-[14px] font-medium inline-flex items-center gap-1.5 muted hover:text-[var(--ink)] py-2">
            <ArrowLeft size={15} /> Beranda
          </Link>
        </div>
        <div className="flex-1 grid place-items-center py-12">
          <div className="w-full max-w-[420px]">
            <h1 className="font-display text-[clamp(34px,4vw,48px)] font-bold tracking-[-0.04em] leading-[1]">{c.h}</h1>
            <p className="muted mt-3 text-[16px]">{c.d}</p>
            <form onSubmit={submit} noValidate className="mt-8 grid gap-4">
              {mode === "daftar" && (
                <>
                  <Field label="Nama Anda" error={err.name}>
                    <input className="input" value={f.name} onChange={set("name")} autoComplete="name" aria-invalid={!!err.name} autoFocus />
                  </Field>
                  <Field label="Nama usaha" error={err.business}>
                    <input className="input" value={f.business} onChange={set("business")} autoComplete="organization" aria-invalid={!!err.business} placeholder="mis. Warung Bu Made" />
                  </Field>
                </>
              )}
              <Field label="Email" error={err.email}>
                <input className="input" type="email" value={f.email} onChange={set("email")} autoComplete="email" aria-invalid={!!err.email} autoFocus={mode !== "daftar"} />
              </Field>
              {mode !== "lupa-sandi" && (
                <Field label="Kata sandi" error={err.password} hint={mode === "daftar" ? "Minimal 8 karakter" : undefined}>
                  <span className="relative block">
                    <input className="input !pr-11" type={show ? "text" : "password"} value={f.password} onChange={set("password")} autoComplete={mode === "daftar" ? "new-password" : "current-password"} aria-invalid={!!err.password} />
                    <button type="button" className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center rounded-full hover:bg-[var(--color-leaf-100)]" onClick={() => setShow((s) => !s)} aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>
                      {show ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </span>
                </Field>
              )}
              {mode === "masuk" && (
                <Link to="/lupa-sandi" className="link text-[14px] w-fit -mt-1 inline-block py-1">
                  Lupa kata sandi?
                </Link>
              )}
              {err.form && (
                <p className="err text-[14px] rounded-[10px] bg-[var(--danger-bg)] px-3 py-2.5" role="alert">
                  {err.form}
                </p>
              )}
              {msg && (
                <p className="text-[14px] rounded-[10px] bg-[var(--color-leaf-100)] px-3 py-2.5" role="status">
                  {msg}
                </p>
              )}
              <button type="submit" className="btn btn-lg w-full mt-2" disabled={busy}>
                {busy ? "Memproses" : mode === "masuk" ? "Masuk" : mode === "daftar" ? "Buat akun" : "Kirim tautan"}
              </button>
            </form>
            <p className="mt-6 text-[14px] muted">
              {mode === "masuk" ? (
                <>
                  Belum punya akun? <Link to="/daftar" className="link inline-block py-1">Daftar gratis</Link>
                </>
              ) : (
                <>
                  Sudah punya akun? <Link to="/masuk" className="link inline-block py-1">Masuk</Link>
                </>
              )}
            </p>
            {mode === "daftar" && (
              <p className="mt-6 text-[12.5px] muted">
                Dengan mendaftar, Anda menyetujui <Link to="/ketentuan" className="link !font-medium inline-block py-1">Ketentuan layanan</Link> dan <Link to="/privasi" className="link !font-medium inline-block py-1">Kebijakan privasi</Link>.
                {!cloud && " Data akun ini tersimpan di perangkat ini."}
              </p>
            )}
          </div>
        </div>
      </main>
      <aside className="auth-art order-1 lg:order-2 h-[240px] lg:h-auto">
        <RingCanvas className="absolute inset-0" />
        <div className="hidden lg:block absolute left-0 right-0 bottom-0 px-12 pb-12 pt-28 bg-gradient-to-t from-[var(--color-forest-950)] via-[rgba(15,51,32,0.75)] to-transparent">
          <p className="font-display text-[34px] font-bold tracking-[-0.03em] leading-[1.05] max-w-[18ch]">Kasir, stok, dan prediksi dalam satu lingkaran.</p>
          <p className="mt-3 text-[var(--color-leaf-100)]">Lihat bahan mana yang terbuang, dari menu apa, dan berapa rupiahnya.</p>
        </div>
      </aside>
    </div>
  );
}
