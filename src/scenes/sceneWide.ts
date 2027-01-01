import gsap from 'gsap';
import { openFullscreenPlayer } from '../components/FullscreenPlayer';
import type { SceneConfig } from '../lib/scroll';
import { createWordReveal } from '../lib/wordReveal';
import { lastPhone } from './scene6';
import { isLight, isTall } from '../lib/layout';

/**
 * The wide film. The last phone of the real-estate road turns on its side, the drone film starts
 * from its first frame, and the phone grows until the film fills the screen.
 * On a tall screen it grows to the full width, with the headline above it.
 */
const FILM = { id: 'bluebay', label: 'Vizag Property Finder, Blue Bay Beach Corridor' };
const RATIO = 16 / 9;
/** The film waits on its first frame until the phone has turned */
const PLAY_FROM = 0.17;

export function renderSceneWide(container: HTMLElement): void {
  const phone = isLight();
  container.insertAdjacentHTML(
    'beforeend',
    `
    <section class="scene scene-wide" id="scene-wide" aria-label="Blue Bay Beach Corridor, drone film">
      <div class="wd-sea" aria-hidden="true"></div>
      <h2 class="wd-head"><span class="wd-head__big">See the homes</span> <span class="wd-head__small">before they’re built</span></h2>
      <button type="button" class="wd-film" aria-label="Play ${FILM.label} with sound">
        <video class="lazy-video" muted playsinline loop preload="none" data-restart data-play="0" poster="/media/bluebay-wide.jpg">
          <source data-src="/media/bluebay-${phone ? 'wide' : 'full'}.mp4" type="video/mp4" />
        </video>
      </button>
      <div class="wd-shade" aria-hidden="true"></div>
      <div class="wd-foot">
        <p class="wd-role glass">My role: <strong>video editing</strong></p>
        <button type="button" class="wd-watch glass">Watch with sound</button>
      </div>
    </section>
    `
  );
  container.querySelectorAll<HTMLElement>('.wd-film, .wd-watch').forEach((b) =>
    b.addEventListener('click', () => openFullscreenPlayer(FILM.id, FILM.label, b))
  );
}

export function initSceneWide(): SceneConfig[] {
  const scene = document.querySelector<HTMLElement>('#scene-wide')!;
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => scene.querySelector<T>(s)!;
  const film = $('.wd-film');
  const video = $<HTMLVideoElement>('video');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.classList.add('is-static');
    video.dataset.play = '1';
    return [];
  }

  // Laid out at its largest and scaled down before that, so it is sharp when it fills the screen
  const sw = scene.offsetWidth;
  const sh = scene.offsetHeight;
  const covers = !isTall();
  const W = covers ? Math.max(sw, sh * RATIO) : sw;
  const H = W / RATIO;
  const edge = W * 0.02;
  gsap.set(film, { width: W, height: H, left: (sw - W) / 2, top: (sh - H) / 2, boxShadow: `0 0 0 ${edge}px #0b0b0d` });

  const upright = lastPhone.height / (W + edge * 2); // as tall as the phone it takes over from
  const small = covers ? Math.min((sw * 0.56) / W, (sh * 0.58) / H) : 0.88;
  const smallY = covers ? sh * 0.15 : 0;

  const tl = gsap.timeline({
    onUpdate: () => {
      video.dataset.play = tl.progress() >= PLAY_FROM ? '1' : '0';
    },
  });
  tl.fromTo('.wd-sea', { opacity: 0 }, { opacity: 1, duration: 0.09, ease: 'power1.inOut' }, 0)
    .fromTo(film, { opacity: 0 }, { opacity: 1, duration: 0.04 }, 0)
    .fromTo(
      film,
      { rotation: -90, scale: upright, y: lastPhone.middle - sh / 2, borderRadius: W * 0.045 },
      { rotation: 0, scale: small, y: smallY, duration: 0.14, ease: 'power3.inOut' },
      0.04
    )
    .to(film, { scale: 1, y: 0, borderRadius: 0, duration: 0.16, ease: 'power2.inOut' }, 0.38);

  const big = createWordReveal($('.wd-head__big'), { byChars: true, duration: 0.05, stagger: 0.004 });
  const little = createWordReveal($('.wd-head__small'), { byChars: true, duration: 0.05, stagger: 0.003 });
  big.enter(tl, 0.12);
  little.enter(tl, 0.18);
  if (covers) {
    big.exit(tl, 0.36);
    little.exit(tl, 0.36);
  }
  // Only over the full-screen film: on the headline it would look like dirt
  tl.fromTo('.wd-shade', { opacity: 0 }, { opacity: covers ? 1 : 0, duration: 0.06 }, 0.46);
  tl.fromTo('.wd-foot', { y: '30lvh' }, { y: 0, duration: 0.07, ease: 'power3.out' }, covers ? 0.52 : 0.22);

  return [
    {
      id: 'scene-wide',
      el: scene,
      length: 4.6,
      overlap: 0.35,
      timeline: tl,
      hold: covers ? [0.72, 0.3] : [0.72],
      navDark: (p) => p < 0.07,
    },
  ];
}
