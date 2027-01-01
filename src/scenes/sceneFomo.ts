import gsap from 'gsap';
import { createPhone } from '../components/Phone';
import type { SceneConfig } from '../lib/scroll';
import { createWordReveal } from '../lib/wordReveal';
import { isTall } from '../lib/layout';

/**
 * FOMO Icepops: talking-head ads for an ice pop brand. Every phone is an ice pop on a wooden stick;
 * they come up out of the freezer into a bunch, fanned out like pops held in one hand, and the
 * bunch turns as the visitor scrolls. Each film opens full screen, with a link to its post.
 */
export const FOMO_PROFILE = 'https://www.instagram.com/fomoicepops/';

// Left to right, in the order Karimulla chose
const FILMS: [id: string, label: string, post: string][] = [
  ['fomo1', 'FOMO Icepops, how did we end up here', 'DWoaZVpABNV'],
  ['fomo2', 'FOMO Icepops, sugar', 'DWtiBLNDOY0'],
  ['fomo7', 'FOMO Icepops, ten', 'DXmJtMTiSKR'],
  ['fomo6', 'FOMO Icepops, all these days we played around', 'DXZYoUAlh2O'],
  ['fomo5', 'FOMO Icepops, in the next years', 'DXUW7Kqjmo7'],
  ['fomo3', 'FOMO Icepops, why sugar became normal', 'DW6eg6nAGvn'],
  ['fomo4', 'FOMO Icepops, our generation', 'DXPULcqjIDn'],
];

export function renderSceneFomo(container: HTMLElement): void {
  container.insertAdjacentHTML(
    'beforeend',
    `
    <section class="scene scene-fomo" id="scene-fomo" aria-label="FOMO Icepops">
      <div class="sf-bg" aria-hidden="true"></div>
      <header class="sf-head">
        <img class="sf-logo" src="/media/fomo-logo.webp" alt="FOMO Icepops logo" width="406" height="406" />
        <h2 class="sf-title">Don’t miss out.</h2>
      </header>
      <p class="sf-line">Talking-head ads for FOMO, an ice pop with less sugar.</p>
      <div class="sf-fan"></div>
      <div class="sf-foot">
        <p class="sf-role glass">My role: <strong>video editing</strong></p>
        <a class="sf-insta glass" href="${FOMO_PROFILE}" target="_blank" rel="noopener">See all on Instagram</a>
      </div>
    </section>
    `
  );
  const fan = container.querySelector<HTMLElement>('#scene-fomo .sf-fan')!;
  FILMS.forEach(([id, label, post], i) => {
    const pop = document.createElement('div');
    pop.className = 'sf-pop';
    pop.style.setProperty('--i', String(i - (FILMS.length - 1) / 2));
    const phone = createPhone({
      id,
      label,
      shadowColor: 'rgba(4, 40, 92, 0.35)',
      instagram: `https://www.instagram.com/p/${post}/`,
    });
    pop.append(phone);
    pop.insertAdjacentHTML('beforeend', '<i class="sf-stick" aria-hidden="true"></i>');
    fan.append(pop);
  });
}

export function initSceneFomo(): SceneConfig[] {
  const scene = document.querySelector<HTMLElement>('#scene-fomo')!;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.classList.add('is-static');
    return [];
  }
  const $ = (s: string) => scene.querySelector<HTMLElement>(s)!;
  const mobile = isTall();
  const pops = Array.from(scene.querySelectorAll<HTMLElement>('.sf-pop'));
  // Degrees between two pops: just enough that neighbours never touch, with a small gap, measured
  // where they are closest (the bottom of the phones, nearest the hand)
  const pop0 = pops[0];
  const phoneH = pop0.querySelector<HTMLElement>('.phone-wrap')!.offsetHeight;
  const inner = -pop0.offsetTop - pop0.offsetHeight + (pop0.offsetHeight - phoneH);
  const spread = ((pop0.offsetWidth * 1.1) / inner) * (180 / Math.PI);
  // On a wide screen the whole row fits and stays still; on a phone it turns to show every film
  const turn = mobile ? spread * 3 : 0;
  const tl = gsap.timeline();

  // The blue comes up over the last scene, like a freezer door rising
  const door = { v: 100 };
  const paint = () => (scene.style.clipPath = door.v <= 0 ? 'none' : `inset(${door.v.toFixed(2)}% 0 0 0 round 0)`);
  paint();
  tl.to(door, { v: 0, duration: 0.11, ease: 'power3.inOut', onUpdate: paint }, 0);

  tl.fromTo($('.sf-logo'), { scale: 0, rotation: -140 }, { scale: 1, rotation: 0, duration: 0.07, ease: 'back.out(1.8)' }, 0.08);
  createWordReveal($('.sf-title'), { byChars: true, duration: 0.05, stagger: 0.006 }).enter(tl, 0.09);
  createWordReveal($('.sf-line'), { duration: 0.05, stagger: 0.008 }).enter(tl, 0.15);

  // Out of the freezer, one after another, each to its place in the bunch
  pops.forEach((pop, k) => {
    const i = k - (pops.length - 1) / 2;
    const order = Math.abs(i); // the middle one first
    tl.fromTo(
      pop,
      { y: '95lvh', rotation: i * spread * 0.2 },
      { y: 0, rotation: i * spread, duration: 0.16, ease: 'power3.out' },
      0.13 + order * 0.035
    );
  });
  // The bunch turns, so every film passes the top, and stops before the water of the next scene
  tl.fromTo($('.sf-fan'), { rotation: turn }, { rotation: -turn, duration: 0.5, ease: 'sine.inOut' }, 0.3);

  tl.fromTo($('.sf-foot'), { y: '24lvh' }, { y: 0, duration: 0.08, ease: 'power3.out' }, 0.26);

  return [
    {
      id: 'scene-fomo',
      el: scene,
      length: 4.6,
      overlap: 0.3,
      timeline: tl,
      hold: [0.42, 0.8], // Ralla's water rises over the end
      navDark: (p) => p < 0.06,
    },
  ];
}
