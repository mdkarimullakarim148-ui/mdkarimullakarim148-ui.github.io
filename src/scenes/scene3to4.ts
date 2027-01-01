import gsap from 'gsap';
import { createPhone } from '../components/Phone';
import type { SceneConfig } from '../lib/scroll';
import { createWordReveal } from '../lib/wordReveal';
import { LAST_FILM } from './scene6';
import { isTall } from '../lib/layout';

/**
 * "i create …": one slide with the three kinds of reels side by side, each title with its own film.
 * On an upright phone or tablet the titles are stacked above the three phones.
 * The right phone is the Subhakari film; it grows into the pose the real-estate scene opens on.
 */
const FILMS = [
  { id: 'dussehra', label: 'Ralla Dussehra' },
  { id: 'abhi', label: 'Ralla customer testimonial' },
  LAST_FILM,
];
/** The film that grows into the next scene */
const LAST = 2;
/** Authored from 0 to END, then fitted to the stage's 0 to 1 */
const END = 0.47;

export function renderScenes3To4(container: HTMLElement): void {
  container.insertAdjacentHTML(
    'beforeend',
    `
    <section class="scene scene-3" id="scene-3" aria-label="What I create">
      <h2 class="s3-head">
        <span class="s3-create">i create</span>
        <span class="s3-words">
          <span class="s3-w"><span class="s3-big">CINEMATIC</span> <span class="s3-small">brand reels</span></span>
          <span class="s3-w"><span class="s3-line"><span class="s3-serif">Story</span><span class="s3-mont">telling</span></span> <span class="s3-small">reels</span></span>
          <span class="s3-w"><span class="s3-line"><span class="s3-serif">Short-</span><span class="s3-mont">FORM</span></span> <span class="s3-small">content</span></span>
        </span>
      </h2>
      <div class="s3-end" aria-hidden="true"></div>
      <div class="s3-rig"></div>
    </section>
    `
  );
  const rig = container.querySelector<HTMLElement>('.s3-rig')!;
  FILMS.forEach((film, k) => {
    const slot = document.createElement('div');
    slot.className = `s3-slot s3-slot--${k}`;
    slot.append(createPhone({ ...film, shadowColor: 'rgba(70, 72, 170, 0.36)' }));
    rig.append(slot);
  });
}

export function initScenes3To4(): SceneConfig[] {
  const scene = document.querySelector<HTMLElement>('#scene-3')!;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.classList.add('is-static');
    return [];
  }
  const $ = (s: string) => scene.querySelector<HTMLElement>(s)!;
  const mobile = isTall();
  const slots = Array.from(scene.querySelectorAll<HTMLElement>('.s3-slot'));
  const phones = slots.map((s) => s.querySelector<HTMLElement>(':scope > .phone-wrap')!);

  // Measured before anything moves: where the last phone has to end up
  const from = slots[LAST].getBoundingClientRect();
  const to = $('.s3-end').getBoundingClientRect();

  const width = slots[0].offsetWidth;
  const spread = mobile ? Math.min((innerWidth - width) / 2 - 8, width * 1.2) : Math.min(innerWidth * 0.3, width * 1.8);
  scene.style.setProperty('--col', `${spread}px`);
  slots.forEach((slot, k) => {
    const side = k - 1;
    gsap.set(slot, { x: side * spread, y: mobile && !side ? '2.5lvh' : 0, rotateY: side * -9 });
    if (k !== LAST) {
      gsap.to(slot.querySelector('.phone-float'), { y: k ? -7 : 7, duration: 3.6 + k * 0.4, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    }
  });

  const tl = gsap.timeline();
  const create = createWordReveal($('.s3-create'), { duration: 0.035, stagger: 0.012 });
  const titles = Array.from(scene.querySelectorAll<HTMLElement>('.s3-w')).map((w) =>
    Array.from(w.querySelectorAll<HTMLElement>('.s3-big, .s3-serif, .s3-mont, .s3-small')).map((el) =>
      createWordReveal(el, { byChars: !el.matches('.s3-small'), duration: 0.045, stagger: 0.005 })
    )
  );

  // One after the other: a title, and its phone rising from grey and blurred to sharp
  create.enter(tl, 0.01);
  phones.forEach((p, k) => {
    const at = 0.025 + k * 0.035;
    titles[k].forEach((t, i) => t.enter(tl, at + i * 0.018));
    gsap.set(p, { y: '85lvh', rotateX: -28, filter: 'blur(16px) grayscale(1)' });
    tl.to(p, { y: 0, rotateX: 0, duration: 0.1, ease: 'power3.out' }, at)
      .to(p, { filter: 'blur(0px) grayscale(0)', duration: 0.08, ease: 'power1.out' }, at + 0.025)
      .set(p, { filter: 'none' }, at + 0.106); // a filter would flatten the 3D phone
  });

  // The words leave, two phones drop away and the last one grows into the
  // exact pose the real-estate scene starts on
  const out = 0.3;
  create.exit(tl, out);
  titles.forEach((title, k) => title.forEach((t) => t.exit(tl, out + k * 0.006)));
  const away = innerWidth / 2 + width * 1.4; // fully off the screen
  tl.to(slots[0], { x: -away, y: '18lvh', rotateY: 35, duration: 0.12, ease: 'power2.in' }, out)
    .to(slots[1], { x: -away, y: '18lvh', rotateY: 35, duration: 0.13, ease: 'power2.in' }, out + 0.015)
    .set([slots[0], slots[1]], { autoAlpha: 0 }, out + 0.15)
    .to(
      slots[LAST],
      {
        x: to.left + to.width / 2 - (from.left + from.width / 2),
        y: to.top + to.height / 2 - (from.top + from.height / 2),
        rotateY: 0,
        scale: to.height / from.height,
        duration: 0.16,
        ease: 'power2.inOut',
      },
      END - 0.16
    );
  tl.set({}, {}, END);

  return [
    {
      id: 'scene-3',
      el: scene,
      length: 3.2,
      timeline: gsap.timeline().add(tl.duration(1), 0),
      hold: 0.24 / END,
      navDark: () => true,
    },
  ];
}
