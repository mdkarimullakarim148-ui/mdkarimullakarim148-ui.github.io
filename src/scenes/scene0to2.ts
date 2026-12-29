import gsap from 'gsap';
import { createWordReveal } from '../lib/wordReveal';
import { renderCloudText } from '../lib/cloudText';
import { initToolOrbit } from '../components/ToolOrbit';
import type { SceneConfig } from '../lib/scroll';

export function renderScenes0To2(container: HTMLElement): void {
  container.insertAdjacentHTML(
    'beforeend',
    `
    <!-- ============================================================
         SCENE 0: Black Opener (100vh)
         ============================================================ -->
    <section class="scene scene-0" id="scene-0" aria-label="Introduction">
      <div class="scene-0__black"></div>
      <div class="scene-0__center">
        <div class="scene-0__title s0-id">
          <h1 class="s0-name">Mohammed Karimulla</h1>
          <p class="s0-role">Video editor, designer &amp; digital marketer</p>
          <button type="button" class="s0-cta" data-open-work>See work</button>
        </div>
      </div>
    </section>

    <!-- ============================================================
         SCENE 1: Cloud Words (300vh)
         ============================================================ -->
    <section class="scene scene-1" id="scene-1" aria-label="The Problem">
      <div class="scene__bg">
        <img class="sky-img" src="/gen/sky.webp" alt="Clear blue sky" />
        <div class="film-grain"></div>
      </div>

      <div class="scene-1__clouds" aria-hidden="true">
        <div class="s1-cloud-slot s1-cloud--tl">
          <div class="s1-cloud-float"><img src="/gen/cloud-2.webp" alt="" /></div>
        </div>
        <div class="s1-cloud-slot s1-cloud--tr">
          <div class="s1-cloud-float"><img src="/gen/cloud-3.webp" alt="" /></div>
        </div>
        <div class="s1-cloud-slot s1-cloud--ml">
          <div class="s1-cloud-float"><img src="/gen/cloud-5.webp" alt="" /></div>
        </div>
        <div class="s1-cloud-slot s1-cloud--mr">
          <div class="s1-cloud-float"><img src="/gen/cloud-4.webp" alt="" /></div>
        </div>
        <div class="s1-cloud-slot s1-cloud--bl">
          <div class="s1-cloud-float"><img src="/gen/cloud-6.webp" alt="" /></div>
        </div>
        <div class="s1-cloud-slot s1-cloud--br">
          <div class="s1-cloud-float"><img src="/gen/cloud-1.webp" alt="" /></div>
        </div>
      </div>

      <div class="scene-1__text-stage">
        <h2 class="sr-only">Good products get scrolled past every single day</h2>
        <div class="scene-1__stack" aria-hidden="true">
          <div class="cloud-line" data-s1-cloud="0">Good</div>
          <div class="cloud-line" data-s1-cloud="1">Products</div>
          <div class="cloud-line" data-s1-cloud="2">Get Scrolled</div>
          <div class="cloud-line" data-s1-cloud="3">Past</div>

          <div class="red-stack">
            <div class="red-line" data-s1-red="0">EVERY</div>
            <div class="red-line" data-s1-red="1">SINGLE</div>
            <div class="red-line" data-s1-red="2">DAY</div>
          </div>
        </div>
      </div>

      <img class="cloud-pass-overlay s1-pass" src="/gen/cloud-pass.webp" alt="" aria-hidden="true" />
    </section>

    <!-- ============================================================
         SCENE 2: This Is Me (250vh)
         ============================================================ -->
    <section class="scene scene-2" id="scene-2" aria-label="Mohammed Karimulla">
      <div class="scene__bg">
        <img class="sky-img" src="/gen/sky.webp" alt="Open blue sky" />
        <div class="film-grain"></div>
      </div>

      <div class="scene-2__headline-wrap">
        <div class="scene-2__hi">Hi</div>
        <h2 class="scene-2__name">I AM <br class="mobile-break" />KARIMULLA</h2>
      </div>

      <div class="scene-2__hero">
        <div class="scene-2__main-cloud">
          <img src="/gen/cloud-1.webp" alt="" />
          <img class="scene-2__cloud-low" src="/gen/cloud-1.webp" alt="" />
        </div>
        <div class="scene-2__me-wrap">
          <i class="scene-2__contact" aria-hidden="true"></i>
          <img class="scene-2__me-img" src="/media/me-tvs.webp" alt="Mohammed Karimulla sitting on four vintage TVs" />
        </div>
        <p class="scene-2__subtitle">Video editor, designer, digital marketer, content writer</p>
      </div>

      <img class="cloud-pass-overlay s2-pass-in" src="/gen/cloud-pass.webp" alt="" aria-hidden="true" />
      <div class="scene-2__white-flood" aria-hidden="true"></div>
    </section>
    `
  );
}

/** Scene 2 is longer than its hero animation: the middle is the About sheet */
export const ABOUT_LENGTH = 4.4;
/** Where the About sheet is fully open, as scene 2 progress */
export const ABOUT_HOLD = 0.6;

