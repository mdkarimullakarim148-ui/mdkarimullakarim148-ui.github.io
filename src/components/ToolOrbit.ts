import gsap from 'gsap';
import { getLenis } from '../lib/scroll';
import { isTall } from '../lib/layout';

/**
 * The tools orbit Karimulla on two glowing rings, like the ten rings around Shang-Chi.
 *
 * The rings are tilted ellipses that cross each other and spin in opposite directions. Each icon
 * goes behind him on the far half of its ring and in front of him on the near half, grows and
 * turns as it comes round, so the whole thing reads as 3D. Scrolling spins the rings faster.
 *
 * Everything follows the photo: the rings rise in with him, swirl open as he arrives and fade
 * out with him when the scene moves on.
 */

interface Ring {
  tools: string[];
  tilt: number; // deg
  rx: number; // radius across, in photo widths
  ry: number; // radius in depth (how open the ellipse looks)
  cy: number; // centre height, as a share of the photo
  speed: number; // rad per second
}

const LABELS: Record<string, string> = {
  photoshop: 'Photoshop',
  premiere: 'Premiere Pro',
  aftereffects: 'After Effects',
  illustrator: 'Illustrator',
  figma: 'Figma',
  blender: 'Blender',
  coreldraw: 'CorelDRAW',
  motion: 'Motion design',
  aitools: 'AI tools',
};

const RINGS: Ring[] = [
  { tools: ['photoshop', 'aftereffects', 'premiere', 'illustrator', 'figma'], tilt: -9, rx: 0.84, ry: 0.27, cy: 0.58, speed: 0.34 },
  { tools: ['blender', 'aitools', 'coreldraw', 'motion'], tilt: 12, rx: 0.7, ry: 0.22, cy: 0.36, speed: -0.26 },
];

export function initToolOrbit(scene: HTMLElement, me: HTMLElement): void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = scene.querySelector<HTMLElement>('.scene-2__hero')!;
  const ringPath = (sweep: 0 | 1) =>
    RINGS.map(
      (_, i) => `<g data-ring="${i}"><path class="s2-ring__glow" d="" data-sweep="${sweep}"/><path class="s2-ring__line" d="" data-sweep="${sweep}"/></g>`
    ).join('');
  hero.insertAdjacentHTML(
    'beforeend',
    `<div class="s2-orbit" aria-label="Tools I use: ${Object.values(LABELS).join(', ')}" role="img">
      <svg class="s2-ring s2-ring--back" aria-hidden="true">${ringPath(1)}</svg>
      <svg class="s2-ring s2-ring--front" aria-hidden="true">${ringPath(0)}</svg>
      ${RINGS.flatMap((r) => r.tools)
        .map((t) => `<span class="s2-tool"><img src="/media/tools/${t}.webp" alt="" width="280" height="280" draggable="false" /></span>`)
        .join('')}
    </div>`
  );
  const orbit = hero.querySelector<HTMLElement>('.s2-orbit')!;
  const tools = Array.from(orbit.querySelectorAll<HTMLElement>('.s2-tool'));
  const groups = Array.from(orbit.querySelectorAll<SVGGElement>('g[data-ring]'));

  // --- Measurements, redone on resize ---
  let photoW = 0;
  let baseX = 0;
  let baseY = 0;
  let photoH = 0;
  const measure = () => {
    if (!me.offsetWidth) return; // the scene is out of the page just now
    photoW = me.offsetWidth;
    photoH = me.offsetHeight;
    baseX = me.offsetLeft + photoW / 2;
    baseY = me.offsetTop;
    const w = hero.offsetWidth;
    const h = hero.offsetHeight;
    orbit.querySelectorAll('svg').forEach((svg) => svg.setAttribute('viewBox', `0 0 ${w} ${h}`));
  };
  measure();
  window.addEventListener('resize', measure);
  const radius = (r: Ring) => {
    const narrow = isTall();
    return Math.min(photoW * r.rx, window.innerWidth * (narrow ? 0.43 : 0.36));
  };

  let phase = 0;
  let last = performance.now();
  let shown = true;
  const rad = Math.PI / 180;

  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const e = Number(gsap.getProperty(me, 'opacity'));
    const live = scene.style.visibility !== 'hidden' && e > 0.01;
    if (!live) {
      if (shown) {
        orbit.style.visibility = 'hidden';
        shown = false;
      }
      return;
    }
    if (!shown) {
      orbit.style.visibility = '';
      shown = true;
    }
    // Faster while the visitor scrolls, like the rings powering up
    const boost = 1 + Math.min(3, Math.abs(getLenis()?.velocity ?? 0) / 18);
    if (!reduced) phase += dt * boost;

    const y = Number(gsap.getProperty(me, 'y'));
    const s = Number(gsap.getProperty(me, 'scale'));
    const open = 0.5 + 0.5 * e; // the rings swirl open as he arrives
    const swirl = (1 - e) * 2.4;

    let k = 0;
    RINGS.forEach((ring, ri) => {
      const rx = radius(ring) * open * s;
      const ry = rx * (ring.ry / ring.rx);
      const cx = baseX;
      const cy = baseY + y + photoH * ring.cy * s + photoH * (1 - s) * 0.5;
      const turn = phase * ring.speed + swirl * Math.sign(ring.speed);
      // The ring itself: back half behind him, front half in front, with a bright sweep that travels round
      const g = [groups[ri], groups[ri + RINGS.length]];
      g.forEach((grp) => {
        grp.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${ring.tilt})`);
        grp.querySelectorAll('path').forEach((p) => {
          const sweep = p.dataset.sweep === '1' ? 1 : 0;
          p.setAttribute('d', `M ${-rx.toFixed(1)} 0 A ${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 ${sweep} ${rx.toFixed(1)} 0`);
          p.style.strokeDashoffset = String((-turn * rx * (sweep ? -1 : 1)).toFixed(1));
          p.style.opacity = String(e);
        });
      });
      const cos = Math.cos(ring.tilt * rad);
      const sin = Math.sin(ring.tilt * rad);
      ring.tools.forEach((_, i) => {
        const a = turn + (i / ring.tools.length) * Math.PI * 2;
        const lx = Math.cos(a) * rx;
        const ly = Math.sin(a) * ry;
        const x = cx + lx * cos - ly * sin;
        const yy = cy + lx * sin + ly * cos;
        const depth = Math.sin(a); // 1 nearest, -1 behind him
        const el = tools[k++];
        const size = 0.74 + 0.26 * (depth + 1) / 2;
        el.style.zIndex = depth > 0 ? '3' : '0';
        el.style.opacity = String(((0.62 + 0.38 * (depth + 1) / 2) * e).toFixed(3));
        el.style.transform =
          `translate3d(${x.toFixed(1)}px, ${yy.toFixed(1)}px, 0) translate(-50%, -50%) perspective(700px) ` +
          `rotateY(${(-Math.cos(a) * 34).toFixed(1)}deg) rotateX(${(depth * 10).toFixed(1)}deg) rotate(${(ring.tilt * 0.6).toFixed(1)}deg) scale(${(size * s).toFixed(3)})`;
      });
    });
  };
  requestAnimationFrame(frame);
}
