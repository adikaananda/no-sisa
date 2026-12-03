import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

function webglOK() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Kanvas 3D cincin No Sisa. Three.js dimuat terlambat (dynamic import) agar tidak menghambat LCP.
 * Fallback tanpa WebGL: logo statis.
 */
const RingCanvas = forwardRef(function RingCanvas({ mode = "hero", className = "", fill, progress, pointer = true, label }, ref) {
  const canvas = useRef(null);
  const api = useRef(null);
  const [ready, setReady] = useState(false);
  const [noGL, setNoGL] = useState(false);

  useImperativeHandle(ref, () => ({
    setProgress: (p) => api.current?.setProgress(p),
    setFill: (n) => api.current?.setFill(n),
  }));

  useEffect(() => {
    if (!webglOK()) {
      setNoGL(true);
      return;
    }
    let disposed = false;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cleanup = () => {};
    import("./ringScene").then(({ createRingScene }) => {
      if (disposed || !canvas.current) return;
      const s = createRingScene(canvas.current, { mode, reduced });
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
      if (pointer && !reduced) window.addEventListener("pointermove", onMove, { passive: true });
      cleanup = () => {
        ro.disconnect();
        io.disconnect();
        window.removeEventListener("pointermove", onMove);
        s.dispose();
      };
    });
    return () => {
      disposed = true;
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

  return (
    <div className={/\b(absolute|fixed)\b/.test(className) ? className : `relative ${className}`} role="img" aria-label={label || "Logo No Sisa dalam bentuk 3D: cincin hijau, mangkuk, dan bahan makanan"}>
      {noGL ? (
        <img src="/logo-256.webp" alt="" width="256" height="256" className="absolute inset-0 m-auto w-3/5 h-auto" />
      ) : (
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full"
          style={{ opacity: ready ? 1 : 0, transition: "opacity 900ms cubic-bezier(0.16,1,0.3,1)" }}
        />
      )}
    </div>
  );
});

export default RingCanvas;
