import gsap from 'gsap';
import { openFullscreenPlayer } from '../components/FullscreenPlayer';
import { group } from '../lib/films';
import type { SceneConfig } from '../lib/scroll';
import { createWordReveal } from '../lib/wordReveal';
import { isTall } from '../lib/layout';

/**
 * Scene 9: "What do you sell?" A chain of match cuts. One round window stays in the centre; inside
 * it one industry opens into the next, and its colour floods the screen.
 */
interface World {
  key: string;
  word: string;
  /** What this kind of edit has to achieve */
  line: string;
  bg: string;
  ink: string;
  font: 'anton' | 'serif' | 'mont';
  film: string;
  focus?: string;
  zoom?: number;
  side: string[];
}

const WORLDS: World[] = [
  { key: 'food', word: 'Cafes', line: 'Make them hungry before the logo arrives.', bg: '#a8391a', ink: '#ffe9d6', font: 'anton', film: 'hyse', focus: '50% 62%', side: [] },
  { key: 'craft', word: 'Handmade', line: 'Slow down, so the hands can speak.', bg: '#d9b99a', ink: '#3b2113', font: 'serif', film: 'm-pottery', focus: '50% 60%', side: ['mewmii'] },
  { key: 'shipping', word: 'Shipping', line: 'Turn a cardboard box into a story.', bg: '#1a2f8f', ink: '#ffffff', font: 'anton', film: 'dista', focus: '50% 40%', side: ['l-ep1'] },
  { key: 'events', word: 'Events', line: 'Make strangers want to come next Sunday.', bg: '#b9ee3f', ink: '#10240a', font: 'mont', film: 'groundzero', focus: '50% 50%', side: ['c-drive4', 'c-books', 'c-walk'] },
  { key: 'wedding', word: 'Weddings', line: 'Say the date so nobody forgets it.', bg: '#f3e7e1', ink: '#7a1f2b', font: 'serif', film: 'w-date', focus: '50% 60%', side: [] },
];

const labelOf = (id: string) => WORLDS.flatMap((w) => group(w.key).films).find(([f]) => f === id)![1];

export function renderScene9(container: HTMLElement): void {
  container.insertAdjacentHTML(
    'beforeend',
    `
    <section class="scene scene-9" id="scene-9" aria-label="Industries I have edited for">
      <div class="s9-world s9-ask"><h2>What do you sell?</h2></div>
      ${WORLDS.map((w) => {
        return `
        <div class="s9-world s9-world--${w.font}" data-key="${w.key}" style="background:${w.bg};color:${w.ink}">
          <h3 class="s9-word">${w.word}</h3>
          ${w.side
            .map(
              (id, i) => `<button type="button" class="s9-side s9-side--${i}" data-film="${id}" data-label="${labelOf(id)}" aria-label="Play ${labelOf(id)}">
                <img src="/media/${id}.jpg" alt="" loading="lazy" /></button>`
            )
            .join('')}
          <button type="button" class="s9-window" data-film="${w.film}" data-label="${labelOf(w.film)}" aria-label="Play ${labelOf(w.film)}">
            <video class="lazy-video" muted playsinline loop preload="none" poster="/media/${w.film}.jpg" style="object-position:${w.focus ?? '50% 50%'}">
              <source data-src="/media/${w.film}-loop.mp4" type="video/mp4" />
            </video>
          </button>
          <p class="s9-line">${w.line}</p>
        </div>`;
      }).join('')}
    </section>
    `
  );
  container.querySelectorAll<HTMLButtonElement>('.scene-9 [data-film]').forEach((b) =>
    b.addEventListener('click', () => openFullscreenPlayer(b.dataset.film!, b.dataset.label!, b))
  );
}

export function initScene9(): SceneConfig[] {
  const scene = document.querySelector<HTMLElement>('#scene-9')!;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.classList.add('is-static');
    return [];
  }
  const mobile = isTall();
  const all = Array.from(scene.querySelectorAll<HTMLElement>('.s9-world'));
  const tl = gsap.timeline();
  const first = 0.1;
  const step = (1 - first - 0.035) / WORLDS.length;
  const iris = step * 0.42;
  const starts = all.map((_, i) => (i === 0 ? 0 : first + (i - 1) * step));

  // The circle opens from the centre of the window, wherever that sits on this screen
  const win = all[1].querySelector<HTMLElement>('.s9-window')!;
  const cy = win.offsetTop + win.offsetHeight / 2;
  const small = win.offsetWidth / 2;
  const full = Math.hypot(scene.offsetWidth / 2, Math.max(cy, scene.offsetHeight - cy)) + 4;
  const clip = (r: number) => `circle(${r.toFixed(1)}px at 50% ${cy}px)`;

  all.forEach((world, i) => {
    const at = starts[i];
    const open = i === 0 ? 0.06 : iris;
    gsap.set(world, { visibility: 'hidden' });
    tl.set(world, { visibility: 'visible' }, at);
    // Hidden once the next one covers it, so its films stop playing
    if (i < all.length - 1) tl.set(world, { visibility: 'hidden' }, starts[i + 1] + iris + 0.002);

    const r = { v: 0 };
    const paint = () => (world.style.clipPath = r.v >= full - 1 ? 'none' : clip(r.v));
    world.style.clipPath = clip(0);
    tl.to(r, { v: small, duration: open * 0.5, ease: 'power2.out', onUpdate: paint }, at)
      .to(r, { v: full, duration: open * 0.5, ease: 'power2.in', onUpdate: paint }, at + open * 0.5);
    if (i === 0) return;

    const word = world.querySelector<HTMLElement>('.s9-word')!;
    const line = world.querySelector<HTMLElement>('.s9-line')!;
    createWordReveal(word, { byChars: true, duration: step * 0.3, stagger: step * 0.018 }).enter(tl, at + iris * 0.62);
    createWordReveal(line, { duration: step * 0.2, stagger: step * 0.014 }).enter(tl, at + iris * 0.95);
    // The film settles inside the window while everything else drifts
    tl.fromTo(world.querySelector('video'), { scale: 1.55 }, { scale: 1.02, duration: step, ease: 'power2.out' }, at);
    world.querySelectorAll<HTMLElement>('.s9-side').forEach((card, k) => {
      const dir = k % 2 ? 1 : -1;
      tl.fromTo(
        card,
        { x: dir * innerWidth * 0.34, y: `${14 + k * 6}lvh`, rotation: dir * 24 },
        { x: 0, y: 0, rotation: dir * (mobile ? 5 : 7), duration: step * 0.42, ease: 'power3.out' },
        at + iris * 0.55 + k * step * 0.03
      ).to(card, { y: `${-5 - k * 2}lvh`, rotation: dir * 3, duration: step * 0.5, ease: 'sine.in' }, at + iris * 0.55 + step * 0.46 + k * step * 0.03);
    });
  });
  createWordReveal(all[0].querySelector('h2')!, { byChars: true, duration: 0.03, stagger: 0.0018 }).enter(tl, 0.03);

  const darkInk = [true, ...WORLDS.map((w) => w.ink !== '#ffffff' && w.ink !== '#ffe9d6')];
  return [
    {
      id: 'scene-9',
      el: scene,
      length: 6.3,
      overlap: 0.45,
      timeline: tl,
      hold: [0.085, ...starts.slice(1).map((s) => s + step * 0.8)],
      navDark: (p) => {
        let k = -1;
        starts.forEach((s, i) => {
          if (p >= s + (i ? iris : 0.06) * 0.9) k = i;
        });
        return k >= 0 && darkInk[k];
      },
    },
  ];
}
