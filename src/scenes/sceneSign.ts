import gsap from 'gsap';
import { openFullscreenPlayer } from '../components/FullscreenPlayer';
import { createFramePlayer } from '../lib/frames';
import type { SceneConfig } from '../lib/scroll';
import { SIGN_TRACK } from '../lib/signTrack';
import { createWordReveal } from '../lib/wordReveal';

/**
 * The factory sign. Scrolling flies the drone; the camera locks onto the empty wall, the wall is
 * tracked, and the logo lands on it. Every picture is the real drone file or the real finished shot:
 * f = whole raw shot, s = raw wall in full 4K detail, d = the same wall with the logo.
 */
const SRC = [3840, 2160];
const CROP = [1200, 676];
const LAST = SIGN_TRACK.length - 1;
const FILM = { id: 'krissm', label: 'Krissm, logo tracking on a drone shot' };
const LINES = ['This wall was empty.', 'I tracked it.', 'Then I added the logo.', 'The drone moves. The logo stays.'];

/** Centre of the wall on a frame, as a part of the picture */
const centre = (f: number): [number, number] => {
  const at = (k: number) => {
    const t = SIGN_TRACK[k];
    return [(t[2] + t[4] + t[6] + t[8]) / 4 / SRC[0], (t[3] + t[5] + t[7] + t[9]) / 4 / SRC[1]];
  };
  const a = Math.floor(f);
  const [p, q] = [at(a), at(Math.min(LAST, a + 1))];
  return [p[0] + (q[0] - p[0]) * (f - a), p[1] + (q[1] - p[1]) * (f - a)];
};

export function renderSceneSign(container: HTMLElement): void {
  container.insertAdjacentHTML(
    'beforeend',
    `
    <section class="scene scene-sign" id="scene-sign" aria-label="Logo tracking on a factory">
      <div class="sg-shot" role="img" aria-label="Night drone shot of a factory">
        <canvas class="sg-full"></canvas>
        <canvas class="sg-crop"></canvas>
        <canvas class="sg-crop sg-crop--logo"></canvas>
      </div>
      <div class="sg-shade" aria-hidden="true"></div>
      <svg class="sg-track" aria-hidden="true"><polygon pathLength="1" /></svg>
      ${'<i class="sg-point glass" aria-hidden="true"></i>'.repeat(4)}
      <h2 class="sg-lines">${LINES.map((l) => `<span>${l}</span>`).join(' ')}</h2>
      <button type="button" class="sg-watch glass">Watch the full shot</button>
    </section>
    `
  );
  const button = container.querySelector<HTMLButtonElement>('.sg-watch')!;
  button.addEventListener('click', () => openFullscreenPlayer(FILM.id, FILM.label, button));
}

