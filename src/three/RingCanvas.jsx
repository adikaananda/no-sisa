import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

// Three.js r163+ hanya mendukung WebGL2. Browser/HP tanpa WebGL2 memakai gambar poster 3D.
function webgl2OK() {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Kanvas 3D cincin No Sisa. Three.js dimuat terlambat agar tidak menghambat LCP.
 * Poster (render 3D statis) tampil lebih dulu dan menjadi cadangan bila WebGL gagal.
 * Kanvas baru dibuat saat elemennya benar-benar terlihat (punya ukuran), supaya
 * versi desktop yang tersembunyi di HP tidak memakan konteks WebGL.
 */
const RingCanvas = forwardRef(function RingCanvas({ mode = "hero", className = "", fill, progress, pointer = true, label }, ref) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const api = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useImperativeHandle(ref, () => ({
    setProgress: (p) => api.current?.setProgress(p),
    setFill: (n) => api.current?.setFill(n),
  }));

  useEffect(() => {
    if (!webgl2OK()) {
      setFailed(true);
      return;
    }
    let disposed = false;
    let started = false;
    let cleanup = () => {};
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const init = () => {
      if (started || disposed || !canvas.current) return;
      const el = wrap.current;
      if (!el || el.clientWidth < 2 || el.clientHeight < 2) return;
      started = true;
      import("./ringScene")
        .then(({ createRingScene }) => {
          if (disposed || !canvas.current) return;
          let s;
          try {
            s = createRingScene(canvas.current, { mode, reduced });
          } catch {
            setFailed(true);
            return;
          }
          api.current = s;
          setReady(true);
          s.start();
          const ro = new ResizeObserver(() => s.resize());
          ro.observe(canvas.current);
          const io = new IntersectionObserver(([e]) => s.setVisible(e.isIntersecting));
          io.observe(canvas.current);
          const onMove = (e) => {
            const r = canvas.current.getBoundingClientRect();
            s.setPointer(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2);
          };
          const onLost = (e) => {
            e.preventDefault();
            s.stop();
            setFailed(true);
          };
          canvas.current.addEventListener("webglcontextlost", onLost);
          if (pointer && !reduced && matchMedia("(pointer: fine)").matches) window.addEventListener("pointermove", onMove, { passive: true });
          const c = canvas.current;
          cleanup = () => {
            ro.disconnect();
            io.disconnect();
            window.removeEventListener("pointermove", onMove);
            c.removeEventListener("webglcontextlost", onLost);
            s.dispose();
          };
        })
        .catch(() => setFailed(true));
    };

    const sizeWatch = new ResizeObserver(init);
    if (wrap.current) sizeWatch.observe(wrap.current);
    init();
    return () => {
      disposed = true;
      sizeWatch.disconnect();
      cleanup();
      api.current = null;
    };
  }, [mode, pointer]);

  useEffect(() => {
    if (ready && fill !== undefined) api.current?.setFill(fill);
  }, [fill, ready]);
  useEffect(() => {
    if (ready && progress !== undefined) api.current?.setProgress(progress);
  }, [progress, ready]);

  const live = ready && !failed;
  return (
    <div
      ref={wrap}
      className={/\b(absolute|fixed)\b/.test(className) ? className : `relative ${className}`}
      role="img"
      aria-label={label || "Logo No Sisa dalam bentuk 3D: cincin hijau, mangkuk, dan bahan makanan"}
    >
      <img
        src="/ring-3d.webp"
        alt=""
        aria-hidden="true"
        width="900"
        height="900"
        decoding="async"
        className="absolute inset-0 m-auto w-full h-full object-contain pointer-events-none"
        style={{ opacity: live ? 0 : 1, transition: "opacity 700ms cubic-bezier(0.16,1,0.3,1)", padding: "6%" }}
      />
      {!failed && (
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full"
          style={{ opacity: live ? 1 : 0, transition: "opacity 700ms cubic-bezier(0.16,1,0.3,1)" }}
        />
      )}
    </div>
  );
});

export default RingCanvas;
