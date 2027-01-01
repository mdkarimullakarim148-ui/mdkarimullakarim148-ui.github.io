import * as THREE from 'three';
import { isLight } from '../lib/layout';

/**
 * The paper plane as a real folded model: a keel folded down from the centre crease, two wings
 * with a little dihedral and small winglets folded up at the tips, all from one sheet of paper.
 *
 * The same sheet also unfolds: `fold` takes it from the folded plane to a flat triangle, and
 * `spread` from the triangle to the full sheet that carries the About text (drawn by CSS on top).
 *
 * It draws into a small canvas that follows the plane, with a camera that matches the CSS
 * perspective of the plane layer exactly, so the 3D model and the CSS sheet line up to the pixel.
 */

export interface PlaneState {
  x: number; // screen px, plane centre
  y: number;
  r: number; // heading, deg (CSS rotateZ)
  p: number; // pitch, deg (CSS rotateX)
  b: number; // bank, deg (CSS rotateY)
  length: number; // folded plane length, px
  fold: number; // 1 folded, 0 flat triangle
  spread: number; // 0 triangle, 1 full sheet
  sheetW: number; // full sheet size on screen, px
  sheetH: number;
  bob: boolean; // gentle float while it hovers
  visible: boolean;
}

export interface PlaneModel {
  set(state: PlaneState): void;
}

const TEX = isLight() ? 512 : 1024; // paper texture width; phones have less memory
const PERSPECTIVE = 1200; // the CSS perspective of .pp-layer
const KEEL = 0.4; // share of each half of the sheet that folds down into the keel
const HALF = 0.34; // half the width of the folded plane, in plane lengths
const TIP = 0.86; // where the winglet fold starts, along the wing
const S_STEPS = [0, KEEL / 2, KEEL, ...[0.3, 0.6, TIP, 1].map((q) => KEEL + (1 - KEEL) * q)];
const T_STEPS = Array.from({ length: 13 }, (_, i) => i / 12);

/** Airmail stripes, in sheet px: the same numbers draw the border of the CSS letter (plane.css) */
export const AIRMAIL = { band: 12, period: 52 };

const fibres = (g: CanvasRenderingContext2D, w: number, h: number, tint: string) => {
  for (let i = 0; i < 2400; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? tint : '255,255,255'},${0.03 + Math.random() * 0.04})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 6, 0.7);
  }
};

/**
 * The plane is folded from an airmail letter: white paper with the red and blue striped border,
 * which ends up along the wing tips and the tail. The back of the sheet is royal blue.
 */
