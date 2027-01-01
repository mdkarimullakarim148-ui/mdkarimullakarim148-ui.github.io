import gsap from 'gsap';
import { openDesignViewer } from '../components/DesignViewer';
import { createPhone } from '../components/Phone';
import type { SceneConfig } from '../lib/scroll';
import { createWordReveal } from '../lib/wordReveal';

/**
 * Ground Zero, a founders' community in Hyderabad. Its posters and reels go up on a community
 * noticeboard, one pinned after another, and the board slides past as the visitor scrolls.
 * Every poster opens its post on Instagram; every reel plays here first, with a link to its post.
 * A carousel drawn as one long picture hangs joined up, and opens here slide by slide.
 */
const PROFILE = 'https://www.instagram.com/groundzero.communitie/';
const post = (code: string, carousel = false) => `https://www.instagram.com/p/${code}/${carousel ? '?img_index=1' : ''}`;

type Item =
  | { kind: 'poster'; code: string; label: string; carousel?: boolean; tall?: boolean }
  | { kind: 'reel'; id: string; code?: string; label: string }
  | { kind: 'strip'; src: string; slides: string[]; label: string };

// Newest first. `tall` posters are 3:4, the rest 4:5.
const BOARD: Item[] = [
  { kind: 'reel', id: 'c-drive6', label: 'Ground Zero, cleanup drive 6' },
  {
    kind: 'strip',
    src: 'gz/drive7-strip.webp',
    slides: [1, 2, 3, 4, 5, 6].map((n) => `gz/drive7-${n}.webp`),
    label: 'Ground Zero, cleanup drive 7 carousel',
  },
  { kind: 'reel', id: 'c-books', code: 'DhI35yChTkq', label: 'Ground Zero, Founders Books & Brew' },
  { kind: 'poster', code: 'Dbx5zM7gV2q', label: 'Demo Nights', carousel: true },
  { kind: 'poster', code: 'Det1H_4n6Wq', label: 'Founders’ Cleanup Drive 4', tall: true },
  { kind: 'reel', id: 'groundzero', code: 'Df6L7yUPYCP', label: 'Ground Zero, cleanup drive 5' },
  { kind: 'poster', code: 'DXv58p3CZ51', label: 'Women Entrepreneurs Walk, edition 5', carousel: true, tall: true },
  { kind: 'poster', code: 'DXKOZjcgfQz', label: 'Studentpreneurs Vibe & Connect, edition 5', carousel: true, tall: true },
  { kind: 'reel', id: 'c-drive4', code: 'DevYH6wvg7W', label: 'Ground Zero, cleanup drive 4' },
  { kind: 'poster', code: 'DW7qV3pAQOB', label: 'Women Entrepreneurs Walk, edition 4', carousel: true, tall: true },
  { kind: 'poster', code: 'DWLSZyxgcJ9', label: 'Studentpreneurs Vibe & Connect, edition 4', tall: true },
  { kind: 'poster', code: 'DWoF7mbAfZY', label: 'Women Entrepreneurs Walk, edition 3', tall: true },
  { kind: 'poster', code: 'DUqKexMkjH-', label: 'Founders’ Watch Circle, edition 3', tall: true },
  { kind: 'poster', code: 'DVsVcptD0wP', label: 'Women Entrepreneurs Walk, edition 2', tall: true },
  { kind: 'poster', code: 'DTfS6bbkhhw', label: 'Founders’ Watch Circle, edition 2' },
  { kind: 'poster', code: 'DTUdm2ykkoO', label: 'Founders Mind, support circle' },
];

// A small, fixed tilt for each item, so the board looks pinned by hand but is the same on every visit
const TILT = [-1.8, 0, -2.5, 1.8, -1.2, 2.4, -2, 1.1, -1.6, 2.2, -0.8, 1.6, -2.3, 1.3, -1.4, 2];

