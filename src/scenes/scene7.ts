import gsap from 'gsap';
import { openFullscreenPlayer } from '../components/FullscreenPlayer';
import type { SceneConfig } from '../lib/scroll';
import { createWordReveal } from '../lib/wordReveal';
import { planTile } from './scene6';
import { isTall } from '../lib/layout';

/**
 * Scene 7: one edit, opened up. The same six seconds of the CHRO Properties film, layer by layer,
 * all cut from the real project files: the raw camera clip (flat colour, shot sideways),
 * the presenter cut out of the background, one of the map b-rolls, and the finished film.
 */
const FILM = { id: 'chro', label: 'CHRO Properties' };
const LAYERS = [
  { key: 'r', src: 'raw', label: 'Raw footage' },
  { key: 'c', src: 'cut', label: 'Background removed' },
  { key: 'b', src: 'broll', label: 'B-roll' },
  { key: 't', src: 'final', label: 'Colour, titles and sound' },
];

export function renderScene7(container: HTMLElement): void {
  container.insertAdjacentHTML(
    'beforeend',
    `
    <section class="scene scene-7" id="scene-7" aria-label="How I edit a film">
      <div class="s7-bg" aria-hidden="true"><div class="s7-map"></div></div>
      <h2 class="s7-line s7-line--given"><span>This is what</span> <span>I was given.</span></h2>
      <p class="s7-line s7-line--open"><span>Then I</span> <span>built it.</span></p>
      <div class="s7-view">
        <div class="s7-stack">
          ${LAYERS.map(
            (l, i) => `
            <div class="s7-layer s7-layer--${l.key}" style="--i:${i}">
              <video class="s7-video lazy-video" muted playsinline loop preload="none" aria-label="${l.label}"
                poster="/media/chro-l-${l.src}.jpg" ${l.src === 'cut' ? 'data-lock="chro-l-final"' : ''}>
                <source data-src="/media/chro-l-${l.src}-loop.mp4" type="video/mp4" />
              </video>
              <span class="s7-label">${l.label}</span>
            </div>`
          ).join('')}
        </div>
      </div>
      <p class="s7-line s7-line--posted"><span>This is what</span> <span>they posted.</span></p>
      <button class="s7-watch glass" type="button">Watch the full film</button>
    </section>
    `
  );
  container.querySelector<HTMLElement>('.s7-map')!.style.backgroundImage =
    `url("data:image/svg+xml,${encodeURIComponent(planTile())}")`;
  const button = container.querySelector<HTMLButtonElement>('.s7-watch')!;
  button.addEventListener('click', () => openFullscreenPlayer(FILM.id, FILM.label, button));
}

export function initScene7(): SceneConfig[] {
  const scene = document.querySelector<HTMLElement>('#scene-7')!;
  const $ = (s: string) => scene.querySelector<HTMLElement>(s)!;
  const mobile = isTall();
  const layers = Array.from(scene.querySelectorAll<HTMLElement>('.s7-layer'));
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.classList.add('is-static');
    return [];
  }

  const [raw, cut, broll, final] = layers;
  const stack = $('.s7-stack');
  const tl = gsap.timeline();

  const line = (cls: string, at: number, out?: number) => {
    const parts = Array.from(scene.querySelectorAll<HTMLElement>(`.${cls} > span`));
    parts.forEach((p, i) => {
      const reveal = createWordReveal(p, { byChars: true, duration: 0.05, stagger: 0.003 });
      reveal.enter(tl, at + i * 0.025);
    });
    if (out) tl.to(parts, { opacity: 0, filter: 'blur(10px)', duration: 0.035, ease: 'power1.in' }, out);
  };

  // 1. The raw camera clip
  gsap.set([cut, broll, final], { opacity: 0 });
  gsap.set('.s7-label', { opacity: 0 });
  tl.fromTo('.s7-bg', { opacity: 0 }, { opacity: 1, duration: 0.07, ease: 'power1.inOut' }, 0)
    .fromTo(raw, { opacity: 0 }, { opacity: 1, duration: 0.045 }, 0)
    .fromTo(stack, { scale: 0.86 }, { scale: 1, duration: 0.1, ease: 'power2.out' }, 0)
    .fromTo('.s7-map', { y: '-6lvh', scale: 1.15 }, { y: '6lvh', scale: 1, duration: 1, ease: 'none' }, 0);
  line('s7-line--given', 0.07, 0.25);

  // 2. The edit comes apart
  // The spread follows the screen, so the layers never slide over the headline on a small one
  const vh = scene.offsetHeight;
  const gap = mobile ? 100 * Math.min(1.15, vh / 840) : 190 * Math.min(1, vh / 800, scene.offsetWidth / 1400);
  const turn = mobile
    ? { rotateX: 52, rotateZ: -34, rotateY: 0, scale: 0.53, x: '3vw', y: '4lvh' }
    : { rotateY: -44, rotateX: 12, rotateZ: 0, scale: 0.62, x: '11vw', y: '3lvh' };
  tl.to(stack, { ...turn, duration: 0.17, ease: 'power3.inOut' }, 0.26);
  layers.forEach((layer, i) => {
    tl.to(layer, { z: (i - 1.5) * gap * 2, duration: 0.17, ease: 'power3.inOut' }, 0.26);
    if (i) tl.to(layer, { opacity: 1, duration: 0.05 }, 0.28 + i * 0.035);
    tl.to(layer.querySelector('.s7-label'), { opacity: 1, duration: 0.03 }, 0.36 + i * 0.03);
  });
  tl.to(stack, { ...(mobile ? { rotateZ: -24 } : { rotateY: -30 }), duration: 0.2, ease: 'sine.inOut' }, 0.43);
  line('s7-line--open', 0.36, 0.6);

  // 3. And closes into the finished film
  tl.to('.s7-label', { opacity: 0, duration: 0.03 }, 0.62)
    .to(stack, { rotateX: 0, rotateY: 0, rotateZ: 0, x: 0, y: 0, scale: 1, duration: 0.15, ease: 'power3.inOut' }, 0.64)
    .to(layers, { z: 0, duration: 0.15, ease: 'power3.inOut' }, 0.64);
  line('s7-line--posted', 0.745);
  tl.fromTo('.s7-watch', { y: '24lvh' }, { y: 0, duration: 0.07, ease: 'power3.out' }, 0.78);

  return [{ id: 'scene-7', el: scene, length: 5.9, overlap: 0.35, timeline: tl, hold: [0.16, 0.5, 0.868], navDark: () => true }];
}
