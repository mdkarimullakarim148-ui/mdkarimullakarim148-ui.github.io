import gsap from 'gsap';
import { createPhone } from '../components/Phone';
import type { SceneConfig } from '../lib/scroll';
import { createWordReveal } from '../lib/wordReveal';
import { LAST_FILM } from './scene6';
import { isTall } from '../lib/layout';

/**
 * "i create …": one slide, three words. "i create" stays while the big word changes
 * (cinematic brand reels, storytelling, short-form content), and each phone turns round to a
 * new film every time: nine different films, none of them twice.
 * The last middle phone is the Subhakari film; it grows into the pose the real-estate scene opens on.
 */
type Film = { id: string; label: string };
const CHAPTERS: { key: string; films: [Film, Film, Film] }[] = [
  {
    key: 'reels',
    films: [
      { id: 'highway', label: 'Vizag Property Finder, highway plots' },
      { id: 'vpf', label: 'Vizag Property Finder' },
      { id: 'dussehra', label: 'Ralla Dussehra' },
    ],
  },
  {
    key: 'story',
    films: [
      { id: 'mewmii', label: 'Mewmii Crafts' },
      { id: 'abhi', label: 'Ralla customer testimonial' },
      { id: 'founder', label: 'Ralla founder' },
    ],
  },
  {
    key: 'short',
    films: [{ id: 'hyse', label: 'HySe Cafe' }, LAST_FILM, { id: 'r-diwali', label: 'Ralla Diwali' }],
  },
];