export function renderSceneGround(container: HTMLElement): void {
  container.insertAdjacentHTML(
    'beforeend',
    `
    <section class="scene scene-gz" id="scene-gz" aria-label="Ground Zero, a founders' community">
      <div class="gz-board" aria-hidden="true"></div>
      <header class="gz-head">
        <h2 class="gz-title"><img class="gz-logo" src="/media/gz/logo.png" alt="Ground Zero" width="1598" height="236" /></h2>
        <p class="gz-line">Posters and reels for a founders’ community in Hyderabad.</p>
      </header>
      <div class="gz-track"></div>
      <div class="gz-foot">
        <p class="gz-role glass">My role: <strong>posters and reels</strong></p>
        <a class="gz-insta glass" href="${PROFILE}" target="_blank" rel="noopener">See all on Instagram</a>
      </div>
    </section>
    `
  );
  const track = container.querySelector<HTMLElement>('#scene-gz .gz-track')!;
  BOARD.forEach((item, i) => {
    const cell = document.createElement('div');
    cell.className = `gz-item gz-item--${item.kind}${item.kind === 'poster' && item.tall ? ' gz-item--tall' : ''}`;
    // The tilt sits on an inner box: GSAP animates the outer one and resets its CSS rotate
    const pin = document.createElement('div');
    pin.className = 'gz-tilt';
    pin.style.setProperty('--tilt', `${TILT[i % TILT.length]}deg`);
    cell.append(pin);
    if (item.kind === 'poster') {
      pin.innerHTML = `<a class="gz-poster" href="${post(item.code, item.carousel)}" target="_blank" rel="noopener" aria-label="${item.label}, on Instagram">
        <img src="/media/gz/${item.code}.webp" alt="" loading="lazy" /></a>`;
    } else if (item.kind === 'strip') {
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'gz-poster gz-strip';
      open.setAttribute('aria-label', `View ${item.label}, ${item.slides.length} slides`);
      open.innerHTML = `<img src="/media/${item.src}" alt="" loading="lazy" />`;
      // Opens on the slide that was pressed; from the keyboard there is no position, so on the first
      open.addEventListener('click', (e) => {
        const box = open.getBoundingClientRect();
        const at = e.detail ? Math.floor(((e.clientX - box.left) / box.width) * item.slides.length) : 0;
        openDesignViewer(item.slides, item.label, open, Math.min(item.slides.length - 1, Math.max(0, at)));
      });
      pin.append(open);
      pin.insertAdjacentHTML('beforeend', '<i class="gz-pin gz-pin--start" aria-hidden="true"></i><i class="gz-pin gz-pin--end" aria-hidden="true"></i>');
    } else {
      pin.append(createPhone({ id: item.id, label: item.label, shadowColor: 'rgba(30, 40, 20, 0.3)', instagram: item.code ? post(item.code) : undefined }));
    }
    pin.insertAdjacentHTML('beforeend', '<i class="gz-pin" aria-hidden="true"></i>');
    track.append(cell);
  });
}

export function initSceneGround(): SceneConfig[] {
  const scene = document.querySelector<HTMLElement>('#scene-gz')!;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.classList.add('is-static');
    return [];
  }
  const $ = (s: string) => scene.querySelector<HTMLElement>(s)!;
  const track = $('.gz-track');
  const items = Array.from(scene.querySelectorAll<HTMLElement>('.gz-item'));
  const tl = gsap.timeline();
  // The times below were set when the scene was 6 screens long. K keeps them the same length on
  // screen now that the board, and so the scene, is longer.
  const LENGTH = 7.6;
  const K = 6 / LENGTH;

  // The board slides in over the last scene, from the right edge
  const edge = { v: 100 };
  const paint = () => (scene.style.clipPath = edge.v <= 0 ? 'none' : `inset(0 0 0 ${edge.v.toFixed(2)}%)`);
  paint();
  tl.to(edge, { v: 0, duration: 0.1 * K, ease: 'power3.inOut', onUpdate: paint }, 0);
  // The hand-drawn wordmark is written out from left to right
  tl.fromTo('.gz-logo', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.08 * K, ease: 'power1.inOut' }, 0.07 * K);
  createWordReveal($('.gz-line'), { duration: 0.04 * K, stagger: 0.006 * K }).enter(tl, 0.12 * K);
  tl.fromTo('.gz-foot', { y: '24lvh' }, { y: 0, duration: 0.06 * K, ease: 'power3.out' }, 0.14 * K);

  // What is on screen at the start is pinned up one by one; the rest is already up, further along
  const firstScreen = items.filter((el) => el.offsetLeft < innerWidth);
  firstScreen.forEach((el, k) =>
    tl.fromTo(
      el,
      // The long strip is too wide to drop in from above: it is unrolled from the right
      el.classList.contains('gz-item--strip') ? { x: '100vw' } : { y: '-80lvh', rotation: k % 2 ? 14 : -14, opacity: 0 },
      { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.07 * K, ease: el.classList.contains('gz-item--strip') ? 'power3.out' : 'back.out(1.3)' },
      (0.1 + k * 0.025) * K
    )
  );

  // Then the board slides past, so every poster crosses the screen
  const travel = () => Math.max(0, track.scrollWidth - innerWidth + innerWidth * 0.06);
  tl.fromTo(track, { x: 0 }, { x: () => -travel(), duration: 1 - (0.26 + 0.14) * K, ease: 'none', immediateRender: false }, 0.26 * K);

  return [
    {
      id: 'scene-gz',
      el: scene,
      length: LENGTH,
      overlap: 0.3,
      timeline: tl,
      hold: [0.22 * K, 1 - 0.12 * K], // Ralla's water rises over the end
      navDark: () => true,
    },
  ];
}