export function initScenes0To2(): SceneConfig[] {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scene0 = document.querySelector<HTMLElement>('#scene-0')!;
  const scene1 = document.querySelector<HTMLElement>('#scene-1')!;
  const scene2 = document.querySelector<HTMLElement>('#scene-2')!;

  const s0Title = scene0.querySelector<HTMLElement>('.scene-0__title')!;
  const s0Black = scene0.querySelector<HTMLElement>('.scene-0__black')!;

  // The name builds in on load, then the role and the button
  const s0Reveal = createWordReveal(scene0.querySelector<HTMLElement>('.s0-name')!, { duration: 0.75 });
  if (!prefersReduced) {
    s0Reveal.playNow(0.15);
    gsap.from(scene0.querySelectorAll('.s0-role, .s0-cta'), { y: 18, opacity: 0, duration: 0.8, stagger: 0.12, delay: 0.75, ease: 'power3.out' });
  }

  scene1.querySelectorAll<HTMLElement>('.cloud-line').forEach(renderCloudText);

  if (prefersReduced) {
    return [];
  }

  // Constant life: slow independent sine loops on inner wrappers
  scene1.querySelectorAll<HTMLElement>('.s1-cloud-float').forEach((el, idx) => {
    gsap.to(el, {
      y: idx % 2 === 0 ? 10 : -10,
      x: idx % 3 === 0 ? 8 : -6,
      duration: 4.5 + idx * 0.6,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    });
  });

  // Mouse parallax in Scene 2 (uses quickTo on outer wrappers x only, because scroll owns y)
  // The whole hero moves together, so he never slides on the cloud he sits on
  const hero = scene2.querySelector<HTMLElement>('.scene-2__hero')!;
  const heroQuickX = gsap.quickTo(hero, 'x', { duration: 0.9, ease: 'power3.out' });

  window.addEventListener('mousemove', (e) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    heroQuickX(nx * 10);
  });

  // =========================================================================
  // SCENE 0 TIMELINE (100vh)
  // =========================================================================
  const tl0 = gsap.timeline();

  // Hold, then the words grow past the camera while the black opens onto scene 1 behind it
  tl0
    .to(s0Title, { scale: 3, filter: 'blur(20px)', duration: 0.6, ease: 'power2.in' }, 0.25)
    .to(s0Title, { opacity: 0, duration: 0.3, ease: 'none' }, 0.55)
    .to(s0Black, { opacity: 0, duration: 0.55, ease: 'power1.inOut' }, 0.4);

  // =========================================================================
  // SCENE 1 TIMELINE (300vh)
  // =========================================================================
  const s1Stack = scene1.querySelector<HTMLElement>('.scene-1__stack')!;
  const cloudLines = Array.from(scene1.querySelectorAll<HTMLElement>('.cloud-line'));
  const redLines = Array.from(scene1.querySelectorAll<HTMLElement>('.red-line'));
  const s1Clouds = Array.from(scene1.querySelectorAll<HTMLElement>('.s1-cloud-slot'));
  const s1Pass = scene1.querySelector<HTMLElement>('.s1-pass')!;

  gsap.set(cloudLines, { y: '90%', opacity: 0, filter: 'blur(20px)' });
  gsap.set(redLines, { y: '75%', opacity: 0, filter: 'blur(16px)' });
  gsap.set(s1Stack, { y: '18vh' });
  gsap.set(s1Pass, { opacity: 0, scale: 1.05 });

  const tl1 = gsap.timeline();

  // Enter (0.12 -> 0.54): cloud lines arrive one by one from heavy blur while column rises
  cloudLines.forEach((line, idx) => {
    const t = 0.12 + idx * 0.055;
    tl1.to(
      line,
      {
        y: '0%',
        opacity: 1,
        filter: 'blur(0px)',
        duration: 0.14,
        ease: 'power3.out',
      },
      t
    );
  });

  // Column rises progressively as lines stack & red words arrive
  tl1.to(
    s1Stack,
    {
      y: '1vh',
      duration: 0.42,
      ease: 'none',
    },
    0.12
  );

  // Red Anton lines arrive below: EVERY / SINGLE / DAY
  redLines.forEach((line, idx) => {
    const t = 0.34 + idx * 0.045;
    tl1.to(
      line,
      {
        y: '0%',
        opacity: 1,
        filter: 'blur(0px)',
        duration: 0.12,
        ease: 'power3.out',
      },
      t
    );
  });

  // Subtle parallax drift on framing clouds during enter + hold
  tl1.to(
    s1Clouds,
    {
      y: '-4vh',
      duration: 0.68,
      ease: 'none',
    },
    0
  );

  // Hold (0.54 -> 0.68): everything readable, subtle drift
  tl1.to({}, { duration: 0.14 }, 0.54);

  // Exit (0.68 -> 1.0): Camera drops fast! Words fly up, clouds stretch vertically, cloud-pass fills frame
  tl1
    .to(
      s1Stack,
      {
        y: '-115vh',
        opacity: 0,
        filter: 'blur(18px)',
        duration: 0.24,
        ease: 'power2.in',
      },
      0.68
    )
    .to(
      s1Clouds,
      {
        y: '-75vh',
        scaleY: 2.1,
        filter: 'blur(12px)',
        opacity: 0.4,
        duration: 0.26,
        ease: 'power2.in',
      },
      0.68
    )
    .to(
      s1Pass,
      {
        opacity: 1,
        scale: 1.25,
        duration: 0.22,
        ease: 'power2.out',
      },
      0.76
    );


  // =========================================================================
  // SCENE 2 TIMELINE (250vh)
  // =========================================================================
  const s2PassIn = scene2.querySelector<HTMLElement>('.s2-pass-in')!;
  const s2Me = scene2.querySelector<HTMLElement>('.scene-2__me-wrap')!;
  const s2MainCloud = scene2.querySelector<HTMLElement>('.scene-2__main-cloud')!;
  const s2HiEl = scene2.querySelector<HTMLElement>('.scene-2__hi')!;
  const s2NameEl = scene2.querySelector<HTMLElement>('.scene-2__name')!;
  const s2SubEl = scene2.querySelector<HTMLElement>('.scene-2__subtitle')!;
  const s2WhiteFlood = scene2.querySelector<HTMLElement>('.scene-2__white-flood')!;

  const hiReveal = createWordReveal(s2HiEl, { duration: 0.08 });
  const nameReveal = createWordReveal(s2NameEl, { byChars: true, duration: 0.09, stagger: 0.011 });
  const subReveal = createWordReveal(s2SubEl, { duration: 0.08, stagger: 0.02 });

  // Initial state: cloud-pass covers the frame seamlessly from Scene 1's end
  gsap.set(s2PassIn, { opacity: 1, scale: 1.25 });
  gsap.set(s2Me, { y: '38vh', opacity: 0, scale: 0.88 });
  gsap.set(s2MainCloud, { y: '28vh', opacity: 0, scale: 0.85 });
  gsap.set(s2WhiteFlood, { opacity: 0 });

  const tl2 = gsap.timeline({ paused: true });

  // Enter (0 -> 0.38): Cloud clears to open sky; Mohammed & 5 copies rise behind clouds
  tl2
    .to(
      s2PassIn,
      {
        opacity: 0,
        scale: 1.65,
        y: '-18vh',
        duration: 0.24,
        ease: 'power2.out',
      },
      0
    )
    .to(
      s2MainCloud,
      {
        y: '0vh',
        opacity: 1,
        scale: 1,
        duration: 0.26,
        ease: 'power3.out',
      },
      0.06
    )
    .to(
      s2Me,
      {
        y: '0vh',
        opacity: 1,
        scale: 1,
        duration: 0.28,
        ease: 'power3.out',
      },
      0.08
    );

  // Text reveals: "Hi", then huge yellow "I AM KARIMULLA", then subtitle
  hiReveal.enter(tl2, 0.16);
  nameReveal.enter(tl2, 0.2);
  subReveal.enter(tl2, 0.33);

  // Hold (0.48 -> 0.68)
  tl2.to({}, { duration: 0.2 }, 0.48);

  // Exit (0.68 -> 1.0): Central cloud grows until whole screen is white
  hiReveal.exit(tl2, 0.68);
  nameReveal.exit(tl2, 0.7);
  subReveal.exit(tl2, 0.7);

  tl2
    .to(
      s2Me,
      {
        y: '10vh',
        opacity: 0,
        filter: 'blur(10px)',
        duration: 0.12,
        ease: 'power2.in',
      },
      0.72
    )
    .to(
      s2MainCloud,
      {
        scale: 6.5,
        y: '-18vh',
        duration: 0.28,
        ease: 'power2.in',
      },
      0.72
    )
    .to(
      s2WhiteFlood,
      {
        opacity: 1,
        duration: 0.16,
        ease: 'none',
      },
      0.84
    );

  initToolOrbit(scene2, s2Me);

  // The hero runs to its rest, waits while the paper plane opens into the About sheet, then leaves
  const inShare = 1.5 / ABOUT_LENGTH;
  const outShare = 1 / ABOUT_LENGTH;
  const s2 = gsap.timeline();
  s2.add(tl2.tweenFromTo(0, 0.6, { duration: inShare, ease: 'none', immediateRender: false }), 0).add(
    tl2.tweenFromTo(0.6, 1, { duration: outShare, ease: 'none', immediateRender: false }),
    1 - outShare
  );
  const heroHold = 0.58 * (inShare / 0.6);

  return [
    { id: 'scene-0', el: scene0, length: 1, timeline: tl0, hold: 0 },
    // Starts early, so it is already alive behind the fading black
    { id: 'scene-1', el: scene1, length: 3, timeline: tl1, hold: 0.6, overlap: 0.6, navDark: (p) => p > 0.86 },
    { id: 'scene-2', el: scene2, length: ABOUT_LENGTH, timeline: s2, hold: [heroHold, ABOUT_HOLD], navDark: (p) => p < 0.07 * inShare || p > 1 - 0.12 * outShare },
  ];
}
