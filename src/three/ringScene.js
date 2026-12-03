// Adegan 3D prosedural: logo No Sisa dibangun ulang sebagai objek.
// Cincin hijau terbuka + panah, daun, mangkuk, dan bahan (wortel, brokoli, jagung, kacang polong).
// Tanpa aset eksternal: semua geometri dibuat di sini. Satu jam: gsap.ticker.
import * as THREE from "three";
import { gsap } from "gsap";

const C = {
  ring: 0x4caf50,
  leaf: 0x2f6b3c,
  bowl: 0x1e5e3a,
  bowlIn: 0x256b45,
  carrot: 0xff9a1f,
  carrotTop: 0x5fae45,
  broc: 0x5fae45,
  brocStem: 0x8ccf6e,
  corn: 0xffcf4d,
  pea: 0x6dbb4f,
  gold: 0xffd166,
};

const TAU = Math.PI * 2;
const OPEN_ARC = TAU * 0.84;

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.02, flatShading: true, ...opts });
}

/** Cincin dengan busur yang bisa diatur lewat uniform (fragmen di luar busur dibuang). */
function makeRing(R, tube) {
  const geo = new THREE.TorusGeometry(R, tube, 18, 220);
  const m = mat(C.ring, { flatShading: false, roughness: 0.45 });
  const uArc = { value: OPEN_ARC };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uArc = uArc;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLocal;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocal = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLocal;\nuniform float uArc;")
      .replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\nfloat a = atan(vLocal.y, vLocal.x); if (a < 0.0) a += 6.2831853; if (a > uArc) discard;"
      );
  };
  const mesh = new THREE.Mesh(geo, m);
  // Ujung bulat di awal busur, panah di akhir busur
  const capGeo = new THREE.SphereGeometry(tube, 16, 12);
  const cap = new THREE.Mesh(capGeo, m);
  cap.position.set(R, 0, 0);
  const head = new THREE.Mesh(new THREE.ConeGeometry(tube * 2.3, tube * 4.2, 3), mat(C.ring, { roughness: 0.45 }));
  const group = new THREE.Group();
  group.add(mesh, cap, head);
  const placeHead = (arc) => {
    head.position.set(Math.cos(arc) * R, Math.sin(arc) * R, 0);
    head.rotation.set(0, 0, arc); // cone menunjuk +y; tangen pada sudut arc
  };
  placeHead(uArc.value);
  return { group, uArc, placeHead, mesh };
}

function makeLeaf() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.55, 0.12, 0.85, 0.75);
  s.quadraticCurveTo(0.2, 0.7, 0, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 10 });
  geo.center();
  const leaf = new THREE.Mesh(geo, mat(C.leaf));
  const vein = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.025, 0.02), mat(0x9fd38a));
  vein.rotation.z = 0.75;
  vein.position.z = 0.07;
  const g = new THREE.Group();
  g.add(leaf, vein);
  return g;
}

function makeBowl() {
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push(new THREE.Vector2(0.15 + Math.sin(t * Math.PI * 0.5) * 1.25, -0.62 + t * 0.78));
  }
  pts.push(new THREE.Vector2(1.36, 0.18));
  pts.push(new THREE.Vector2(1.3, 0.2));
  for (let i = 12; i >= 0; i--) {
    const t = i / 12;
    pts.push(new THREE.Vector2(0.1 + Math.sin(t * Math.PI * 0.5) * 1.17, -0.52 + t * 0.7));
  }
  const geo = new THREE.LatheGeometry(pts, 48);
  const bowl = new THREE.Mesh(geo, mat(C.bowl, { side: THREE.DoubleSide, flatShading: false, roughness: 0.55 }));
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.12, 32), mat(C.bowlIn, { flatShading: false }));
  foot.position.y = -0.66;
  const g = new THREE.Group();
  g.add(bowl, foot);
  return g;
}

function makeCarrot() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.95, 7, 3), mat(C.carrot));
  body.rotation.z = Math.PI;
  g.add(body);
  for (let i = 0; i < 3; i++) {
    const l = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.36, 4), mat(C.carrotTop));
    l.position.set((i - 1) * 0.06, 0.6, 0);
    l.rotation.z = (i - 1) * 0.4;
    g.add(l);
  }
  return g;
}

