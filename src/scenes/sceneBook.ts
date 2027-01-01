import gsap from 'gsap';
import type { SceneConfig } from '../lib/scroll';
import { createWordReveal } from '../lib/wordReveal';
import { isTall } from '../lib/layout';

const WHATSAPP = 'https://wa.me/919391244976';
/** Opens a WhatsApp chat with the message already typed; the visitor only presses send */
const chat = (message: string) => `${WHATSAPP}?text=${encodeURIComponent(message)}`;
const HELLO = 'Hi Karimulla, I saw your portfolio and I’d like to work with you.';
const NEEDS: [string, string][] = [
  ['Reels', 'Hi Karimulla, I need reels for my brand.'],
  ['Ad film', 'Hi Karimulla, I need an ad film for my brand.'],
  ['Event video', 'Hi Karimulla, I need a video for my event.'],
  ['Graphics', 'Hi Karimulla, I need graphics for my brand.'],
  ['Marketing', 'Hi Karimulla, I need digital marketing for my brand.'],
  ['Content writing', 'Hi Karimulla, I need organic content written for my brand.'],
];
const PHONE = '+919391244976';
const PHONE_SHOWN = '+91 93912 44976';

/** The book part of the scene ends here; after it the camera pulls back and the telephone drops in */
/** Screens of scrolling for the book part (unchanged pace) and for the telephone part */
const BOOK_SCREENS = 5.3;
const CALL_SCREENS = 1.15;
export const BOOK_SPLIT = BOOK_SCREENS / (BOOK_SCREENS + CALL_SCREENS);
const BOOK_END = 0.84;
/** Scene progress of a moment in the book part (authored 0 to 0.84) */
export const bookAt = (p: number) => (p / BOOK_END) * BOOK_SPLIT;
/** Scene progress of a moment in the telephone part (0 to 1) */
export const callAt = (q: number) => BOOK_SPLIT + q * (1 - BOOK_SPLIT);
const EMAIL = 'mdkarimullakarim148@gmail.com';
const INSTAGRAM = 'mohammed_karimulla0902';

// Pages of the book that turn before the cover closes; each lands showing a printed film
const LEAF_COUNT = 5;
const SEG = [0.2, 0.17, 0.16, 0.16, 0.16, 0.15]; // page strips from the spine outward, so a page can bend

function leafHTML(i: number): string {
  // Nested strips: each one hangs off the outer edge of the one before
  const seg = (n: number): string =>
    n >= SEG.length
      ? ''
      : `<div class="bk-seg bk-seg--${n}"><div class="bk-lf bk-lf--f">${n === SEG.length - 1 ? `<i>${i * 2 + 18}</i>` : ''}</div><div class="bk-lf bk-lf--b">${n === SEG.length - 1 ? `<i>${i * 2 + 19}</i>` : ''}</div>${seg(n + 1)}</div>`;
  return `<div class="bk-leaf" aria-hidden="true">${seg(0)}</div>`;
}

/**
 * The end, in one shot. The films on the wall come loose and fall like paper. The camera tilts
 * down with them onto a table, where they land in an open book. The cover closes over them and
 * the camera rises until it looks straight down on the cover, which holds the contact.
 *
 * The falling films are copies of the scene 10 tiles, placed exactly where those tiles are, so
 * the switch from the wall is invisible.
 */
