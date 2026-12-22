import gsap from 'gsap';
import { createPhone } from '../components/Phone';
import type { SceneConfig } from '../lib/scroll';
import { createWordReveal } from '../lib/wordReveal';

/**
 * Ground Zero, a founders' community in Hyderabad. Its posters and reels go up on a community
 * noticeboard, one pinned after another, and the board slides past as the visitor scrolls.
 * Every poster opens its post on Instagram; every reel plays here first, with a link to its post.
 */
const PROFILE = 'https://www.instagram.com/groundzero.communitie/';
const post = (code: string, carousel = false) => `https://www.instagram.com/p/${code}/${carousel ? '?img_index=1' : ''}`;

type Item =
  | { kind: 'poster'; code: string; label: string; carousel?: boolean; tall?: boolean }
  | { kind: 'reel'; id: string; code: string; label: string };

// Newest first. `tall` posters are 3:4, the rest 4:5.
const BOARD: Item[] = [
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
const TILT = [-2.5, 1.8, -1.2, 2.4, -2, 1.1, -1.6, 2.2, -0.8, 1.6, -2.3, 1.3, -1.4, 2];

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
    } else {
      pin.append(createPhone({ id: item.id, label: item.label, shadowColor: 'rgba(30, 40, 20, 0.3)', instagram: post(item.code) }));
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

  // The board slides in over the last scene, from the right edge
  const edge = { v: 100 };
  const paint = () => (scene.style.clipPath = edge.v <= 0 ? 'none' : `inset(0 0 0 ${edge.v.toFixed(2)}%)`);
  paint();
  tl.to(edge, { v: 0, duration: 0.1, ease: 'power3.inOut', onUpdate: paint }, 0);
  // The hand-drawn wordmark is written out from left to right
  tl.fromTo('.gz-logo', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.08, ease: 'power1.inOut' }, 0.07);
  createWordReveal($('.gz-line'), { duration: 0.04, stagger: 0.006 }).enter(tl, 0.12);
  tl.fromTo('.gz-foot', { y: '24lvh' }, { y: 0, duration: 0.06, ease: 'power3.out' }, 0.14);

  // What is on screen at the start is pinned up one by one; the rest is already up, further along
  const firstScreen = items.filter((el) => el.offsetLeft < innerWidth);
  firstScreen.forEach((el, k) =>
    tl.fromTo(
      el,
      { y: '-80lvh', rotation: k % 2 ? 14 : -14, opacity: 0 },
      { y: 0, rotation: 0, opacity: 1, duration: 0.07, ease: 'back.out(1.3)' },
      0.1 + k * 0.025
    )
  );

  // Then the board slides past, so every poster crosses the screen
  const travel = () => Math.max(0, track.scrollWidth - innerWidth + innerWidth * 0.06);
  tl.fromTo(track, { x: 0 }, { x: () => -travel(), duration: 0.6, ease: 'none', immediateRender: false }, 0.26);

  return [
    {
      id: 'scene-gz',
      el: scene,
      length: 6,
      overlap: 0.3,
      timeline: tl,
      hold: [0.22, 0.88], // Ralla's water rises over the end
      navDark: () => true,
    },
  ];
}
