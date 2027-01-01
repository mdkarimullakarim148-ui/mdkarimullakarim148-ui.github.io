import gsap from 'gsap';
import { onStage, timeOf } from '../lib/scroll';
import { ABOUT_HOLD } from '../scenes/scene0to2';
import { createWordReveal } from '../lib/wordReveal';
import { bookAt, callAt } from '../scenes/sceneBook';
import { isShort, isTall } from '../lib/layout';

/**
 * A paper plane that flies through the whole site with the scroll. On the "Hi, I am Karimulla"
 * slide it unfolds into a sheet with the About text, folds back up, flies on, and at the end
 * lands on the table next to the book.
 *
 * It is one sheet of paper: two halves hinged at the keel. Folded, each half is clipped to a
 * triangle and tilted up; unfolded, both are full rectangles lying flat. Everything it does is
 * a list of keyframes on the stage clock, so it always matches the scenes underneath.
 */

interface Key {
  t: number;
  x: number; // vw
  y: number; // vh
  k: number; // size, 1 = normal plane
  r: number; // heading, 0 = nose up, 90 = nose right
  b: number; // bank
  p: number; // pitch, how much we see it from behind
  h: number; // height above the page, for the shadow
  u: number; // 0 plane, 1 flat sheet
  c: number; // About text, 0 hidden, 1 shown
  stop: boolean;
}

const ABOUT = `
  <div class="pp-about">
    <div class="pp-about__top"><span>About</span><span>Hyderabad, Telangana</span><span>Since 2019</span></div>
    <div class="pp-about__main">
      <h3 class="pp-about__head">Visual stories that connect, engage and drive results.</h3>
      <p class="pp-about__body">I’m Mohammed Karimulla, a video editor, designer and digital marketer. For over seven years I’ve helped creators and brands with reels, ads, motion graphics and brand identities. I also plan the marketing and write the organic content.</p>
      <div class="pp-about__tools" aria-label="Tools">
        <i style="--c:#9999ff;--b:#00005b">Pr</i><i style="--c:#9999ff;--b:#00005b">Ae</i><i style="--c:#31a8ff;--b:#001e36">Ps</i><i style="--c:#ff9a00;--b:#330000">Ai</i><i style="--c:#fff;--b:#1e1e1e">Fg</i><i style="--c:#fff;--b:#10a37f">AI</i>
      </div>
    </div>
    <ul class="pp-about__does">
      <li>Video editing</li><li>Motion graphics</li><li>Branding</li><li>Digital marketing</li><li>Meta and Google ads</li><li>Organic content writing</li><li>Scripts</li><li>UGC ads</li><li>AI videos</li>
    </ul>
  </div>`;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