export function renderSceneBook(container: HTMLElement): void {
  const tiles = Array.from(container.querySelectorAll<HTMLElement>('.s10-film'));
  container.insertAdjacentHTML(
    'beforeend',
    `
    <section class="scene scene-book" id="scene-book" aria-label="Contact">
      <div class="bk-view"><div class="bk-cam"><div class="bk-world">
        <div class="bk-table" aria-hidden="true"></div>
        <div class="bk-shadow" aria-hidden="true"></div>
        <div class="bk-contact" aria-hidden="true"></div>
        <div class="bk-back" aria-hidden="true"></div>
        <div class="bk-block" aria-hidden="true">
          <div class="bk-page"></div>
          <div class="bk-edge bk-edge--foot"></div>
          <div class="bk-edge bk-edge--head"></div>
          <div class="bk-edge bk-edge--side"></div>
        </div>
        <div class="bk-coverwrap">
          <div class="bk-lblock" aria-hidden="true">
            <div class="bk-lpage"></div>
            <div class="bk-edge bk-edge--foot"></div>
            <div class="bk-edge bk-edge--head"></div>
            <div class="bk-edge bk-edge--fore"></div>
          </div>
          <div class="bk-face bk-cover">
            <div class="bk-cv">
              <div class="bk-spine" aria-hidden="true"><span>Mohammed Karimulla</span></div>
              <div class="bk-top"><span>Mohammed Karimulla</span><span class="bk-top__role">Video editor, designer and digital marketer</span><span>Hyderabad, India</span></div>
              <div class="bk-mid">
                <h2 class="bk-head">Let’s make your content next.</h2>
                <p class="bk-ask" id="bk-ask">What do you need?</p>
                <ul class="bk-needs" aria-labelledby="bk-ask">
                  ${NEEDS.map(([label, message]) => `<li><a href="${chat(message)}" target="_blank" rel="noopener" aria-label="${label}, message me on WhatsApp">${label}</a></li>`).join('')}
                </ul>
                <a class="bk-wa" href="${chat(HELLO)}" target="_blank" rel="noopener">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2a9.8 9.8 0 0 0-8.4 14.8L2.2 21.8l4.9-1.3A9.8 9.8 0 1 0 12 2.2Zm0 17.8a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 20Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .1-1.2c0-.1-.2-.2-.5-.3Z"/></svg>
                  <span>Message me on WhatsApp</span>
                </a>
              </div>
              <ul class="bk-index">
                <li><a href="mailto:${EMAIL}"><span>Email</span><b>${EMAIL}</b></a></li>
                <li><a href="https://www.instagram.com/${INSTAGRAM}/" target="_blank" rel="noopener"><span>Instagram</span><b>@${INSTAGRAM}</b></a></li>
              </ul>
            </div>
          </div>
        </div>
        <div class="bk-spinebar" aria-hidden="true"><span>Mohammed Karimulla</span></div>
        ${Array.from({ length: LEAF_COUNT }, (_, i) => leafHTML(i)).join('')}
        ${tiles
          .map((t) => `<div class="bk-tile" data-film="${t.dataset.film}" aria-hidden="true"><img src="/media/thumbs/${t.dataset.film}.webp" alt="" decoding="async" /></div>`)
          .join('')}
      </div></div></div>
      <canvas class="bk-phone" aria-hidden="true"></canvas>
      <div class="bk-phone-shadow" aria-hidden="true"></div>
      <div class="bk-rings" aria-hidden="true"><i></i><i></i><i></i></div>
      <a class="bk-phone-hit" href="tel:${PHONE}" aria-label="Call Mohammed Karimulla on ${PHONE_SHOWN}"></a>
      <div class="bk-call">
        <h3 class="bk-call__head">Good ideas start with a conversation.</h3>
        <a class="bk-call__num" href="tel:${PHONE}" aria-label="Call ${PHONE_SHOWN}">${[...PHONE_SHOWN].map((ch) => (ch === ' ' ? '<i class="sp"> </i>' : `<i><b>${ch}</b></i>`)).join('')}</a>
        <p class="bk-call__note">Call or WhatsApp, same number.</p>
      </div>
    </section>
    `
  );
}

/** Small repeatable random numbers, so every visit falls the same way */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

const smooth = (u: number) => u * u * (3 - 2 * u);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

