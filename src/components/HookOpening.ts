import gsap from 'gsap';
import { createWordReveal } from '../lib/wordReveal';
import { isLight, isTall } from '../lib/layout';

/**
 * The opening: my own reels race past like a phone feed, one of them stops dead, fills the screen
 * and starts to play. The visitor's first scroll then swipes that reel away (see tl0 in scene0to2),
 * straight into "Good products get scrolled past".
 * My name is not here on purpose: it lands big for the first time in "I AM KARIMULLA".
 */
const FEED = ['r-christmas', 'chro', 'fomo2', 'dussehra', 'groundzero', 'flats', 'royalcity', 'm-pottery', 'c-books', 'r-taste', 'fomo1', 'r-pooja', 'highway'];
const GAP = 0.035; // between reels, as a share of their height

const card = (id: string) => `<img src="/media/feed-${id}.webp" alt="" />`;
const shifted = (by: number) => FEED.map((_, i) => FEED[(i * 5 + by) % FEED.length]);

export function hookHTML(): string {
  const sides = isTall() ? [-1, 1] : [-2, -1, 1, 2];
  return `
    <h1 class="sr-only">Mohammed Karimulla, video editor, designer and digital marketer</h1>
    <div class="s0-black"></div>
    <div class="s0-frame">
      <div class="s0-feed" aria-hidden="true">
        ${sides.map((s) => `<div class="s0-strip s0-strip--side" data-col="${s}">${shifted(s + 4).slice(0, 9).map(card).join('')}</div>`).join('')}
        <div class="s0-strip s0-strip--main" data-col="0">${FEED.map(card).join('')}<img src="/media/hook.jpg" alt="" /></div>
      </div>
      <div class="s0-hero">
        <div class="s0-zoom"><video class="s0-film lazy-video" muted playsinline loop preload="auto" poster="/media/hook.jpg">
          <source src="/media/hook${isLight() ? '-s' : ''}-loop.mp4" type="video/mp4" />
        </video></div>
        <div class="s0-shade"></div>
      </div>
      <div class="s0-id">
        <p class="s0-stop">Stop.</p>
        <p class="s0-line">This is the one they’ll watch.</p>
        <div class="s0-foot">
          <p class="s0-role">Video editor, designer &amp; digital marketer</p>
          <button type="button" class="s0-cta" data-open-work>See work</button>
        </div>
      </div>
    </div>`;
}

export interface Hook {
  /** The stopped reel's shape in the middle of the screen, as a clip-path */
  cardClip: string;
  /** Takes the film back to the size of that reel */
  back: { scale: number; y: number };
}

export function initHook(scene: HTMLElement, reduced: boolean): Hook {
  const $ = <T extends HTMLElement>(s: string) => scene.querySelector<T>(s)!;
  const vw = scene.offsetWidth;
  const vh = scene.offsetHeight;
  const tall = isTall();
  const w = Math.min(vw * 0.74, (vh * (tall ? 0.7 : 0.8) * 9) / 16);
  const h = (w * 16) / 9;
  const cardClip = `inset(${(vh - h) / 2}px ${(vw - w) / 2}px ${(vh - h) / 2}px ${(vw - w) / 2}px round ${w * 0.07}px)`;

  // The film covers the screen, moved so the dish sits in the upper half, above the words
  const film = $<HTMLVideoElement>('.s0-film');
  const fw = Math.max(vw, (vh * 9) / 16) * (tall ? 1.2 : 1);
  const fh = (fw * 16) / 9;
  const room = (fh - vh) / 2;
  const rest = Math.max(-room, Math.min(room, (0.5 - (tall ? 0.62 : 0.47)) * fh));
  gsap.set(film, { width: fw, height: fh, left: (vw - fw) / 2, top: (vh - fh) / 2, y: rest });
  const back = { scale: w / fw, y: (-rest * w) / fw };
  if (reduced) return { cardClip, back };

  const feed = $('.s0-feed');
  const hero = $('.s0-hero');
  const main = $('.s0-strip--main');
  const step = h * (1 + GAP);
  scene.style.setProperty('--card', `${w}px`);
  scene.querySelectorAll<HTMLElement>('.s0-strip').forEach((s) =>
    gsap.set(s, { x: (vw - w) / 2 + Number(s.dataset.col) * w * 1.07, y: (vh - h) / 2 })
  );
  gsap.set(hero, { clipPath: cardClip, visibility: 'hidden' });
  gsap.set(film, { y: 0, scale: w / fw });
  const words = createWordReveal($('.s0-line'), { duration: 0.5, stagger: 0.07 });
  gsap.set('.s0-stop', { opacity: 0, scale: 1.7 });
  gsap.set('.s0-role, .s0-cta', { opacity: 0, y: 18 });
  gsap.set('.s0-shade', { opacity: 0 });

  const top = (vh - h) / 2;
  const stop = 1.5;
  const tl = gsap.timeline({ paused: true });
  // Ever faster, then dead: the last reel catches with a small recoil
  tl.to(main, { y: top - step * (FEED.length - 1), duration: 1.2, ease: 'power1.in' }, 0)
    .to(main, { y: top - step * FEED.length, duration: 0.3, ease: 'back.out(1.5)' }, 1.2);
  scene.querySelectorAll<HTMLElement>('.s0-strip--side').forEach((s) => {
    const k = Math.abs(Number(s.dataset.col));
    const run = step * (k === 1 ? 7 : 5.6);
    // The neighbours run the other way, so the one in the middle stands out
    tl.fromTo(s, { y: top - run }, { y: top + step * 0.3, duration: stop, ease: 'power1.inOut' }, 0);
    tl.to(s, { opacity: 0, x: `+=${Number(s.dataset.col) * w * 0.7}`, duration: 0.5, ease: 'power2.in' }, stop + 0.12);
  });
  tl.set(hero, { visibility: 'visible' }, stop)
    .call(() => void film.play().catch(() => undefined), undefined, stop)
    .set(main, { opacity: 0 }, stop + 0.1)
    .to(hero, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 0.75, ease: 'expo.inOut' }, stop + 0.12)
    .to(film, { scale: 1, y: rest, duration: 0.75, ease: 'expo.inOut' }, stop + 0.12)
    .to('.s0-shade', { opacity: 1, duration: 0.5 }, stop + 0.4)
    .to('.s0-stop', { opacity: 1, duration: 0.1 }, stop + 0.5)
    .to('.s0-stop', { scale: 1, duration: 0.32, ease: 'power4.out' }, stop + 0.5)
    .set(feed, { display: 'none' }, stop + 0.9);
  words.enter(tl, stop + 0.85);
  tl.to('.s0-role, .s0-cta', { opacity: 1, y: 0, duration: 0.6, stagger: 0.1, ease: 'power3.out' }, stop + 1.3);

  // Nobody has to wait for it: any input hurries it along, and further down the page it is over
  const hurry = () => tl.timeScale(3);
  ['wheel', 'touchmove', 'keydown'].forEach((t) => window.addEventListener(t, hurry, { once: true, passive: true }));
  const pictures = Array.from(feed.querySelectorAll('img')).map((i) => i.decode().catch(() => undefined));
  const patience = new Promise((r) => window.setTimeout(r, 1800));
  void Promise.race([Promise.all(pictures), patience]).then(() =>
    // After the stage is built, so the race does not stutter
    window.setTimeout(() => (window.scrollY > vh * 0.3 ? tl.progress(1) : tl.play()), 120)
  );
  window.addEventListener('scroll', () => window.scrollY > vh * 0.6 && tl.progress() < 1 && tl.progress(1), { passive: true });
  return { cardClip, back };
}
