import gsap from 'gsap';
import { openFullscreenPlayer } from '../components/FullscreenPlayer';
import { GROUPS } from '../lib/films';
import type { SceneConfig } from '../lib/scroll';
import { createWordReveal } from '../lib/wordReveal';

/** Scene 10: every film on one wall. Hovering a film plays it and shows whose it is. */
export function renderScene10(container: HTMLElement): void {
  // Deal the groups out evenly so the wall looks mixed, not sorted
  const films = GROUPS.flatMap((g) => g.films.map(([id, label], i) => ({ id, label, key: g.key, at: (i + 0.5) / g.films.length })))
    .sort((a, b) => a.at - b.at);
  container.insertAdjacentHTML(
    'beforeend',
    `
    <section class="scene scene-10" id="scene-10" aria-label="All films">
      <div class="s10-view"><div class="s10-wall">
        ${films
          .map(
            (f) => `<button type="button" class="s10-film" data-group="${f.key}" data-film="${f.id}" data-label="${f.label}" aria-label="Play ${f.label}">
              <img src="/media/thumbs/${f.id}.webp" alt="" loading="lazy" /><span class="s10-name" aria-hidden="true">${f.label}</span></button>`
          )
          .join('')}
      </div></div>
      <div class="s10-shade" aria-hidden="true"></div>
      <h2 class="s10-title"><span>One editor.</span> <span>Many brands.</span> <span>Across India.</span></h2>
    </section>
    `
  );
  const scene = container.querySelector<HTMLElement>('#scene-10')!;
  const tiles = Array.from(scene.querySelectorAll<HTMLButtonElement>('.s10-film'));
  tiles.forEach((b) => b.addEventListener('click', () => openFullscreenPlayer(b.dataset.film!, b.dataset.label!, b)));
  // With a mouse, a film plays from its first frame while the pointer is on it, without sound.
  // The video exists only during the hover, so the wall never holds dozens of decoders.
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    tiles.forEach((tile) => {
      let wait = 0;
      let preview: HTMLVideoElement | null = null;
      const stop = () => {
        window.clearTimeout(wait);
        if (!preview) return;
        preview.pause();
        preview.removeAttribute('src');
        preview.load();
        preview.remove();
        preview = null;
      };
      tile.addEventListener('pointerenter', () => {
        // A short wait, so sweeping the mouse across the wall does not start every film it crosses
        wait = window.setTimeout(() => {
          const v = document.createElement('video');
          v.className = 's10-preview';
          v.muted = true;
          v.playsInline = true;
          v.loop = true;
          v.preload = 'auto';
          v.setAttribute('aria-hidden', 'true');
          v.src = `/media/${tile.dataset.film}-full.mp4`;
          v.addEventListener('playing', () => v.classList.add('is-playing'), { once: true });
          tile.append(v);
          preview = v;
          v.play().catch(() => {});
        }, 90);
      });
      tile.addEventListener('pointerleave', stop);
      tile.addEventListener('click', stop);
    });
  }
}

export function initScene10(): SceneConfig[] {
  const scene = document.querySelector<HTMLElement>('#scene-10')!;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.classList.add('is-static');
    return [];
  }
  const tl = gsap.timeline();
  const tiles = Array.from(scene.querySelectorAll<HTMLElement>('.s10-film'));
  const wall = scene.querySelector<HTMLElement>('.s10-wall')!;

  // Films fly in from the camera and land in their places, from the centre outwards
  const cx = wall.offsetWidth / 2;
  const cy = wall.offsetHeight / 2;
  tl.fromTo(scene, { backgroundColor: 'rgba(4,4,6,0)' }, { backgroundColor: 'rgba(4,4,6,1)', duration: 0.1, ease: 'none' }, 0);
  tiles.forEach((tile) => {
    const dx = tile.offsetLeft + tile.offsetWidth / 2 - cx;
    const dy = tile.offsetTop + tile.offsetHeight / 2 - cy;
    const far = Math.hypot(dx / cx, dy / cy) / Math.SQRT2;
    tl.fromTo(
      tile,
      { x: dx * 2.6, y: dy * 2.6, z: 900, opacity: 0, rotationY: dx / 18 },
      { x: 0, y: 0, z: 0, opacity: 1, rotationY: 0, duration: 0.24, ease: 'power3.out' },
      0.02 + far * 0.16
    );
  });
  tl.fromTo(wall, { rotationX: 34, rotationZ: -7, scale: 1.25 }, { rotationX: 0, rotationZ: 0, scale: 1, duration: 0.62, ease: 'power2.inOut' }, 0.04)
    .fromTo('.s10-shade', { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.27)
    .to('.s10-shade', { opacity: 0, duration: 0.09 }, 0.6);
  scene.querySelectorAll<HTMLElement>('.s10-title > span').forEach((s, i) => {
    const reveal = createWordReveal(s, { byChars: true, duration: 0.06, stagger: 0.005 });
    reveal.enter(tl, 0.28 + i * 0.065);
    reveal.exit(tl, 0.59 + i * 0.015);
  });

  return [{ id: 'scene-10', el: scene, length: 3.6, overlap: 0.3, timeline: tl, hold: [0.52, 0.92], navDark: () => false }];
}