export function initPaperPlane(): void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = isTall();
  const short = isShort(); // a phone on its side gets a lower sheet with larger text
  const SW = narrow ? 600 : 1000;
  const SH = narrow ? 940 : short ? 520 : 640;

  document.querySelector('.scene-stage')!.insertAdjacentHTML(
    'afterend',
    `<div class="pp-layer${narrow ? ' is-narrow' : short ? ' is-short' : ''}" aria-hidden="false" style="--sw:${SW}px;--sh:${SH}px">
      <canvas class="pp-trail" aria-hidden="true"></canvas>
      <div class="pp">
        <div class="pp-shadow"><i></i></div>
        <div class="pp-bob"><div class="pp-body">
          <div class="pp-fin"></div>
          <div class="pp-wing pp-wing--l"></div>
          <div class="pp-wing pp-wing--r"></div>
          <div class="pp-sheet"><div class="pp-creases"></div>${ABOUT}</div>
        </div></div>
      </div>
      <canvas class="pp-gl" aria-hidden="true"></canvas>
    </div>`
  );
  const layer = document.querySelector<HTMLElement>('.pp-layer')!;
  const pp = layer.querySelector<HTMLElement>('.pp')!;
  const bob = layer.querySelector<HTMLElement>('.pp-bob')!;
  const body = layer.querySelector<HTMLElement>('.pp-body')!;
  const wl = layer.querySelector<HTMLElement>('.pp-wing--l')!;
  const wr = layer.querySelector<HTMLElement>('.pp-wing--r')!;
  const fin = layer.querySelector<HTMLElement>('.pp-fin')!;
  const sheet = layer.querySelector<HTMLElement>('.pp-sheet')!;
  const creases = layer.querySelector<HTMLElement>('.pp-creases')!;
  const shadow = layer.querySelector<HTMLElement>('.pp-shadow')!;
  const shadowShape = shadow.querySelector<HTMLElement>('i')!;
  const trail = layer.querySelector<HTMLCanvasElement>('.pp-trail')!;
  const trailCtx = trail.getContext('2d')!;
  // A soft blur of a trail needs no retina pixels, and a full-screen canvas at 2x is heavy
  const sizeTrail = () => {
    const dpr = 1;
    trail.width = Math.round(window.innerWidth * dpr);
    trail.height = Math.round(window.innerHeight * dpr);
    trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  sizeTrail();

  // The real 3D plane loads after the page; until then (and with reduced motion) the CSS one flies
  let model: import('./PlaneModel').PlaneModel | null = null;
  if (!reduced) {
    import('./PlaneModel').then(({ createPlaneModel }) => {
      const gl = layer.querySelector<HTMLCanvasElement>('.pp-gl')!;
      model = createPlaneModel(gl, SH / SW, SW);
      // A phone short of memory may take the 3D away: carry on with the CSS plane
      gl.addEventListener('webglcontextlost', () => {
        model = null;
        gl.style.visibility = 'hidden';
        render(last);
      });
      render(last);
    }).catch(() => undefined); // no 3D here: the CSS plane keeps flying
  }

  // The About text arrives like a layout being built: headline, words, then the lines and chips
  const content = gsap.timeline({ paused: true });
  createWordReveal(sheet.querySelector<HTMLElement>('.pp-about__head')!, { duration: 0.22, stagger: 0.03 }).enter(content, 0.05);
  content
    .fromTo(sheet.querySelectorAll('.pp-about__top span'), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.2, stagger: 0.05 }, 0)
    .fromTo(sheet.querySelector('.pp-about__body'), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25 }, 0.3)
    .fromTo(sheet.querySelectorAll('.pp-about__tools i'), { scale: 0.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.16, stagger: 0.04, ease: 'back.out(2)' }, 0.5)
    .fromTo(sheet.querySelectorAll('.pp-about__does li'), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.16, stagger: 0.03 }, 0.62);
  content.set({}, {}, 1);

  // Flight plan. Positions in screen percent; p is how far through the scene.
  const keys: Key[] = [];
  const K = (id: string, p: number, x: number, y: number, o: Partial<Key> = {}) =>
    keys.push({ t: timeOf(id, p), x, y, k: 1, r: 60, b: 0, p: 36, h: 1, u: 0, c: 0, stop: false, ...o });
  const A = ABOUT_HOLD;
  // It never flies over words or faces: it rests in empty corners and changes sides above the screen
  K('scene-0', 0, 114, 62, { r: 30, stop: true, p: 22 }); // outside: the opening belongs to the film
  K('scene-0', 0.45, 114, 62, { r: 30, stop: true, p: 22 });
  K('scene-1', 0.12, 90, 50, { r: 10, b: -20 });
  K('scene-1', 0.38, 82, 26, { r: 22, b: -12, k: 0.9 });
  K('scene-1', 0.6, 84, 22, { r: 14, k: 0.9, stop: true });
  K('scene-1', 0.88, 58, 26, { r: -60, b: 30 });
  K('scene-2', 0.12, 16, 54, { r: -130, b: 22 });
  K('scene-2', 0.33, narrow ? 10 : 8, narrow ? 83 : 50, { r: -165, b: 8, k: 0.9, stop: true });
  K('scene-2', A - 0.21, 50, 56, { r: -360, b: 0, p: 8, k: 1.5 });
  K('scene-2', A - 0.14, 50, 53, { r: -360, p: 0, k: 1.5, h: 0.6, u: 1 });
  K('scene-2', A - 0.09, 50, 53, { r: -360, p: 0, h: 0.6, u: 1, c: 1 });
  K('scene-2', A + 0.06, 50, 53, { r: -360, p: 0, h: 0.6, u: 1, c: 1, stop: true });
  K('scene-2', A + 0.09, 50, 53, { r: -360, p: 0, h: 0.6, u: 1, c: 0 });
  K('scene-2', A + 0.15, 50, 54, { r: -360, p: 6, k: 1.4, u: 0 });
  K('scene-2', A + 0.25, 92, 52, { r: -318, b: -28 });
  K('scene-2', 0.98, 94, 26, { r: -330, k: 0.85 });

  // Through the work: rest at one side while a scene holds, cross over at the joins
  // Resting three-quarter on: nose towards the content, tipped so the wings and keel show
  const right = { x: 89, y: 30, r: -34 - 360, b: -24, p: 42 };
  const left = { x: 11, y: 30, r: 34 - 360, b: 24, p: 42 };
  const away = { ...right, x: 114, y: -20 }; // no empty corner on a phone: it waits outside
  const tour: [string, number[], typeof right][] = [
    ['scene-3', [0.3, 0.7], away], // the three titles need the room
    ['scene-6', [0.25, 0.9], narrow ? away : right],
    ['scene-wide', [0.12, 0.92], away], // the film fills the screen
    ['scene-7', [0.2, 0.85], { ...left, x: 9, y: 78 }], // under the headline
    ['scene-fomo', [0.2, 0.82], narrow ? away : { ...right, x: 94, y: 31 }], // between the headline and the ice pops
    ['scene-gz', [0.2, 0.85], { ...right, x: narrow ? 88 : 93, y: narrow ? 26 : 12 }], // above the noticeboard
    ['scene-8', [0.23, 0.53], { ...left, x: 9, y: narrow ? 81 : 74 }], // under the words; gone before the wall of films
    ['scene-9', [0.2, 0.85], { ...left, x: narrow ? 10 : 8, y: narrow ? 80 : 78 }], // under the side cards
  ];
  // In and out by the corner on its own side; it only changes sides above the screen. Neighbouring
  // scenes overlap, so the way across is timed from one rest to the next, not inside either scene.
  const corner = (x: number) => (x > 50 ? 114 : -14);
  tour.forEach(([id, [a, b], spot], i) => {
    const turn = spot.x > 50 ? 1 : -1;
    const before = tour[i - 1];
    if (before) {
      const [idB, [, bB], spotB] = before;
      const from = timeOf(idB, bB);
      const gap = timeOf(id, a) - from;
      K(idB, bB, corner(spotB.x), -20, { r: spotB.r, b: spotB.x > 50 ? 30 : -30, k: 0.85 });
      keys[keys.length - 1].t = from + gap * 0.42;
      K(id, a, corner(spot.x), -20, { r: spot.r, b: -30 * turn, k: 0.85 });
      keys[keys.length - 1].t = from + gap * 0.58;
    }
    K(id, a, spot.x, spot.y, { r: spot.r, b: spot.b, p: spot.p, k: 0.8, stop: true });
    K(id, b, spot.x, spot.y + 4, { r: spot.r, b: spot.b, p: spot.p, k: 0.8, stop: true });
  });
  // The wall of films fills the screen, so it waits outside. It leaves on its own
  // side, clear of the last photo, and changes sides above the screen
  K('scene-9', 0.92, -18, 62, { r: left.r, b: -30, k: 0.85, stop: true });
  K('scene-9', 0.97, -18, -24, { r: left.r, k: 0.85, stop: true });
  K('scene-10', 0.1, 114, -20, { r: -240 });
  K('scene-10', 0.95, 114, -20, { r: -240 });
  // The ending: it dives with the falling films, circles the book and lands beside it
  K('scene-book', bookAt(0.12), 94, 26, { r: -240, b: 26, k: 0.9 });
  K('scene-book', bookAt(0.3), 94, 56, { r: -210, b: -18 });
  K('scene-book', bookAt(0.5), 93, 34, { r: -290, b: -30, k: 0.85 });
  K('scene-book', bookAt(0.62), 90, 62, { r: -200, b: 22, k: 0.8 });
  K('scene-book', bookAt(0.8), narrow ? 72 : 85, narrow ? 82 : 80, { r: -125, b: 0, p: 34, h: 0, k: 0.8, stop: true });
  K('scene-book', callAt(0.06), narrow ? 72 : 85, narrow ? 82 : 80, { r: -125, b: 0, p: 34, h: 0, k: 0.8, stop: true });
  // Out of the telephone's way: a short hop to the front of the book
  // Clear of the contact links: between the number and the book on a tablet, under the book on a phone
  const tablet = innerWidth >= 600;
  K('scene-book', callAt(0.26), narrow ? (tablet ? 60 : 92) : 68, narrow ? (tablet ? 42 : 66) : 64, { r: -170, b: 24, k: 0.8 });
  K('scene-book', callAt(0.42), narrow ? (tablet ? 24 : 86) : 50, narrow ? (tablet ? 39 : 96) : 88, { r: -115, b: 0, p: 34, h: 0, k: 0.7, stop: true });
  K('scene-book', callAt(1), narrow ? (tablet ? 24 : 86) : 50, narrow ? (tablet ? 39 : 96) : 88, { r: -115, b: 0, p: 34, h: 0, k: 0.7, stop: true });
  keys.sort((a, b) => a.t - b.t);

  // Smooth curve through the keys (time-based Hermite), with real stops where a scene holds
  const props = ['x', 'y', 'k', 'r', 'b', 'p', 'h'] as const;
  const tangent = (i: number, prop: (typeof props)[number]) => {
    const k = keys[i];
    if (k.stop || i === 0 || i === keys.length - 1) return 0;
    return (keys[i + 1][prop] - keys[i - 1][prop]) / (keys[i + 1].t - keys[i - 1].t);
  };
  const sample = (t: number) => {
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    const a = keys[i];
    const b = keys[i + 1];
    const dt = b.t - a.t || 1;
    const s = clamp01((t - a.t) / dt);
    const h00 = 2 * s ** 3 - 3 * s ** 2 + 1;
    const h10 = s ** 3 - 2 * s ** 2 + s;
    const h01 = -2 * s ** 3 + 3 * s ** 2;
    const h11 = s ** 3 - s ** 2;
    const out = {} as Record<(typeof props)[number] | 'u' | 'c', number>;
    props.forEach((p) => {
      out[p] = h00 * a[p] + h10 * dt * tangent(i, p) + h01 * b[p] + h11 * dt * tangent(i + 1, p);
    });
    out.u = lerp(a.u, b.u, smooth(s));
    out.c = lerp(a.c, b.c, smooth(s));
    if (t <= keys[0].t) Object.assign(out, keys[0]);
    return out;
  };

  const LENGTH = narrow ? 112 : 182; // plane length on screen, px

  // A soft contrail behind it, worked out from the same flight plan, so it shrinks to nothing
  // whenever the plane rests. Drawn as one tapered ribbon: wide and bright at the tail, thin and
  // gone a little way back.
  const TRAIL = 0.5; // how much of the flight it shows, in screens of scroll
  const N = 40;
  let trailShown = false;
  trail.style.visibility = 'hidden';
  const showTrail = (on: boolean) => {
    if (on !== trailShown) trail.style.visibility = on ? 'visible' : 'hidden';
    trailShown = on;
  };
  const drawTrail = (t: number, now: ReturnType<typeof sample>, u: number) => {
    if (trailShown) trailCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    showTrail(false);
    const fade = 1 - clamp01(u / 0.1);
    if (fade <= 0 || reduced) return;
    const vw = window.innerWidth / 100;
    const vh = window.innerHeight / 100;
    const pts: [number, number][] = [];
    for (let k = 0; k <= N; k++) {
      const g = k === 0 ? now : sample(t - (k / N) * TRAIL);
      const a = (g.r * Math.PI) / 180;
      const back = LENGTH * g.k * 0.42;
      pts.push([g.x * vw - Math.sin(a) * back, g.y * vh + Math.cos(a) * back]);
    }
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (total < 14) return;
    showTrail(true);
    const strength = fade * Math.min(1, total / 220);
    const head = (narrow ? 4 : 5.5) * Math.min(1, total / 160);
    const ribbon = (wide: number) => {
      const left: [number, number][] = [];
      const right: [number, number][] = [];
      pts.forEach(([x, y], i) => {
        const [ax, ay] = pts[Math.max(0, i - 1)];
        const [bx, by] = pts[Math.min(pts.length - 1, i + 1)];
        const len = Math.hypot(bx - ax, by - ay) || 1;
        const nx = -(by - ay) / len;
        const ny = (bx - ax) / len;
        const half = (head * wide * (1 - i / N) ** 1.3) / 2;
        left.push([x + nx * half, y + ny * half]);
        right.push([x - nx * half, y - ny * half]);
      });
      trailCtx.beginPath();
      left.forEach(([x, y], i) => (i ? trailCtx.lineTo(x, y) : trailCtx.moveTo(x, y)));
      right.reverse().forEach(([x, y]) => trailCtx.lineTo(x, y));
      trailCtx.closePath();
    };
    // Fade from the tail backwards, along the straight line from head to end
    const [hx, hy] = pts[0];
    const [ex, ey] = pts[N];
    const shade = (alpha: number, rgb: string) => {
      const grad = trailCtx.createLinearGradient(hx, hy, ex, ey);
      grad.addColorStop(0, `rgba(${rgb},${(alpha * strength).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(${rgb},${(alpha * strength * 0.35).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rgb},0)`);
      return grad;
    };
    ribbon(3.2);
    trailCtx.fillStyle = shade(0.16, '255,255,255');
    trailCtx.fill();
    ribbon(1);
    trailCtx.fillStyle = shade(0.85, '255,255,255');
    trailCtx.fill();
  };
  const D = 38; // wing angle in flight
  const SHADOW = 8; // the shadow is laid out this many times smaller (plane.css): blurring it full size took 400 MB
  let last = 0;
  const render = (t: number) => {
    last = t;
    const vw = window.innerWidth / 100;
    const vh = window.innerHeight / 100;
    const f = sample(t);
    let u = f.u;
    if (reduced) u = 1;
    const open = smooth(clamp01(u / 0.45)); // wings come down flat
    const m = smooth(clamp01((u - 0.3) / 0.7)); // triangle becomes the full sheet
    const d = D * (1 - open);
    const S = Math.min((narrow ? 0.92 : short ? 0.94 : 0.86) * window.innerWidth / SW, (narrow ? 0.78 : short ? 0.92 : 0.8) * window.innerHeight / SH);
    const L = LENGTH * f.k;
    const sy = lerp(L / SH, S, m);
    const sx = lerp(L / (2.3 * SW * Math.cos((D * Math.PI) / 180)), S, m);

    pp.style.transform = `translate3d(${f.x * vw}px, ${f.y * vh}px, 0)`;
    body.style.transform = `rotateZ(${f.r}deg) rotateX(${f.p}deg) rotateY(${f.b}deg) scale3d(${sx}, ${sy}, ${sx})`;
    wl.style.transform = `rotateY(${d}deg)`;
    wr.style.transform = `rotateY(${-d}deg)`;
    wl.style.clipPath = `polygon(${97 - 97 * m}% 0%, 100% 0%, 100% 100%, 0% 100%)`;
    wr.style.clipPath = `polygon(0% 0%, ${3 + 97 * m}% 0%, 100% 100%, 0% 100%)`;
    fin.style.transform = `rotateY(90deg) scaleX(${1 - open})`;
    // Light from the upper left: the wing that banks away from it darkens
    wl.style.setProperty('--shade', ((0.03 + Math.max(0, f.b) / 140 + (d / D) * 0.05) * (1 - m)).toFixed(3));
    wr.style.setProperty('--shade', ((0.1 + Math.max(0, -f.b) / 140 + (d / D) * 0.08) * (1 - m)).toFixed(3));
    body.style.setProperty('--stripes', Math.max(0, 1 - m * 2.5).toFixed(3));
    creases.style.opacity = String(m);
    sheet.style.opacity = String(m > 0.98 ? 1 : 0);
    content.progress(f.c);
    document.body.classList.toggle('has-letter', !reduced && m > 0.5);

    const is3d = model !== null && m < 0.98;
    layer.classList.toggle('is-3d', is3d);
    const still = u > 0.02 || f.h < 0.1;
    model?.set({
      x: f.x * vw,
      y: f.y * vh,
      r: f.r,
      p: f.p,
      b: f.b * (1.5 - open * 0.5), // bank harder in flight, so the blue underside flashes in turns
      length: L,
      fold: 1 - open,
      spread: m,
      sheetW: SW * S,
      sheetH: SH * S,
      bob: !still,
      visible: is3d && !(reduced && f.c < 0.01),
    });
    drawTrail(t, f, u);

    const lift = f.h;
    const shadowX = is3d ? lerp((L * 0.46) / SW, S, m) : sx * Math.cos((d * Math.PI) / 180) * 0.98;
    shadow.style.transform = `translate3d(${lift * 26}px, ${lift * 46}px, -6px) rotate(${f.r}deg) scale(${shadowX * SHADOW}, ${sy * 0.96 * SHADOW})`;
    // High in the air the shadow is faint and far; it firms up only as the plane comes down
    shadow.style.opacity = String(is3d ? 0.05 + (1 - lift) * 0.2 : 0.16 + (1 - lift) * 0.14);
    shadowShape.style.setProperty('--clip', `polygon(${48.5 - 48.5 * m}% 0%, ${51.5 + 48.5 * m}% 0%, 100% 100%, 0% 100%)`);
    shadowShape.style.filter = `blur(${(4 + lift * (is3d ? 18 : 10)) / Math.max(sy, 0.05) / SHADOW}px)`;
    bob.classList.toggle('is-still', u > 0.02 || f.h < 0.1);
    layer.classList.toggle('is-hidden', reduced && f.c < 0.01);
  };

  onStage(render);
  render(0);
  window.addEventListener('resize', () => {
    sizeTrail();
    render(last);
  });
}