function makeBroccoli() {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.42, 7), mat(C.brocStem));
  stem.position.y = -0.2;
  g.add(stem);
  const crown = [
    [0, 0.12, 0, 0.24],
    [0.18, 0.05, 0.05, 0.18],
    [-0.18, 0.05, 0.02, 0.18],
    [0.02, 0.06, 0.18, 0.17],
    [0, 0.04, -0.17, 0.17],
  ];
  for (const [x, y, z, r] of crown) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat(C.broc));
    b.position.set(x, y, z);
    g.add(b);
  }
  return g;
}

function makeCorn() {
  const g = new THREE.Group();
  const cob = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.55, 3, 8), mat(C.corn));
  g.add(cob);
  const husk = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 4), mat(C.carrotTop));
  husk.position.set(0.1, -0.35, 0);
  husk.rotation.z = -0.5;
  g.add(husk);
  return g;
}

function makePea() {
  return new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), mat(C.pea, { flatShading: false }));
}

function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(15,51,32,0.38)");
  g.addColorStop(1, "rgba(15,51,32,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ mode?: 'hero'|'bowl', reduced?: boolean, stations?: number }} opts
 */
export function createRingScene(canvas, { mode = "hero", reduced = false, stations = 5 } = {}) {
  const small = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small || (window.devicePixelRatio || 1) < 2, alpha: true, powerPreference: small ? "default" : "high-performance", failIfMajorPerformanceCaveat: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.25 : 1.75));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.45, 12.5);
  camera.lookAt(0, 0.3, 0);

  scene.add(new THREE.HemisphereLight(0xfff8e7, 0x1e5e3a, 1.35));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 5, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd166, 0.6);
  rim.position.set(-5, 2, -3);
  scene.add(rim);

  const root = new THREE.Group();
  scene.add(root);

  // Cincin (logo): busur terbuka di kanan atas
  const R = 2.55;
  const ring = makeRing(R, 0.17);
  const ringPivot = new THREE.Group();
  ringPivot.rotation.z = Math.PI * 0.42; // celah di kanan atas, seperti logo
  ringPivot.add(ring.group);
  root.add(ringPivot);

  // Daun di puncak cincin
  const leaf = makeLeaf();
  leaf.scale.setScalar(1.15);
  leaf.position.set(0.55, R + 0.6, 0.05);
  leaf.rotation.z = -0.2;
  const stem = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 24, Math.PI * 0.5), mat(C.ring, { flatShading: false }));
  stem.position.set(0.02, R - 0.05, 0);
  stem.rotation.z = Math.PI * 0.05;
  root.add(leaf, stem);

  // Penanda stasiun di sepanjang cincin
  const stationMeshes = [];
  for (let i = 0; i < stations; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), mat(0xebf5e9, { flatShading: false, roughness: 0.3, emissive: 0x000000 }));
    const a = (OPEN_ARC / (stations - 1)) * i;
    s.position.set(Math.cos(a) * R, Math.sin(a) * R, 0.2);
    ring.group.add(s);
    stationMeshes.push(s);
  }

  // Mangkuk + bahan
  const bowl = makeBowl();
  bowl.position.set(0, -0.55, 0);
  bowl.rotation.x = 0.32;
  root.add(bowl);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.2), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  shadow.position.set(0, -1.55, -0.4);
  root.add(shadow);

  const carrot = makeCarrot();
  const broc = makeBroccoli();
  const corn = makeCorn();
  const peas = [makePea(), makePea(), makePea()];
  const ingredients = [carrot, broc, corn, ...peas];
  // Posisi istirahat di dalam mangkuk (seperti logo)
  const rest = [
    { p: [-0.62, 0.18, 0.2], r: [0, 0, 0.55], s: 1 },
    { p: [0.0, 0.32, 0.05], r: [0.2, 0.3, 0], s: 1.25 },
    { p: [0.66, 0.12, 0.2], r: [0, 0, -0.9], s: 1 },
    { p: [-0.75, 1.45, 0.1], r: [0, 0, 0], s: 1 },
    { p: [0.85, 1.25, 0.1], r: [0, 0, 0], s: 0.9 },
    { p: [1.1, 1.55, 0.1], r: [0, 0, 0], s: 0.8 },
  ];
  ingredients.forEach((m, i) => {
    m.position.set(...rest[i].p);
    m.rotation.set(...rest[i].r);
    m.scale.setScalar(rest[i].s);
    m.userData.rest = rest[i];
    root.add(m);
  });

  const state = {
    t: 0,
    progress: 0,
    pointer: { x: 0, y: 0 },
    tilt: { x: 0, y: 0 },
    fill: mode === "bowl" ? 0 : ingredients.length,
    running: false,
    visible: true,
  };

  if (mode === "bowl") {
    ingredients.forEach((m) => (m.visible = false));
    ring.uArc.value = TAU * 0.2;
    ring.placeHead(ring.uArc.value);
  }

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Jaga agar seluruh cincin muat di layar sempit
    // Jaga agar seluruh cincin (lebar ~3.1 unit dari pusat) muat di layar sempit
    const halfTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.z = Math.max(12.5, 3.25 / (halfTan * camera.aspect));
    camera.updateProjectionMatrix();
  }

  function render() {
    renderer.render(scene, camera);
  }

  function tick(_time, dt) {
    if (!state.visible) return;
    const d = Math.min(0.05, (dt || 16) / 1000);
    state.t += d;
    // Diam: cincin berputar pelan; bahan mengambang
    state.tilt.x += (state.pointer.y * 0.18 - state.tilt.x) * 0.06;
    state.tilt.y += (state.pointer.x * 0.28 - state.tilt.y) * 0.06;
    root.rotation.x = state.tilt.x;
    root.rotation.y = state.tilt.y + Math.sin(state.t * 0.35) * 0.06;
    if (mode === "hero") {
      const p = state.progress;
      ring.group.rotation.z = state.t * 0.04 + p * TAU * 0.5;
      ring.uArc.value = OPEN_ARC + (TAU - OPEN_ARC) * Math.max(0, (p - 0.8) / 0.2);
      ring.placeHead(Math.min(ring.uArc.value, TAU - 0.0001));
      stationMeshes.forEach((s, i) => {
        const on = p >= i / (stations - 1) - 0.02 && p > 0.01;
        s.material.color.setHex(on ? C.gold : 0xebf5e9);
        s.scale.setScalar(on ? 1.35 : 1);
      });
    }
    ingredients.forEach((m, i) => {
      if (!m.visible) return;
      const r = m.userData.rest;
      m.position.y = r.p[1] + Math.sin(state.t * 1.2 + i * 1.3) * (i > 2 ? 0.08 : 0.035);
      m.rotation.y = r.r[1] + Math.sin(state.t * 0.6 + i) * 0.25;
    });
    leaf.rotation.z = -0.2 + Math.sin(state.t * 0.9) * 0.05;
    render();
  }

  resize();
  render();

  const api = {
    start() {
      if (reduced || state.running) return;
      state.running = true;
      gsap.ticker.add(tick);
    },
    stop() {
      state.running = false;
      gsap.ticker.remove(tick);
    },
    setVisible(v) {
      state.visible = v;
    },
    setPointer(x, y) {
      state.pointer.x = x;
      state.pointer.y = y;
    },
    setProgress(p) {
      state.progress = p;
      if (reduced) {
        tick(0, 0);
      }
    },
    /** Mode mangkuk (onboarding): isi n bahan, busur cincin menutup bertahap. */
    setFill(n) {
      const target = Math.max(0, Math.min(ingredients.length, n));
      ingredients.forEach((m, i) => {
        const should = i < target;
        if (should && !m.visible) {
          m.visible = true;
          if (!reduced) {
            gsap.fromTo(m.position, { y: m.userData.rest.p[1] + 3.2 }, { y: m.userData.rest.p[1], duration: 0.9, ease: "expo.out" });
            gsap.fromTo(m.scale, { x: 0.2, y: 0.2, z: 0.2 }, { x: m.userData.rest.s, y: m.userData.rest.s, z: m.userData.rest.s, duration: 0.7, ease: "back.out(1.6)" });
          }
        } else if (!should) m.visible = false;
      });
      const arc = TAU * 0.2 + (TAU * 0.999 - TAU * 0.2) * (target / ingredients.length);
      if (reduced) {
        ring.uArc.value = arc;
        ring.placeHead(arc);
        render();
      } else {
        gsap.to(ring.uArc, { value: arc, duration: 1.1, ease: "expo.out", onUpdate: () => ring.placeHead(ring.uArc.value) });
      }
      state.fill = target;
    },
    resize() {
      resize();
      render();
    },
    render,
    dispose() {
      api.stop();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        if (o.material) [].concat(o.material).forEach((m) => {
          m.map?.dispose?.();
          m.dispose();
        });
      });
      renderer.dispose();
    },
  };
  return api;
}