export function renderScenes3To4(container: HTMLElement): void {
  container.insertAdjacentHTML(
    'beforeend',
    `
    <section class="scene scene-3" id="scene-3" aria-label="What I create">
      <div class="s3-navy" aria-hidden="true"><div class="s3-floor"></div></div>
      <h2 class="s3-head">
        <span class="s3-create">i create</span>
        <span class="s3-words">
          <span class="s3-w s3-w--reels">
            <span class="s3-big">CINEMATIC</span>
            <span class="s3-small">brand reels</span>
          </span>
          <span class="s3-w s3-w--story">
            <span class="s3-story">story</span><span class="s3-telling">telling</span>
          </span>
          <span class="s3-w s3-w--short">
            <span class="s3-line"><span class="s3-short">Short –</span> <span class="s3-form">FORM</span></span>
            <span class="s3-content">content</span>
          </span>
        </span>
      </h2>
      <div class="s3-end" aria-hidden="true"></div>
      <div class="s3-rig"></div>
    </section>
    `
  );
  const rig = container.querySelector<HTMLElement>('.s3-rig')!;
  for (let k = 0; k < 3; k++) {
    const slot = document.createElement('div');
    slot.className = `s3-slot s3-slot--${k}`;
    CHAPTERS.forEach((c) => slot.append(createPhone({ ...c.films[k], shadowColor: 'rgba(70, 72, 170, 0.36)' })));
    rig.append(slot);
  }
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
  // phones[k][c]: slot k (left, middle, right), chapter c
  const phones = slots.map((s) => Array.from(s.querySelectorAll<HTMLElement>(':scope > .phone-wrap')));

  // Measured before anything moves: where the middle phone has to end up
  const from = slots[1].getBoundingClientRect();
  const to = $('.s3-end').getBoundingClientRect();

  // Line-up: middle phone in front, the side ones a little back and turned in
  const width = slots[1].offsetWidth;
  const spread = mobile ? innerWidth * 0.68 : Math.min(innerWidth * 0.27, width * 1.5);
  slots.forEach((slot, k) => {
    const side = k - 1;
    gsap.set(slot, { x: side * spread, z: side ? -60 : 0, rotateY: side * -9 });
    if (side) {
      gsap.to(slot.querySelector('.phone-float'), { y: k === 0 ? 7 : -7, duration: 3.6 + k * 0.4, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    }
  });
  phones.forEach((stack) => gsap.set(stack.slice(1), { autoAlpha: 0, rotateY: -90 }));

  const tl = gsap.timeline();
  const create = createWordReveal($('.s3-create'), { duration: 0.035, stagger: 0.012 });
  const words = {
    big: createWordReveal($('.s3-big'), { byChars: true, duration: 0.045, stagger: 0.005 }),
    small: createWordReveal($('.s3-small'), { duration: 0.035, stagger: 0.012 }),
    story: createWordReveal($('.s3-story'), { byChars: true, duration: 0.05, stagger: 0.01 }),
    telling: createWordReveal($('.s3-telling'), { duration: 0.04 }),
    short: createWordReveal($('.s3-short'), { byChars: true, duration: 0.045, stagger: 0.006 }),
    form: createWordReveal($('.s3-form'), { byChars: true, duration: 0.045, stagger: 0.008 }),
    content: createWordReveal($('.s3-content'), { byChars: true, duration: 0.045, stagger: 0.006 }),
  };

  // 1. i create CINEMATIC brand reels: the phones rise, from grey and blurred to sharp
  create.enter(tl, 0.01);
  words.big.enter(tl, 0.025);
  words.small.enter(tl, 0.06);
  [1, 0, 2].forEach((k, order) => {
    const at = 0.03 + order * 0.03;
    const p = phones[k][0];
    gsap.set(p, { y: '75lvh', rotateX: -28, filter: 'blur(16px) grayscale(1)' });
    tl.to(p, { y: 0, rotateX: 0, duration: 0.1, ease: 'power3.out' }, at)
      .to(p, { filter: 'blur(0px) grayscale(0)', duration: 0.08, ease: 'power1.out' }, at + 0.025)
      .set(p, { filter: 'none' }, at + 0.106); // a filter would flatten the 3D phone
  });

  // Each phone turns on its edge and comes back round with the next film
  const turn = (chapter: number, at: number) => {
    [1, 0, 2].forEach((k, order) => {
      const t = at + order * 0.018;
      tl.to(phones[k][chapter], { rotateY: 90, duration: 0.035, ease: 'power2.in' }, t)
        .set(phones[k][chapter], { autoAlpha: 0 }, t + 0.035)
        .set(phones[k][chapter + 1], { autoAlpha: 1 }, t + 0.035)
        .to(phones[k][chapter + 1], { rotateY: 0, duration: 0.05, ease: 'power2.out' }, t + 0.035);
    });
  };

  // 2. storytelling, on navy
  words.big.exit(tl, 0.3);
  words.small.exit(tl, 0.305);
  turn(0, 0.3);
  tl.fromTo($('.s3-navy'), { opacity: 0 }, { opacity: 1, duration: 0.07, ease: 'power1.inOut' }, 0.3).fromTo(
    $('.s3-create'),
    { color: '#17368c' },
    { color: '#ffffff', duration: 0.07, ease: 'power1.inOut' },
    0.3
  );
  words.story.enter(tl, 0.34);
  words.telling.enter(tl, 0.39);

  // 3. short-form content, back on white
  words.story.exit(tl, 0.56);
  words.telling.exit(tl, 0.565);
  turn(1, 0.56);
  tl.to($('.s3-navy'), { opacity: 0, duration: 0.07, ease: 'power1.inOut' }, 0.56).to(
    $('.s3-create'),
    { color: '#17368c', duration: 0.07, ease: 'power1.inOut' },
    0.56
  );
  words.short.enter(tl, 0.6);
  words.form.enter(tl, 0.625);
  words.content.enter(tl, 0.65);

  // 4. The words leave, the side phones drop away and the middle one grows into the
  //    exact pose the real-estate scene starts on
  create.exit(tl, 0.82);
  words.short.exit(tl, 0.82);
  words.form.exit(tl, 0.825);
  words.content.exit(tl, 0.83);
  const away = innerWidth / 2 + width * 1.4; // fully off the screen
  tl.to(slots[0], { x: -away, y: '18lvh', rotateY: 35, duration: 0.13, ease: 'power2.in' }, 0.83)
    .to(slots[2], { x: away, y: '18lvh', rotateY: -35, duration: 0.13, ease: 'power2.in' }, 0.83)
    .set([slots[0], slots[2]], { autoAlpha: 0 }, 0.96)
    .to(
      slots[1],
      {
        x: to.left + to.width / 2 - (from.left + from.width / 2),
        y: to.top + to.height / 2 - (from.top + from.height / 2),
        scale: to.height / from.height,
        duration: 0.16,
        ease: 'power2.inOut',
      },
      0.84
    );

  return [
    {
      id: 'scene-3',
      el: scene,
      length: 6.4,
      timeline: tl,
      hold: [0.2, 0.82],
      navDark: (p) => p < 0.335 || p > 0.6,
    },
  ];
}