export function initSceneBook(): SceneConfig[] {
  const scene = document.querySelector<HTMLElement>('#scene-book')!;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.classList.add('is-static');
    return [];
  }
  const camEl = scene.querySelector<HTMLElement>('.bk-cam')!;
  const block = scene.querySelector<HTMLElement>('.bk-block')!;
  const coverEl = scene.querySelector<HTMLElement>('.bk-coverwrap')!;
  const copies = Array.from(scene.querySelectorAll<HTMLElement>('.bk-tile'));
  const sources = Array.from(document.querySelectorAll<HTMLElement>('#scene-10 .s10-film'));
  const view10 = document.querySelector<HTMLElement>('#scene-10 .s10-view')!;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const narrow = isTall();
  const W = block.offsetWidth;
  const H = block.offsetHeight;
  const T = parseFloat(getComputedStyle(scene).getPropertyValue('--t'));

  // Where the wall stands: upright, behind the book, high enough that the book starts out of view
  const Yw = -0.3 * H;
  const Zc = 0.64 * vh;
  const wallX = 1.5 * W;

  // Each copy starts exactly on its tile, then falls into the open book
  const rnd = seeded(7);
  const vr = view10.getBoundingClientRect();
  const fall = copies.map((el, i) => {
    const src = sources[i];
    let left = 0;
    let top = 0;
    for (let n: HTMLElement | null = src; n && n !== view10; n = n.offsetParent as HTMLElement | null) {
      left += n.offsetLeft;
      top += n.offsetTop;
    }
    const w = src.offsetWidth;
    const h = src.offsetHeight;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.margin = `${-h / 2}px 0 0 ${-w / 2}px`;
    const cx = vr.left + left + w / 2 - vw / 2;
    const cy = vr.top + top + h / 2 - vh / 2;
    return {
      el,
      src,
      sx: wallX + cx,
      sz: Zc - cy,
      ex: 1.5 * W + (rnd() - 0.5) * (W - w * 1.1) * 0.8,
      ey: 0.5 * H + (rnd() - 0.5) * Math.max(0, H - h * 1.1) * 0.8,
      ez: T + 0.4 + (i / copies.length) * 4.8,
      rz: (rnd() - 0.5) * 70,
      phase: rnd() * Math.PI * 2,
      sway: (0.35 + rnd() * 0.5) * W * 0.18,
      turns: 1 + rnd() * 1.4,
      u: 0,
      order: rnd(),
    };
  });

  const drawTile = (f: (typeof fall)[number]) => {
    const u = f.u;
    const e = smooth(u);
    const wob = Math.sin(u * Math.PI * 2 * f.turns + f.phase) * (1 - u);
    const x = lerp(f.sx, f.ex, e) + wob * f.sway * Math.min(1, u * 4);
    const y = lerp(Yw, f.ey, e) + Math.cos(u * Math.PI * 2 * f.turns + f.phase) * (1 - u) * f.sway * 0.6 * Math.min(1, u * 4);
    const z = lerp(f.sz, f.ez, Math.pow(u, 1.15));
    const rx = lerp(-90, 0, e) + wob * 26 * Math.min(1, u * 5);
    const ry = Math.sin(u * Math.PI * 2 * f.turns * 0.8 + f.phase * 1.3) * 38 * (1 - u) * Math.min(1, u * 5);
    f.el.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateZ(${f.rz * e}deg) rotateX(${rx}deg) rotateY(${ry}deg)`;
  };

  // Book build, in px: right block T thick, left block TL thick on a cover board C thick. The films
  // land in a loose pile; the turned pages land on top of them; the left half then closes over all.
  const C = Math.max(2, T * 0.14);
  const TL = T * 0.62;
  const GAP = 5.5; // how high the film pile stands
  const LEAF = 0.6; // one page
  const K = LEAF_COUNT;
  const leafBase = C + TL; // top of the left block
  const landBase = T + GAP;
  const ZF = landBase + K * LEAF + 0.5 + TL + C; // closed thickness
  const zpCover = ZF / 2;
  scene.style.setProperty('--c', `${C}px`);
  scene.style.setProperty('--tl', `${TL}px`);

  // Pages: each one is three strips that bend as the page turns
  const leaves = Array.from(scene.querySelectorAll<HTMLElement>('.bk-leaf')).map((el, i) => {
    const z0 = leafBase + (K - 1 - i) * LEAF + 0.3; // the first to turn is on top
    const z1 = landBase + i * LEAF + 0.3;
    return { el, segs: Array.from(el.querySelectorAll<HTMLElement>('.bk-seg')), z0, zp: (z0 + z1) / 2, p: 0 };
  });
  // Each page is printed with design work on both sides: packaging, brand identity, posters.
  // Front = the side that faces up while the page lies on the left; back = after it turns.
  // [file, width / height]
  const PRINTS: [string, number][][] = [
    [['feet-cover', 1.777], ['gcc-dieline', 1.777]],
    [['gcc-poster-1', 0.8], ['feet-board', 1.777]],
    [['gcc-inside', 1.777], ['gcc-poster-2', 0.8]],
    [['basketball', 0.773], ['feet-moodboard', 1.777]],
    [['gcc-mockup', 1.751], ['feet-showcase', 1.777]],
  ];
  const fit = (ratio: number) => {
    let w = 0.86 * W;
    let h = w / ratio;
    if (h > 0.8 * H) {
      h = 0.8 * H;
      w = h * ratio;
    }
    return { w, h };
  };
  leaves.forEach((lf, i) => {
    const [front, back] = PRINTS[i % PRINTS.length];
    const f = fit(front[1]);
    const k = fit(back[1]);
    let right = W; // strips run from the spine (world x = W) outward to the left
    lf.segs.forEach((sg, n) => {
      const w = SEG[n] * W;
      sg.style.width = `${w}px`;
      const a = right - w;
      const faceF = sg.querySelector<HTMLElement>(':scope > .bk-lf--f')!;
      const faceB = sg.querySelector<HTMLElement>(':scope > .bk-lf--b')!;
      // Both prints sit in the middle of their page; the back face is mirrored, so it counts from the right
      const paint = (face: HTMLElement, file: string, box: { w: number; h: number }, x: number) => {
        face.style.backgroundImage = `url(/media/design/${file}.webp), ${n === 0 && face === faceF ? 'linear-gradient(270deg, rgba(60, 40, 20, 0.3), transparent 45%), ' : ''}var(--paper)`;
        face.style.backgroundSize = `${box.w}px ${box.h}px, ${n === 0 && face === faceF ? '100% 100%, ' : ''}100% 100%`;
        face.style.backgroundPosition = `${x}px ${(H - box.h) / 2}px, 0 0${n === 0 && face === faceF ? ', 0 0' : ''}`;
        face.style.backgroundRepeat = 'no-repeat';
      };
      paint(faceF, front[0], f, W / 2 - f.w / 2 - a);
      paint(faceB, back[0], k, right - W / 2 - k.w / 2);
      right = a;
    });
  });

  const spineBar = scene.querySelector<HTMLElement>('.bk-spinebar')!;
  spineBar.style.width = `${ZF}px`;

  // Camera: where it looks (world px), how it is turned, how close it is
  const sOpen = Math.min((0.92 * vw) / (2 * W), (0.95 * vh) / H) * (narrow ? 1.15 : 1);
  const cam = { fx: wallX, fy: Yw, fz: Zc, rx: 90, rz: 0, s: 1 };
  const book = { cover: 0, gap: 0 };
  const deg = Math.PI / 180;

  const drawLeaf = (lf: (typeof leaves)[number]) => {
    const e = lf.p <= 0 ? 0 : lf.p >= 1 ? 1 : lf.p * lf.p * (3 - 2 * lf.p);
    const a = 180 * e;
    const bend = 11 * Math.sin(Math.PI * e);
    lf.el.style.transform = `translate3d(${W}px, 0, ${lf.zp}px) rotateY(${a}deg) translate3d(0, 0, ${lf.z0 - lf.zp}px)`;
    lf.el.style.visibility = 'visible';
    let abs = a;
    lf.segs.forEach((sg, n) => {
      const rel = n === 0 ? 0 : -bend;
      abs += rel;
      sg.style.transform = `rotateY(${rel}deg)`;
      sg.style.setProperty('--s', (0.42 * Math.abs(Math.sin(abs * deg))).toFixed(3));
    });
  };

  const drawBook = () => {
    const th = 180 * book.cover;
    coverEl.style.transform = `translate3d(${W}px, 0, ${zpCover}px) rotateY(${th}deg) translate3d(${-W}px, 0, ${-zpCover}px)`;
    // The spine rounds out as the cover swings over
    const ex = -zpCover * Math.sin(th * deg);
    const ez = zpCover - zpCover * Math.cos(th * deg);
    const L = Math.hypot(ex, ez);
    spineBar.style.visibility = L < 0.5 ? 'hidden' : 'visible';
    spineBar.style.transform = `rotateY(${Math.atan2(-ez, ex) / deg}deg) scaleX(${L / ZF})`;
    scene.style.setProperty('--g', `${book.gap}px`);
    // Shut: nothing inside can be seen, so it is not drawn. Safari sorts these thin layers by
    // depth less exactly and showed the pages and films on top of the cover.
    scene.classList.toggle('is-shut', book.cover > 0.97);
  };

  const draw = () => {
    camEl.style.transform = `scale(${cam.s}) rotateX(${cam.rx}deg) rotateZ(${cam.rz}deg) translate3d(${-cam.fx}px, ${-cam.fy}px, ${-cam.fz}px)`;
  };

  let synced = false;
  const tl = gsap.timeline({
    onUpdate: () => {
      const p = tl.time();
      // Match the wall at the moment of the switch, including a filtered industry
      if (p < 0.02 && !synced) {
        fall.forEach((f) => f.el.classList.toggle('is-off', f.src.classList.contains('is-off')));
        synced = true;
      } else if (p >= 0.02) synced = false;
      draw();
      fall.forEach(drawTile);
      leaves.forEach(drawLeaf);
      drawBook();
      scene.classList.toggle('is-open', p > 0.78);
    },
  });

  // The films come loose, the lowest first, and fall into the book
  const byHeight = [...fall].sort((a, b) => a.sz - b.sz + (a.order - b.order) * 120);
  byHeight.forEach((f, i) => {
    tl.to(f, { u: 1, duration: 0.2, ease: 'none' }, 0.01 + (i / byHeight.length) * 0.25);
  });

  // The camera tips down with them, from the wall to the open book on the table
  tl.to(cam, { fx: W, fy: 0.5 * H, fz: 0, rx: narrow ? 44 : 40, rz: narrow ? -8 : -14, s: sOpen, duration: 0.4, ease: 'power2.inOut' }, 0.03);

  // A few pages turn over the pile, one after another
  leaves.forEach((lf, i) => {
    tl.to(lf, { p: 1, duration: 0.055, ease: 'sine.inOut' }, 0.47 + i * 0.016);
  });
  tl.to(book, { gap: GAP, duration: 0.025, ease: 'none' }, 0.5);

  // Then the cover closes over everything
  tl.to(book, { cover: 1, duration: 0.1, ease: 'power2.inOut' }, 0.56);
  tl.to(scene.querySelector('.bk-shadow'), { x: W, scaleX: 0.5, transformOrigin: '0% 50%', duration: 0.1, ease: 'power2.inOut' }, 0.56);
  tl.fromTo(scene.querySelector('.bk-contact'), { opacity: 0 }, { opacity: 1, duration: 0.07, ease: 'none' }, 0.62);

  // Up over the closed book, keeping a little angle so it reads as a real object
  const sEnd = narrow ? 0.86 : 1.06;
  tl.to(cam, { fx: 1.5 * W, fy: 0.5 * H + (narrow ? 0.02 : 0.035) * H, fz: ZF, rx: narrow ? 16 : 22, rz: narrow ? -4 : -7, s: sEnd, duration: 0.18, ease: 'power2.inOut' }, 0.6);

  const head = createWordReveal(scene.querySelector<HTMLElement>('.bk-head')!, { duration: 0.05, stagger: 0.01 });
  head.enter(tl, 0.74);
  tl.fromTo(scene.querySelectorAll('.bk-top > span, .bk-ask, .bk-needs li, .bk-index li'), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.04, stagger: 0.003, ease: 'power3.out' }, 0.745)
    .fromTo('.bk-wa', { scale: 0.86, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.045, ease: 'power3.out' }, 0.77);

  draw();
  fall.forEach(drawTile);
  leaves.forEach(drawLeaf);
  drawBook();
  tl.set({}, {}, BOOK_END);

  // ------------------------------------------------------------------ the telephone
  // The camera pulls back and slides the book to the left; a handset drops in on its coiled
  // cord at the right, rings once, and the number rolls in beside it.
  const Q = 1 - BOOK_SPLIT;
  const at = (q: number) => BOOK_SPLIT + q * Q;
  const call = { drop: 0, ring: 0 };
  const callEl = scene.querySelector<HTMLElement>('.bk-call')!;
  const canvas = scene.querySelector<HTMLCanvasElement>('.bk-phone')!;
  const hit = scene.querySelector<HTMLAnchorElement>('.bk-phone-hit')!;
  const shadow = scene.querySelector<HTMLElement>('.bk-phone-shadow')!;
  const rings = scene.querySelector<HTMLElement>('.bk-rings')!;
  let phone: import('../components/Telephone').Telephone | null = null;
  let loading = false;
  const phoneLayout = () =>
    isTall()
      ? { x: 0.77, y: 0.11, size: 0.25 }
      : // A squarer screen (a tablet on its side) leaves less room between the book and the telephone
        { x: window.innerWidth / window.innerHeight < 1.5 ? 0.865 : 0.83, y: 0.2, size: 0.42 };
  const placeExtras = () => {
    const b = phone?.box();
    if (!b) return;
    hit.style.transform = `translate(${b.x}px, ${b.y}px)`;
    hit.style.width = `${b.w}px`;
    hit.style.height = `${b.h}px`;
    const cx = b.x + b.w / 2;
    shadow.style.transform = `translate(${cx - b.w * 0.75 + window.innerWidth * 0.025}px, ${Math.min(window.innerHeight * 0.9, b.bottom + window.innerHeight * 0.1)}px)`;
    shadow.style.width = `${b.w * 1.5}px`;
    rings.style.transform = `translate(${cx}px, ${b.y + b.h * 0.72}px)`;
  };
  const syncPhone = () => {
    const t = master.time();
    const visible = t > at(0.05);
    if (t > bookAt(0.15) && !phone && !loading) {
      // Load the 3D while the films are still falling, in a quiet moment, so the scroll never stalls
      loading = true;
      const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
      // Some browsers block 3D, or take it away when memory is short: then a picture of it hangs there
      const usePicture = () =>
        import('../components/TelephonePicture').then(({ createTelephonePicture }) => {
          phone?.set({ drop: 0, ring: 0, visible: false });
          phone = createTelephonePicture(canvas, phoneLayout, placeExtras);
          syncPhone();
        });
      canvas.addEventListener('webglcontextlost', usePicture, { once: true });
      import('../components/Telephone')
        .then(
          ({ createTelephone }) =>
            new Promise<void>((done, fail) =>
              idle(() => {
                try {
                  phone = createTelephone(canvas, phoneLayout, placeExtras);
                  syncPhone();
                  done();
                } catch (e) {
                  fail(e);
                }
              })
            )
        )
        .catch(usePicture);
    }
    const ring = Math.max(call.ring, t > at(0.62) ? ringLoop() : 0);
    phone?.set({ drop: call.drop, ring, visible });
    shadow.style.opacity = String(0.55 * call.drop);
    rings.style.setProperty('--ring', ring.toFixed(3));
    scene.classList.toggle('is-call', t > at(0.45));
  };
  // Once the number is up, the telephone keeps ringing: a burst of about a second and a half,
  // then a quiet pause, like a real phone. It goes quiet while the visitor points at it.
  const RING_ON = 1.5;
  const RING_EVERY = 4;
  let pointing = false;
  const ringLoop = () => {
    if (pointing) return 0;
    const s = (performance.now() / 1000) % RING_EVERY;
    if (s > RING_ON) return 0;
    return Math.min(1, s / 0.12, (RING_ON - s) / 0.25);
  };
  // The scroll only redraws when it moves, so the ringing needs its own clock while the call is up
  gsap.ticker.add(() => {
    if (scene.classList.contains('is-call') && scene.style.visibility !== 'hidden') syncPhone();
  });
  [hit, callEl].forEach((el) => {
    el.addEventListener('mouseenter', () => (pointing = true));
    el.addEventListener('mouseleave', () => (pointing = false));
  });
  hit.addEventListener('mouseenter', () => phone?.hover(true));
  hit.addEventListener('mouseleave', () => phone?.hover(false));
  const num = callEl.querySelector<HTMLElement>('.bk-call__num')!;
  num.addEventListener('mouseenter', () => phone?.hover(true));
  num.addEventListener('mouseleave', () => phone?.hover(false));

  const master = gsap.timeline({
    onUpdate: () => {
      draw();
      syncPhone();
    },
  });
  master.add(tl.timeScale(BOOK_END / BOOK_SPLIT), 0);

  // Pull back, book to the left (on phones: book down, telephone above)
  const pulled = (() => {
    const s2 = sEnd * (narrow ? 1 : vw / vh > 1.7 ? 0.8 : 0.7);
    const rx = narrow ? 16 : 22;
    const fyEnd = 0.5 * H + (narrow ? 0.02 : 0.035) * H;
    return {
      fx: 1.5 * W + (narrow ? 0 : (0.19 * vw) / s2),
      fy: fyEnd - (narrow ? (0.2 * vh) / (s2 * Math.cos((rx * Math.PI) / 180)) : 0),
      s: s2,
    };
  })();
  master.to(cam, { ...pulled, duration: 0.36 * Q, ease: 'power2.inOut' }, at(0));
  master.to(call, { drop: 1, duration: 0.36 * Q, ease: 'power2.out' }, at(0.08));
  master.to(call, { ring: 1, duration: 0.04 * Q, ease: 'power1.out' }, at(0.38));
  master.to(call, { ring: 0, duration: 0.2 * Q, ease: 'power1.in' }, at(0.48));
  createWordReveal(callEl.querySelector<HTMLElement>('.bk-call__head')!, { duration: 0.09 * Q, stagger: 0.018 * Q }).enter(master, at(0.32));
  master
    .fromTo(num.querySelectorAll('b'), { yPercent: 110 }, { yPercent: 0, duration: 0.1 * Q, stagger: 0.01 * Q, ease: 'power3.out' }, at(0.42))
    .fromTo(num, { '--line': 0 }, { '--line': 1, duration: 0.14 * Q, ease: 'power2.inOut' }, at(0.54))
    .fromTo(callEl.querySelector('.bk-call__note'), { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.08 * Q, ease: 'power3.out' }, at(0.6));
  master.set({}, {}, 1);

  return [
    {
      id: 'scene-book',
      el: scene,
      length: BOOK_SCREENS + CALL_SCREENS,
      timeline: master,
      hold: [at(0.9), bookAt(0.82), bookAt(0.46)],
      navDark: () => false,
    },
  ];
}
