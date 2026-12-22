import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * A vintage telephone handset hanging on its coiled cord, drawn in real 3D (three.js).
 *
 * The scroll only says how far down the handset should be (`drop`, 0 to 1) and how much it is
 * ringing (`ring`). The handset follows on a spring, so it overshoots, bounces and settles,
 * swings a little on its cord and turns slowly as the coils unwind. Scrolling back reverses it.
 */
export interface Telephone {
  /** Where the scroll wants the handset: 0 above the screen, 1 at rest. Ring is 0 to 1. */
  set(state: { drop: number; ring: number; visible: boolean }): void;
  /** Screen box of the handset in px, for the click area and the table shadow */
  box(): { x: number; y: number; w: number; h: number; bottom: number } | null;
  hover(on: boolean): void;
}

export interface Layout {
  /** Where the cord meets the handset at rest, as a share of the screen */
  x: number;
  y: number;
  /** Handset length as a share of screen height */
  size: number;
}

export function createTelephone(canvas: HTMLCanvasElement, layout: () => Layout, onFrame?: () => void): Telephone {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  scene.environmentIntensity = 0.55;

  const FOV = 28;
  const CAM_Z = 14;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, CAM_Z);

  // The same warm lamp that lights the book, from the upper left; a soft cool edge from behind
  const key = new THREE.DirectionalLight(0xffe6c4, 2.4);
  key.position.set(-6, 6, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb9c6ff, 1.5);
  rim.position.set(6, 3, -5);
  scene.add(rim);
  const top = new THREE.DirectionalLight(0xffffff, 0.6);
  top.position.set(0, 8, 2);
  scene.add(top);
  scene.add(new THREE.HemisphereLight(0x8a8072, 0x0a0a0c, 0.3));

  // Glossy black bakelite
  const bakelite = new THREE.MeshPhysicalMaterial({
    color: 0x0a0a0b,
    roughness: 0.34,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
  const cordMat = new THREE.MeshPhysicalMaterial({ color: 0x060607, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 0.18 });

  // ---------------------------------------------------------------- handset, built along x
  // A classic desk-phone receiver: an oval handle that swells into two bell-shaped cups,
  // the cup faces turned slightly towards each other.
  const model = new THREE.Group();
  const CUP_X = 1.1;
  const handle = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-CUP_X - 0.04, -0.06, 0),
    new THREE.Vector3(-0.92, 0.2, 0),
    new THREE.Vector3(-0.45, 0.31, 0),
    new THREE.Vector3(0, 0.33, 0),
    new THREE.Vector3(0.45, 0.31, 0),
    new THREE.Vector3(0.92, 0.2, 0),
    new THREE.Vector3(CUP_X + 0.04, -0.06, 0),
  ]);
  const handleGeo = (() => {
    const N = 140;
    const M = 36;
    const pos: number[] = [];
    const nor: number[] = [];
    const idx: number[] = [];
    const smooth = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const p = handle.getPoint(t);
      const T = handle.getTangent(t);
      const nx = -T.y;
      const ny = T.x;
      const k = smooth(0.55, 1, Math.abs(2 * t - 1));
      const ry = 0.125 + 0.12 * k; // height of the oval
      const rz = 0.165 + 0.17 * k; // width of the oval
      for (let j = 0; j <= M; j++) {
        const a = (j / M) * Math.PI * 2;
        const c = Math.cos(a);
        const sn = Math.sin(a);
        pos.push(p.x + nx * c * ry, p.y + ny * c * ry, sn * rz);
        const n = new THREE.Vector3((nx * c) / ry, (ny * c) / ry, sn / rz).normalize();
        nor.push(n.x, n.y, n.z);
      }
    }
    for (let i = 0; i < N; i++)
      for (let j = 0; j < M; j++) {
        const a = i * (M + 1) + j;
        const b = a + M + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  })();
  model.add(new THREE.Mesh(handleGeo, bakelite));

  // The cups: a rounded bell with a rolled rim
  const cupProfile = [
    [0.001, 0.12],
    [0.2, 0.11],
    [0.3, 0.06],
    [0.37, -0.02],
    [0.425, -0.12],
    [0.452, -0.22],
    [0.455, -0.3],
    [0.445, -0.36],
    [0.42, -0.395],
    [0.395, -0.41],
    [0.37, -0.405],
    [0.358, -0.39],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const cupGeo = new THREE.LatheGeometry(cupProfile, 72);

  // The perforated caps, drawn as a colour map and a relief map
  const capTextures = (holes: [number, number, number][]) => {
    const size = 512;
    const make = (base: string, hole: string, blur: number) => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d')!;
      g.fillStyle = base;
      g.fillRect(0, 0, size, size);
      // A fine turned groove near the edge
      g.strokeStyle = hole;
      g.globalAlpha = 0.5;
      g.lineWidth = 5;
      g.beginPath();
      g.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha = 1;
      g.filter = `blur(${blur}px)`;
      g.fillStyle = hole;
      holes.forEach(([x, y, r]) => {
        g.beginPath();
        g.arc(size / 2 + x * size, size / 2 + y * size, r * size, 0, Math.PI * 2);
        g.fill();
      });
      const t = new THREE.CanvasTexture(c);
      t.anisotropy = 4;
      return t;
    };
    const map = make('#1b1b1d', '#020202', 0.6);
    map.colorSpace = THREE.SRGBColorSpace;
    return { map, bumpMap: make('#ffffff', '#000000', 2) };
  };
  const ring = (count: number, radius: number, r: number, turn = 0): [number, number, number][] =>
    Array.from({ length: count }, (_, k) => {
      const a = (k / count) * Math.PI * 2 + turn;
      return [Math.cos(a) * radius, Math.sin(a) * radius, r];
    });
  const earHoles: [number, number, number][] = [[0, 0, 0.022], ...ring(6, 0.075, 0.02)];
  const mouthHoles: [number, number, number][] = [
    [0, 0, 0.018],
    ...ring(6, 0.06, 0.017),
    ...ring(12, 0.12, 0.017, 0.26),
    ...ring(18, 0.18, 0.016),
    ...ring(24, 0.24, 0.015, 0.13),
  ];
  const capMat = (holes: [number, number, number][]) =>
    new THREE.MeshPhysicalMaterial({ ...capTextures(holes), bumpScale: 2.2, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.2 });

  const makeCup = (x: number, tilt: number, holes: [number, number, number][]) => {
    const cup = new THREE.Group();
    cup.add(new THREE.Mesh(cupGeo, bakelite));
    // The cap sits just inside the rim, slightly domed
    const capGeo = new THREE.CircleGeometry(0.362, 64);
    capGeo.rotateX(Math.PI / 2);
    const cp = capGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const r2 = (cp.getX(i) ** 2 + cp.getZ(i) ** 2) / 0.362 ** 2;
      cp.setY(i, -0.392 - 0.022 * (1 - r2));
    }
    capGeo.computeVertexNormals();
    cup.add(new THREE.Mesh(capGeo, capMat(holes)));
    cup.position.set(x, -0.02, 0);
    cup.rotation.z = tilt;
    model.add(cup);
  };
  makeCup(-CUP_X, 0.16, earHoles);
  makeCup(CUP_X, -0.16, mouthHoles);

  // Where the cord goes in: a tapered strain relief on the outer end of the mouthpiece
  const relief = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.085, 0.26, 24), bakelite);
  relief.position.set(CUP_X + 0.43, -0.06, 0);
  relief.rotation.z = Math.PI / 2 + 0.35;
  model.add(relief);
  const ATTACH = new THREE.Vector3(CUP_X + 0.55, -0.02, 0);

  // Hang it: the mouthpiece end up, the cord attachment at the group origin
  const handset = new THREE.Group();
  model.rotation.z = Math.PI / 2;
  model.position.copy(ATTACH.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2).multiplyScalar(-1));
  handset.add(model);
  scene.add(handset);

  // ---------------------------------------------------------------- coiled cord, rebuilt in place
  const COILS = 95;
  const PER = 12;
  const SEGS = COILS * PER + 40;
  const RAD = 9;
  const WIRE = 0.03;
  const cordGeo = new THREE.BufferGeometry();
  const pos = new Float32Array((SEGS + 1) * RAD * 3);
  const nor = new Float32Array((SEGS + 1) * RAD * 3);
  const idx: number[] = [];
  for (let i = 0; i < SEGS; i++)
    for (let j = 0; j < RAD; j++) {
      const a = i * RAD + j;
      const b = i * RAD + ((j + 1) % RAD);
      const c = (i + 1) * RAD + j;
      const d = (i + 1) * RAD + ((j + 1) % RAD);
      idx.push(a, c, b, b, c, d);
    }
  cordGeo.setIndex(idx);
  cordGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  cordGeo.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  const cord = new THREE.Mesh(cordGeo, cordMat);
  cord.frustumCulled = false;
  scene.add(cord);

  const path = Array.from({ length: SEGS + 1 }, () => new THREE.Vector3());
  const tmp = { t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3(), u: new THREE.Vector3(), v: new THREE.Vector3(), up: new THREE.Vector3() };
  const buildCord = (A: THREE.Vector3, B: THREE.Vector3, twist: number, bow: number) => {
    const axis = B.clone().sub(A);
    const L = axis.length();
    axis.normalize();
    tmp.up.set(0, 0, 1);
    tmp.u.crossVectors(axis, tmp.up).normalize();
    tmp.v.crossVectors(axis, tmp.u).normalize();
    const R = 0.1;
    for (let i = 0; i <= SEGS; i++) {
      const s = i / SEGS;
      // Straight lead-out at the handset end, coils along the rest
      const coilS = Math.min(1, s / 0.93);
      const r = R * Math.min(1, coilS / 0.02) * (s > 0.93 ? Math.max(0, 1 - (s - 0.93) / 0.07) : 1);
      const a = coilS * COILS * Math.PI * 2 + twist * s;
      const p = path[i];
      p.copy(A).addScaledVector(axis, L * s);
      p.addScaledVector(tmp.u, Math.cos(a) * r + Math.sin(Math.PI * s) * bow);
      p.addScaledVector(tmp.v, Math.sin(a) * r);
    }
    // Tube around the path with parallel-transported frames
    let prevN = new THREE.Vector3().copy(tmp.v);
    for (let i = 0; i <= SEGS; i++) {
      const p0 = path[Math.max(0, i - 1)];
      const p1 = path[Math.min(SEGS, i + 1)];
      tmp.t.subVectors(p1, p0).normalize();
      tmp.b.crossVectors(tmp.t, prevN).normalize();
      tmp.n.crossVectors(tmp.b, tmp.t).normalize();
      prevN = tmp.n.clone();
      for (let j = 0; j < RAD; j++) {
        const ang = (j / RAD) * Math.PI * 2;
        const cx = Math.cos(ang);
        const sy = Math.sin(ang);
        const nx = tmp.n.x * cx + tmp.b.x * sy;
        const ny = tmp.n.y * cx + tmp.b.y * sy;
        const nz = tmp.n.z * cx + tmp.b.z * sy;
        const k = (i * RAD + j) * 3;
        nor[k] = nx;
        nor[k + 1] = ny;
        nor[k + 2] = nz;
        pos[k] = path[i].x + nx * WIRE;
        pos[k + 1] = path[i].y + ny * WIRE;
        pos[k + 2] = path[i].z + nz * WIRE;
      }
    }
    cordGeo.attributes.position.needsUpdate = true;
    cordGeo.attributes.normal.needsUpdate = true;
  };

  // ---------------------------------------------------------------- sizing
  let vw = 0;
  let vh = 0;
  let worldH = 0;
  const resize = () => {
    if (vw && !canvas.clientWidth) return; // the scene is out of the page just now
    vw = canvas.clientWidth;
    vh = canvas.clientHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    worldH = 2 * CAM_Z * Math.tan((FOV * Math.PI) / 360);
  };
  resize();
  window.addEventListener('resize', resize);
  const toWorld = (x: number, y: number) => new THREE.Vector3((x - 0.5) * worldH * (vw / vh), (0.5 - y) * worldH, 0);

  // ---------------------------------------------------------------- motion
  const want = { drop: 0, ring: 0, visible: false };
  const sim = { y: 0, vy: 0, sw: 0, vsw: 0, hov: 0, init: false };
  let running = false;
  let last = 0;
  let clock = 0;
  const attach = new THREE.Vector3();
  const anchor = new THREE.Vector3();

  const frame = (now: number) => {
    if (!want.visible) {
      running = false;
      sim.init = false;
      renderer.clear();
      return;
    }
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    clock += dt;
    const L = layout();
    const rest = toWorld(L.x, L.y);
    const scale = (L.size * worldH) / 2.9;
    handset.scale.setScalar(scale);
    const top = worldH / 2 + 3.4 * scale; // fully above the screen
    const target = top + (rest.y - top) * want.drop;

    // Spring towards where the scroll wants it, with a little overshoot and bounce
    if (!sim.init) {
      sim.y = target;
      sim.init = true;
    }
    const k = 70;
    const c = 9;
    sim.vy += (k * (target - sim.y) - c * sim.vy) * dt;
    sim.y += sim.vy * dt;
    // Pendulum swing, nudged by the vertical motion
    sim.vsw += (-18 * sim.sw - 2.2 * sim.vsw + sim.vy * 0.09) * dt;
    sim.sw += sim.vsw * dt;
    sim.hov += ((hovering ? 1 : 0) - sim.hov) * Math.min(1, dt * 7);

    const idle = Math.sin(clock * 1.05) * 0.035;
    const ringShake = want.ring * Math.sin(clock * 46) * 0.07 * (0.6 + 0.4 * Math.sin(clock * 7));
    attach.set(rest.x + Math.sin(sim.sw) * 0.5 * scale, sim.y + sim.hov * 0.12 * scale, 0);
    handset.position.copy(attach);
    handset.rotation.set(0.06, Math.PI + 0.5 + Math.sin(clock * 0.45) * 0.2 + sim.hov * 0.3, sim.sw + idle + ringShake - sim.hov * 0.06);

    anchor.set(rest.x - 0.15 * scale, worldH / 2 + 1.5, -0.2);
    buildCord(anchor, attach, clock * 0.4, Math.sin(sim.sw) * 0.25 + sim.vy * 0.01);
    renderer.render(scene, camera);
    onFrame?.();
    requestAnimationFrame(frame);
  };

  // Build the shaders in the background now, so the first frame does not stall the scroll
  renderer.compileAsync(scene, camera).catch(() => undefined);

  let hovering = false;
  const box = () => {
    if (!want.visible) return null;
    const b = new THREE.Box3().setFromObject(model);
    const corners = [b.min, b.max].flatMap((p) => [p.clone(), new THREE.Vector3(p.x, b.min.y, b.max.z), new THREE.Vector3(b.max.x, p.y, b.min.z)]);
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    corners.forEach((p) => {
      p.project(camera);
      const sx = ((p.x + 1) / 2) * vw;
      const sy = ((1 - p.y) / 2) * vh;
      x0 = Math.min(x0, sx);
      x1 = Math.max(x1, sx);
      y0 = Math.min(y0, sy);
      y1 = Math.max(y1, sy);
    });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, bottom: y1 };
  };

  return {
    set(state) {
      Object.assign(want, state);
      if (want.visible && !running) {
        running = true;
        last = 0;
        requestAnimationFrame(frame);
      }
    },
    box,
    hover(on) {
      hovering = on;
    },
  };
}
