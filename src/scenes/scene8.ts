import gsap from 'gsap';
import { openDesignViewer } from '../components/DesignViewer';
import { openFullscreenPlayer } from '../components/FullscreenPlayer';
import type { SceneConfig } from '../lib/scroll';
import { createWordReveal } from '../lib/wordReveal';

/**
 * Scene 8: Ralla, a water purifier brand. Water rises over the last scene, then one film is made in
 * front of the visitor: brand, script, shoot, edit. It ends on every film made for the brand.
 * `shot` and `edit` are the same seconds of the same take, before and after the edit.
 */
const STEPS = [
  { key: 'brand', tab: 'Branding', title: 'First, the brand.', text: 'How the page looks, every cover and every post.' },
  { key: 'script', tab: 'Scripts', title: 'Then the words.', text: 'I write the hook, the points and the last line.' },
  { key: 'shoot', tab: 'Shooting', title: 'Then the shoot.', text: 'I plan the frame and film it.' },
  { key: 'edit', tab: 'Editing', title: 'Then the edit.', text: 'The same shot, with colour, titles and rhythm.' },
];

/** The cards in the brand hand and the posts they come from; img_index opens that slide of a carousel.
    A card without a post yet opens its picture here. The last card lies on top. */
const POSTS: [href: string | null, label: string][] = [
  ['https://www.instagram.com/ralla_waterpurifiers/', 'Ralla’s page'],
  ['https://www.instagram.com/p/DgHOhVkEx8T/?img_index=1', 'Check these 5 things first'],
  ['https://www.instagram.com/p/DgRYnb9E-ux/?img_index=1', '5 water myths you probably still believe'],
  ['https://www.instagram.com/p/DgRYnb9E-ux/?img_index=2', 'Myth: if water looks clear, it’s safe'],
  ['https://www.instagram.com/p/DgRYnb9E-ux/?img_index=7', 'Know your water, with Ralla'],
  [null, 'Ralla, New Year 2027 poster'],
];

const HOOK = 'Don’t buy an RO water purifier before checking these 3 things.';

const FILMS: [id: string, label: string][] = [
  ['r-christmas', 'Our kind of Christmas'],
  ['r-source', 'Know your water source'],
  ['r-reviews', 'Checking reviews'],
  ['r-taste', 'Why does it taste like this?'],
  ['r-customer', 'A customer answers'],
  ['r-walk', 'Office walk'],
  ['founder', 'The founder speaks'],
  ['r-reasons', 'Reasons to buy'],
  ['r-night', 'A night in the city'],
  ['r-launch', 'Launch teaser'],
  ['r-trust', 'See the water'],
  ['dussehra', 'Dussehra'],
  ['r-abhiram', 'Abhiram’s story'],
  ['r-pooja', 'Ayudha Pooja'],
  ['abhi', 'A customer story'],
  ['r-diwali', 'Diwali'],
  ['r-deepa', 'Right in front of you'],
  ['r-tds', 'What is TDS?'],
];

const video = (id: string, extra = '') =>
  `<video class="lazy-video" ${extra} muted playsinline loop preload="none" poster="/media/${id}.jpg">
     <source data-src="/media/${id}-loop.mp4" type="video/mp4" />
   </video>`;