function paperTexture(aspect: number, sheetW: number, back: boolean): THREE.CanvasTexture {
  const w = TEX;
  const h = Math.round(w * aspect);
  const px = w / sheetW; // texture px per sheet px
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  if (back) {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#2a4fb8');
    grad.addColorStop(1, '#17368c');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    fibres(g, w, h, '6,18,60');
  } else {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#f5f3ee');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    fibres(g, w, h, '120,110,90');
  }
  // Striped border: red, white, blue, white, at 45 degrees
  const band = AIRMAIL.band * px;
  const per = AIRMAIL.period * px;
  g.save();
  g.beginPath();
  g.rect(0, 0, w, h);
  g.rect(band, band, w - band * 2, h - band * 2);
  g.clip('evenodd');
  const colors = back ? ['#ffffff', '#2a4fb8', '#c4121a', '#2a4fb8'] : ['#c4121a', '#ffffff', '#17368c', '#ffffff'];
  const parts = [18, 8, 18, 8].map((v) => (v / 52) * per);
  for (let x = -h - per; x < w + h; x += per) {
    let o = 0;
    parts.forEach((pw, i) => {
      g.fillStyle = colors[i];
      g.beginPath();
      g.moveTo(x + o, 0);
      g.lineTo(x + o + pw, 0);
      g.lineTo(x + o + pw + h, h);
      g.lineTo(x + o + h, h);
      g.fill();
      o += pw;
    });
  }
  g.restore();
  // The creases of a dart fold
  const line = (x0: number, y0: number, x1: number, y1: number, a: number) => {
    g.strokeStyle = back ? `rgba(255,255,255,${a})` : `rgba(13,27,62,${a})`;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0 * w, y0 * h);
    g.lineTo(x1 * w, y1 * h);
    g.stroke();
  };
  line(0.5, 0, 0.5, 1, 0.12);
  [KEEL, KEEL + (1 - KEEL) * TIP].forEach((s) => {
    line(0.5 - s / 2, 0, 0.5 - s / 2, 1, 0.06);
    line(0.5 + s / 2, 0, 0.5 + s / 2, 1, 0.06);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * The bold stripes the folded plane wears: along the wing tips and the trailing edge. They fade
 * out as the sheet opens, leaving the thin border of the letter.
 */
function stripeTexture(aspect: number): THREE.CanvasTexture {
  const w = TEX;
  const h = Math.round(w * aspect);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const edge = ((1 - (KEEL + (1 - KEEL) * TIP)) / 2) * w; // the winglets
  const tail = h * 0.13;
  g.beginPath();
  g.rect(0, 0, edge, h);
  g.rect(w - edge, 0, edge, h);
  g.rect(0, h - tail, w, tail);
  g.clip();
  const u = w / 1024;
  const per = 112 * u;
  const parts: [string, number][] = [['#c4121a', 38 * u], ['#ffffff', 18 * u], ['#17368c', 38 * u], ['#ffffff', 18 * u]];
  for (let x = -h - per; x < w + h; x += per) {
    let o = 0;
    parts.forEach(([col, pw]) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x + o, 0);
      g.lineTo(x + o + pw, 0);
      g.lineTo(x + o + pw + h, h);
      g.lineTo(x + o + h, h);
      g.fill();
      o += pw;
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createPlaneModel(canvas: HTMLCanvasElement, sheetAspect: number, sheetW: number): PlaneModel {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 1, PERSPECTIVE * 4);
  // Everything below lives in CSS pixels: x right, y down, z towards the viewer
  const css = new THREE.Group();
  css.scale.y = -1;
  scene.add(css);

  // Daylight: a warm sun from the upper left, cool sky fill, and a rim from behind that lights
  // the edges of the folds so the shape reads on dark scenes too
  css.add(new THREE.HemisphereLight(0xffffff, 0x8fa4d6, 1.25));
  const key = new THREE.DirectionalLight(0xfff1dc, 2.6);
  key.position.set(-700, -900, 1100);
  css.add(key);
  const fill = new THREE.DirectionalLight(0xbcd2ff, 0.55);
  fill.position.set(800, 300, 600);
  css.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.1);
  rim.position.set(300, 900, -900);
  css.add(rim);

  // --- The sheet as a grid of (s, t): s across from -1 to 1, t from the nose (0) to the tail (1) ---
  const S = [...S_STEPS.slice(1).map((s) => -s).reverse(), ...S_STEPS];
  const cols = S.length;
  const rows = T_STEPS.length;
  const grid: number[] = [];
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i;
      grid.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
    }
  }
  // Flat shading: every triangle has its own corners, so each fold is a crisp edge
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(grid.length * 3);
  const uv = new Float32Array(grid.length * 2);
  grid.forEach((v, k) => {
    uv[k * 2] = S[v % cols] * 0.5 + 0.5;
    uv[k * 2 + 1] = 1 - T_STEPS[Math.floor(v / cols)];
  });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));

  const paper = (back: boolean) => {
    const map = paperTexture(sheetAspect, sheetW, back);
    return new THREE.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: 0x000000,
      roughness: 0.72,
      metalness: 0,
      side: back ? THREE.BackSide : THREE.FrontSide,
    });
  };
  const top = paper(false);
  const under = paper(true);
  const stripes = new THREE.MeshStandardMaterial({
    map: stripeTexture(sheetAspect),
    transparent: true,
    roughness: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -4,
    side: THREE.DoubleSide,
  });
  const plane = new THREE.Group();
  const stripeMesh = new THREE.Mesh(geo, stripes);
  stripeMesh.renderOrder = 1;
  plane.add(new THREE.Mesh(geo, top), new THREE.Mesh(geo, under), stripeMesh);
  plane.matrixAutoUpdate = false;
  css.add(plane);

  const grid3 = new Float32Array(cols * rows * 3);
  const rad = Math.PI / 180;
  const shape = (st: PlaneState) => {
    const f = st.fold;
    const m = st.spread;
    const L = st.length;
    const keelA = 86 * rad * f; // keel layers hang almost straight down
    const dih = 22 * rad * f; // wings tilt up a little
    const tip = 72 * rad * f; // winglets fold up
    for (let j = 0; j < rows; j++) {
      const t = T_STEPS[j];
      const kw = KEEL * HALF * t * L;
      const ww = (1 - KEEL) * HALF * t * L;
      const cz = -kw * Math.sin(keelA); // the centre crease, bottom of the keel
      for (let i = 0; i < cols; i++) {
        const s = S[i];
        const side = Math.sign(s) || 1;
        const a = Math.abs(s);
        let x: number;
        let z: number;
        if (a <= KEEL) {
          const q = a / KEEL;
          x = side * q * kw * Math.cos(keelA);
          z = cz + q * kw * Math.sin(keelA);
        } else {
          const rootX = kw * Math.cos(keelA);
          const q = (a - KEEL) / (1 - KEEL);
          const r0 = Math.min(q, TIP) * ww;
          const r1 = Math.max(0, q - TIP) * ww;
          x = side * (rootX + r0 * Math.cos(dih) + r1 * Math.cos(tip));
          z = r0 * Math.sin(dih) + r1 * Math.sin(tip);
        }
        let y = (t - 0.5) * L;
        // Triangle to full sheet
        if (m > 0) {
          x += (s * st.sheetW * 0.5 - x) * m;
          y += ((t - 0.5) * st.sheetH - y) * m;
          z *= 1 - m;
        }
        const o = (j * cols + i) * 3;
        grid3[o] = x;
        grid3[o + 1] = y;
        grid3[o + 2] = z + L * 0.04 * f; // lift so the body turns about its middle
      }
    }
    grid.forEach((v, k) => {
      pos[k * 3] = grid3[v * 3];
      pos[k * 3 + 1] = grid3[v * 3 + 1];
      pos[k * 3 + 2] = grid3[v * 3 + 2];
    });
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    // Flat sheet: the light no longer matters, so it matches the CSS sheet exactly
    [top, under].forEach((mat) => {
      mat.color.setScalar(1 - m);
      mat.emissive.setScalar(m);
    });
    stripes.opacity = 1 - Math.min(1, m * 2.5);
    stripeMesh.visible = stripes.opacity > 0;
  };

  let want: PlaneState | null = null;
  let sizeW = 0;
  let sizeH = 0;
  let sizeDpr = 0;
  let dirty = false;
  let running = false;
  const M = new THREE.Matrix4();
  const R = new THREE.Matrix4();

  const frame = (now: number) => {
    if (!want || !want.visible) {
      running = false;
      canvas.style.visibility = 'hidden';
      return;
    }
    requestAnimationFrame(frame);
    if (!dirty && !want.bob) return;
    dirty = false;
    const st = want;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const bob = st.bob ? Math.sin((now / 3200) * Math.PI * 2) * 5 : 0;
    const cy = st.y + bob;

    // A canvas just big enough for the plane, moved with it. While it unfolds (a quick, moving
    // moment) it draws at a lower resolution, so the bigger canvas costs no frames.
    const spreadOut = st.spread > 0.02;
    const dpr = spreadOut ? 1 : Math.min(window.devicePixelRatio, 2);
    const reachX = Math.max(st.length * 0.75, st.sheetW * 0.5 * st.spread * 1.12) + 24;
    const reachY = Math.max(st.length * 0.75, st.sheetH * 0.5 * st.spread * 1.12) + 24;
    const w = Math.ceil((reachX * 2) / 96) * 96;
    const h = Math.ceil((reachY * 2) / 96) * 96;
    if (w !== sizeW || h !== sizeH || dpr !== sizeDpr) {
      sizeW = w;
      sizeH = h;
      sizeDpr = dpr;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    }
    const left = Math.round(st.x - w / 2);
    const top = Math.round(cy - h / 2);
    canvas.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    camera.fov = (2 * Math.atan(H / 2 / PERSPECTIVE)) / rad;
    camera.aspect = W / H;
    camera.position.set(W / 2, -H / 2, PERSPECTIVE);
    camera.lookAt(W / 2, -H / 2, 0);
    camera.setViewOffset(W, H, left, top, w, h);
    camera.updateProjectionMatrix();

    // Riding the air: a slow roll and a little pitch on top of the float
    const roll = st.bob ? Math.sin((now / 2300) * Math.PI * 2) * 6 : 0;
    const nod = st.bob ? Math.sin((now / 3200) * Math.PI * 2 + 1.2) * 3 : 0;
    M.makeTranslation(st.x, cy, 0)
      .multiply(R.makeRotationZ(st.r * rad))
      .multiply(R.makeRotationX((st.p + nod) * rad))
      .multiply(R.makeRotationY((st.b + roll) * rad));
    plane.matrix.copy(M);
    plane.updateMatrixWorld(true);
    renderer.render(scene, camera);
    canvas.style.visibility = 'visible';
  };

  return {
    set(state) {
      want = state;
      if (state.visible) shape(state);
      dirty = true;
      if (!running) {
        running = true;
        requestAnimationFrame(frame);
      }
    },
  };
}