export function initSceneSign(): SceneConfig[] {
  const scene = document.querySelector<HTMLElement>('#scene-sign')!;
  const $ = <T extends Element = HTMLElement>(s: string) => scene.querySelector<T>(s)!;
  const mobile = window.matchMedia('(max-width: 768px)').matches;
  const shot = $('.sg-shot');
  const [full, wall, logo] = Array.from(scene.querySelectorAll('canvas'));
  const points = Array.from(scene.querySelectorAll<HTMLElement>('.sg-point'));
  const outline = $<SVGPolygonElement>('polygon');

  // --- The picture covers the screen; everything below is in screen pixels ---
  const [sw, sh] = [scene.offsetWidth, scene.offsetHeight];
  const W = Math.max(sw, (sh * 16) / 9) * 1.03;
  const H = (W * 9) / 16;
  shot.style.width = `${W}px`;
  shot.style.height = `${H}px`;
  const px = W / SRC[0];
  const place = (canvas: HTMLCanvasElement) => (f: number) => {
    canvas.style.transform = `translate(${SIGN_TRACK[f][0] * px}px, ${SIGN_TRACK[f][1] * px}px)`;
  };
  [wall, logo].forEach((c) => {
    c.style.width = `${CROP[0] * px}px`;
    c.style.height = `${CROP[1] * px}px`;
  });

  const cam = { frame: 0, zoom: 1, lock: 0, wipe: 0 };
  // On a short, narrow window the wall must also leave room for the headline above it
  const wide = (sw * (mobile ? 1.02 : 0.5)) / (480 * px);
  const tall = mobile ? (sh * 0.54) / (400 * px) : 4.6;
  const close = Math.min(4.6, wide, tall);
  const target = [sw / 2, sh * (!mobile ? 0.58 : tall < wide ? 0.62 : 0.5)];
  let painted = 0;

  const draw = () => {
    // Where the wall should be: drifting with the drone in the wide shot, held still up close
    const now = centre(cam.frame);
    const free = mobile ? target[0] : (sw - W) / 2 + now[0] * W;
    const x = free + (target[0] - free) * cam.lock;
    const y0 = (sh - H) / 2 + now[1] * H;
    const y = y0 + (target[1] - y0) * cam.lock;
    const at = centre(painted);
    const z = cam.zoom;
    // Never show an edge of the picture
    const left = Math.min(0, Math.max(sw - W * z, x - at[0] * W * z));
    const top = Math.min(0, Math.max(sh - H * z, y - at[1] * H * z));
    shot.style.transform = `translate(${left}px, ${top}px) scale(${z})`;
    const t = SIGN_TRACK[painted];
    const corners = [0, 1, 2, 3].map((i) => [left + t[2 + i * 2] * px * z, top + t[3 + i * 2] * px * z]);
    outline.setAttribute('points', corners.map((c) => c.join()).join(' '));
    points.forEach((p, i) => {
      p.style.left = `${corners[i][0]}px`;
      p.style.top = `${corners[i][1]}px`;
    });
    // The logo is wiped on between the left and the right side of the wall
    const from = (Math.min(t[2], t[8]) - t[0]) / CROP[0];
    const to = (Math.max(t[4], t[6]) - t[0]) / CROP[0];
    logo.style.clipPath = `inset(0 ${((1 - from - (to - from) * cam.wipe) * 100).toFixed(2)}% 0 0)`;
  };

  const name = (key: string) => (f: number) => `/media/sign/${key}${String(f).padStart(2, '0')}.webp`;
  const player = createFramePlayer(
    [
      { canvas: full, url: name('f') },
      { canvas: wall, url: name('s'), size: mobile ? [800, 450] : [1200, 676], painted: place(wall) },
      { canvas: logo, url: name('d'), size: mobile ? [800, 450] : [1200, 676], painted: (f) => {
        place(logo)(f);
        painted = f;
        draw();
      } },
    ],
    SIGN_TRACK.length,
    mobile ? [1280, 720] : [1920, 1080],
    1,
    true,
    mobile ? 2 : 6
  );

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.classList.add('is-static');
    cam.wipe = 1;
    player.show(0);
    draw();
    return [];
  }

  // Fetch while the visitor is still on the slide before
  let fetched = false;
  const warm = () => {
    if (fetched || document.querySelector<HTMLElement>('#scene-9')!.style.visibility === 'hidden') return;
    fetched = true;
    player.preload();
    player.show(0);
    gsap.ticker.remove(warm);
  };
  gsap.ticker.add(warm);
  let parked = true;
  gsap.ticker.add(() => {
    const now = scene.classList.contains('is-parked');
    if (now && !parked) player.release();
    parked = now;
  });

  const tl = gsap.timeline();

  // 1. The night opens out of the round window of the slide before
  const iris = { r: 0 };
  const cy = sh * (mobile ? 0.44 : 0.35);
  const reach = Math.hypot(sw / 2, sh - cy) + 4;
  const open = () => (scene.style.clipPath = iris.r >= reach - 1 ? 'none' : `circle(${iris.r.toFixed(1)}px at 50% ${cy}px)`);
  open();
  const small = (mobile ? Math.min(sw * 0.74, sh * 0.4) : sh * 0.53) / 2;
  tl.to(iris, { r: small, duration: 0.05, ease: 'power2.out', onUpdate: open }, 0).to(iris, { r: reach, duration: 0.06, ease: 'power2.in', onUpdate: open }, 0.05);

  // 2. The drone flies the whole time. The camera goes in to the wall and comes back out.
  tl.fromTo(cam, { frame: 0 }, { frame: LAST, duration: 1, ease: 'none' }, 0)
    .to(cam, { zoom: close, lock: 1, duration: 0.2, ease: 'power2.inOut' }, 0.16)
    .to(cam, { zoom: 1, lock: 0, duration: 0.18, ease: 'power2.inOut' }, 0.7);

  // Runs after every tween above has moved, so zoom and frame always belong to the same moment
  tl.eventCallback('onUpdate', () => {
    player.show(cam.frame);
    draw();
  });

  // 3. Track points catch the corners, then the logo lands
  points.forEach((p, i) => {
    tl.fromTo(p, { opacity: 0, scale: 3.2 }, { opacity: 1, scale: 1, duration: 0.04, ease: 'power3.out' }, 0.37 + i * 0.014)
      .to(p, { opacity: 0, scale: 0.4, duration: 0.025 }, 0.675 + i * 0.004);
  });
  tl.fromTo(outline, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.07, ease: 'power1.inOut' }, 0.39)
    .to(outline, { opacity: 0, duration: 0.03 }, 0.675)
    .to(cam, { wipe: 1, duration: 0.1, ease: 'power1.inOut' }, 0.53);

  const times: [number, number?][] = [[0.11, 0.33], [0.37, 0.5], [0.53, 0.69], [0.82]];
  scene.querySelectorAll<HTMLElement>('.sg-lines > span').forEach((line, i) => {
    const reveal = createWordReveal(line, { byChars: true, duration: 0.03, stagger: 0.0016 });
    reveal.enter(tl, times[i][0]);
    if (times[i][1]) reveal.exit(tl, times[i][1]!);
  });
  tl.fromTo('.sg-watch', { y: '24lvh' }, { y: 0, duration: 0.05, ease: 'power3.out' }, 0.86);

  return [{ id: 'scene-sign', el: scene, length: 6, overlap: 0.45, timeline: tl, hold: [0.22, 0.47, 0.65, 0.93], navDark: () => false }];
}