export function renderScene8(container: HTMLElement): void {
  const mobile = window.matchMedia('(max-width: 768px)').matches;
  const rows = mobile ? 3 : 2;
  const perRow = Math.ceil(FILMS.length / rows);
  const wall = Array.from({ length: rows }, (_, r) => {
    const films = FILMS.slice(r * perRow, (r + 1) * perRow);
    return `<div class="s8-row">${films
      .map(([id, label], i) => {
        // A few play; the rest are stills, so the wall stays light
        const media = !mobile && i % 3 === (r ? 1 : 0) ? video(id) : `<img src="/media/${id}.jpg" alt="" loading="lazy" />`;
        return `<button type="button" class="s8-film" data-film="${id}" data-label="Ralla, ${label}" aria-label="Play Ralla, ${label}">${media}</button>`;
      })
      .join('')}</div>`;
  }).join('');

  container.insertAdjacentHTML(
    'beforeend',
    `
    <section class="scene scene-8" id="scene-8" aria-label="Ralla, one brand from script to finished film">
      <div class="s8-water" aria-hidden="true">
        <svg class="s8-crest" viewBox="0 0 2400 160" preserveAspectRatio="none">
          <path fill="#3fb3c4" opacity=".55" d="M0 90C200 20 400 20 600 80s400 60 600 0 400-60 600 0 400 60 600 0V160H0z"/>
          <path fill="#0f6a7c" d="M0 110C200 60 400 50 600 100s400 50 600 0 400-50 600 0 400 50 600 0V161H0z"/>
        </svg>
        <div class="s8-deep"></div>
      </div>
      <div class="s8-rays" aria-hidden="true"></div>
      <div class="s8-drops" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 37) % 100}%;--s:${8 + ((i * 13) % 26)}px"></i>`).join('')}</div>
      <div class="s8-open">
        <img class="s8-logo" src="/media/ralla-logo.webp" alt="Ralla" width="606" height="115" />
        <p class="s8-claim">One water brand. I do all of it.</p>
      </div>
      ${STEPS.map(
        (s) => `<div class="s8-copy" data-step="${s.key}"><h2>${s.title}</h2><p>${s.text}</p></div>`
      ).join('')}
      <div class="s8-object s8-fan">
        ${POSTS.map(
          ([href, label], i) =>
            href
              ? `<a class="s8-post" href="${href}" target="_blank" rel="noopener" aria-label="${label}, on Instagram">
              <img src="/media/ralla-c${i}.webp" alt="" loading="lazy" /></a>`
              : `<button type="button" class="s8-post" data-design="ralla-c${i}.webp" aria-label="View ${label}">
              <img src="/media/ralla-c${i}.webp" alt="" loading="lazy" /></button>`
        ).join('')}
      </div>
      <div class="s8-object s8-script glass" data-frost="6">
        <p class="s8-hook">${HOOK}</p>
        <ol><li>Your water source</li><li>The minerals it keeps</li><li>Service after you buy</li></ol>
      </div>
      <div class="s8-object s8-frame">
        ${video('shot')}
        <div class="s8-edit">${video('edit', 'data-lock="shot"')}</div>
        <div class="s8-finder" aria-hidden="true"><b></b><b></b><b></b><b></b><span>REC</span></div>
      </div>
      <div class="s8-knob glass" data-frost="1" aria-hidden="true"></div>
      <div class="s8-wall">
        <h2 class="s8-count"><span>Many films.</span> <span>One brand.</span></h2>
        ${wall}
      </div>
      <div class="s8-dock glass" data-frost="5" aria-hidden="true">
        <i class="s8-lens"></i>${STEPS.map((s) => `<span>${s.tab}</span>`).join('')}
      </div>
    </section>
    `
  );
  container.querySelectorAll<HTMLButtonElement>('.s8-post[data-design]').forEach((b) =>
    b.addEventListener('click', () => openDesignViewer([b.dataset.design!], b.getAttribute('aria-label')!.replace('View ', ''), b))
  );
  container.querySelectorAll<HTMLButtonElement>('.s8-film').forEach((b) =>
    b.addEventListener('click', () => openFullscreenPlayer(b.dataset.film!, b.dataset.label!, b))
  );
}

export function initScene8(): SceneConfig[] {
  const scene = document.querySelector<HTMLElement>('#scene-8')!;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.classList.add('is-static');
    return [];
  }
  const $ = (s: string) => scene.querySelector<HTMLElement>(s)!;
  const $$ = (s: string) => Array.from(scene.querySelectorAll<HTMLElement>(s));
  const mobile = window.matchMedia('(max-width: 768px)').matches;
  const tl = gsap.timeline();
  const show = (el: gsap.TweenTarget, from: number, to: number) => {
    tl.set(el, { visibility: 'visible' }, from).set(el, { visibility: 'hidden' }, to);
  };
  gsap.set(['.s8-copy', '.s8-object', '.s8-knob', '.s8-wall'], { visibility: 'hidden' });

  // --- The water comes up ---
  tl.fromTo('.s8-water', { yPercent: 0, y: '112lvh' }, { y: 0, duration: 0.11, ease: 'power1.inOut' }, 0)
    .fromTo('.s8-crest', { xPercent: 0 }, { xPercent: -45, duration: 0.14, ease: 'none' }, 0)
    .fromTo('.s8-rays', { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.08);
  $$('.s8-drops i').forEach((d, i) => {
    tl.fromTo(d, { y: '112lvh' }, { y: `${-20 - (i % 5) * 60}lvh`, duration: 0.5 + (i % 4) * 0.13, ease: 'none' }, 0.02 + (i % 7) * 0.012);
  });
  tl.fromTo('.s8-logo', { y: '34lvh', opacity: 0, scale: 0.8 }, { y: 0, opacity: 1, scale: 1, duration: 0.07, ease: 'power3.out' }, 0.07);
  createWordReveal($('.s8-claim'), { duration: 0.04, stagger: 0.006 }).enter(tl, 0.105);
  tl.to('.s8-claim', { opacity: 0, y: -30, duration: 0.025, ease: 'power1.in' }, 0.195)
    .to('.s8-logo', { y: mobile ? '-38.5lvh' : '-41.5lvh', scale: mobile ? 0.34 : 0.2, duration: 0.06, ease: 'power3.inOut' }, 0.195);

  // --- Four steps ---
  const at = [0.225, 0.345, 0.475, 0.585];
  const until = [0.345, 0.475, 0.585, 0.74];
  const copies = $$('.s8-copy');
  copies.forEach((copy, i) => {
    show(copy, at[i], until[i] + 0.02);
    const title = createWordReveal(copy.querySelector('h2')!, { byChars: true, duration: 0.035, stagger: 0.0022 });
    const text = createWordReveal(copy.querySelector('p')!, { duration: 0.03, stagger: 0.003 });
    title.enter(tl, at[i] + 0.008);
    text.enter(tl, at[i] + 0.03);
    tl.to(copy, { opacity: 0, y: '-12lvh', duration: 0.022, ease: 'power2.in' }, until[i] - 0.016);
  });

  // The glass lens slides along the dock
  const tabs = $$('.s8-dock span');
  const lens = $('.s8-lens');
  const lensAt = (i: number) => ({ x: tabs[i].offsetLeft, width: tabs[i].offsetWidth });
  gsap.set(lens, lensAt(0));
  tl.fromTo('.s8-dock', { y: '26lvh' }, { y: 0, duration: 0.04, ease: 'power3.out' }, 0.215);
  at.forEach((t, i) => i && tl.to(lens, { ...lensAt(i), duration: 0.03, ease: 'power3.inOut' }, t - 0.015));
  tl.to('.s8-dock', { y: '26lvh', duration: 0.03, ease: 'power2.in' }, 0.735);

  // 1. Brand: the posts open like a hand of cards
  show('.s8-fan', at[0], until[0] + 0.02);
  const spread = mobile ? 15 : 17;
  $$('.s8-post').forEach((post, i, all) => {
    // From -2 on the left; the right end stays nearer the middle, so the top card is seen whole
    const k = (i / (all.length - 1)) * (mobile ? 2.5 : 3.2) - 2;
    tl.fromTo(
      post,
      { y: '95lvh', x: 0, rotation: k * 4, scale: 0.9 },
      { y: `${Math.abs(k) * 1.6}lvh`, x: `${k * spread}%`, rotation: k * 5, scale: 1, duration: 0.045, ease: 'power3.out' },
      at[0] + i * 0.005
    )
      .to(post, { x: `${k * (mobile ? 30 : 33)}%`, rotation: k * 9, duration: 0.07, ease: 'sine.inOut' }, at[0] + 0.04)
      .to(post, { y: '-105lvh', rotation: k * 16, duration: 0.03, ease: 'power2.in' }, until[0] - 0.018 + Math.abs(k) * 0.002);
  });

  // 2. Script: the hook types itself as you scroll
  show('.s8-script', at[1] - 0.005, until[1] + 0.02);
  const hook = createWordReveal($('.s8-hook'), { byChars: true, duration: 0.004, stagger: 0.00095, fromY: '0%', blurPx: 0, ease: 'none' });
  tl.fromTo('.s8-script', { y: '100lvh', rotation: 5 }, { y: 0, rotation: -2, duration: 0.045, ease: 'power3.out' }, at[1] - 0.005);
  hook.enter(tl, at[1] + 0.025);
  tl.fromTo('.s8-script li', { opacity: 0, x: 40 }, { opacity: 1, x: 0, duration: 0.015, stagger: 0.009, ease: 'power2.out' }, at[1] + 0.084)
    .to('.s8-script', { y: '-105lvh', rotation: -8, duration: 0.03, ease: 'power2.in' }, until[1] - 0.018);

  // 3. Shoot: the same words, now on camera
  show('.s8-frame', at[2] - 0.005, until[3] + 0.02);
  tl.fromTo('.s8-frame', { y: '100lvh', scale: 0.9 }, { y: 0, scale: 1, duration: 0.045, ease: 'power3.out' }, at[2] - 0.005)
    .fromTo('.s8-finder', { scale: 1.25, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.03, ease: 'power3.out' }, at[2] + 0.035)
    .to('.s8-finder', { opacity: 0, scale: 1.1, duration: 0.02 }, at[3] - 0.005);

  // 4. Edit: the scroll wipes the edit over the raw shot
  const wipe = { p: 100 };
  const edit = $('.s8-edit');
  const knob = $('.s8-knob');
  const frame = $('.s8-frame');
  const paint = () => {
    edit.style.clipPath = `inset(0 0 0 ${wipe.p.toFixed(2)}%)`;
    knob.style.transform = `translate3d(${((frame.offsetWidth * wipe.p) / 100).toFixed(1)}px,0,0)`;
  };
  paint();
  show('.s8-knob', at[3] + 0.004, 0.722);
  tl.to(wipe, { p: 62, duration: 0.05, ease: 'power2.inOut', onUpdate: paint }, at[3] + 0.005)
    .to(wipe, { p: 0, duration: 0.07, ease: 'sine.inOut', onUpdate: paint }, at[3] + 0.065);

  // 5. The finished film shrinks into the wall of every film
  tl.set('.s8-wall', { visibility: 'visible' }, 0.73); // stays up to the end; the stage hides the scene after
  tl.to('.s8-frame', { scale: 0.42, y: mobile ? '12lvh' : '8lvh', opacity: 0, duration: 0.045, ease: 'power2.in' }, 0.725)
    .to('.s8-logo', { opacity: 0, duration: 0.02 }, 0.72);
  $$('.s8-count > span').forEach((s, i) =>
    createWordReveal(s, { byChars: true, duration: 0.04, stagger: 0.003 }).enter(tl, 0.765 + i * 0.03)
  );
  $$('.s8-row').forEach((row, r) => {
    const travel = Math.max(0, row.scrollWidth - innerWidth) + innerWidth * 0.08;
    const left = r % 2 === 0;
    tl.fromTo(row, { x: left ? innerWidth * 0.5 : -travel - innerWidth * 0.3 }, { x: left ? 0 : -travel, duration: 0.09, ease: 'power3.out' }, 0.735 + r * 0.01)
      .to(row, { x: left ? -travel : 0, duration: 0.165 - r * 0.01, ease: 'sine.inOut' }, 0.825 + r * 0.01);
  });

  return [
    {
      id: 'scene-8',
      el: scene,
      length: 8.4,
      overlap: 0.75,
      timeline: tl,
      hold: [0.17, 0.29, 0.44, 0.55, 0.665, 0.715, 0.87],
      navDark: (p) => p < 0.092,
    },
  ];
}
