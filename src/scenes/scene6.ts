import gsap from 'gsap';
import { createPhone } from '../components/Phone';
import type { SceneConfig } from '../lib/scroll';
import { createWordReveal } from '../lib/wordReveal';
import { isTall } from '../lib/layout';

/**
 * Scene 6: real estate. The phone from scene 5 flies away down the road of a land layout plan.
 * The camera follows, every property film stands on its own plot, and we arrive at the same phone.
 */
const FILMS = [
  { id: 'greenfields', label: 'Vizag Property Finder, Green Fields' },
  { id: 'vaibhav', label: 'Vizag Property Finder, Vaibhav Residency' },
  { id: 'peram', label: 'Vizag Property Finder, Peram layout' },
  { id: 'vmrda', label: 'Vizag Property Finder, VMRDA plots' },
  { id: 'highway', label: 'Vizag Property Finder, highway flats' },
  { id: 'chro', label: 'CHRO Properties' },
  { id: 'royalcity', label: 'Vizag Property Finder, Royal City' },
  { id: 'flats', label: 'Vizag Property Finder, 3 BHK flats' },
  { id: 'vpf', label: 'Vizag Property Finder, Avenue Plantation' },
];
const VPF_LOGO = '/media/vpf-logo.webp';

/** Also the phone at the end of scene 5 */
export const LAST_FILM = { id: 'subhakari', label: 'Vizag Property Finder, Subhakari flats' };

/** Where the last phone comes to rest (screen px): the wide film picks it up from here */
export const lastPhone = { height: 0, middle: 0 };

/** One 1200 x 560 piece of the plan: road, four plots, side lanes. It repeats along the road. */
export function planTile(): string {
  const greens = ['#dcefd2', '#cfe8c4', '#e6f3dc', '#d5ecd0', '#e0eed0', '#cbe6cb'];
  // The colour comes from where the plot is in its 280 px row, so both halves of the tile match
  const plot = (x: number, y: number, w: number, h: number) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${greens[(Math.round(x / 7) + Math.round((y % 280) / 93)) % 6]}" stroke="#17368c" stroke-opacity=".55" stroke-width="1.6"/>`;
  const tree = (x: number, y: number, r: number) =>
    `<circle cx="${x + 2}" cy="${y + 2}" r="${r}" fill="#17368c" opacity=".12"/><circle cx="${x}" cy="${y}" r="${r}" fill="#8cc48a"/><circle cx="${x - r * 0.25}" cy="${y - r * 0.25}" r="${r * 0.55}" fill="#a9d8a2"/>`;
  const side = (dir: 1 | -1) => {
    const at = (from: number, to: number) => (dir === 1 ? 600 + from : 600 - to);
    let s = '';
    for (const y of [6, 286]) s += plot(at(60, 270), y, 210, 268);
    for (const y of [6, 99, 192, 286, 379, 472]) {
      s += plot(at(312, 432), y, 120, 85);
      s += plot(at(438, 560), y, 122, 85);
    }
    for (let y = 20; y < 560; y += 70) s += tree(600 + dir * 50, y, 7); // every 70, so the plan repeats every 280
    return s;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 560" width="1200" height="560">
    <rect width="1200" height="560" fill="#f3f7f0"/>
    <rect x="560" width="80" height="560" fill="#c9d1de"/>
    <path d="M600 0V560" stroke="#fff" stroke-width="4" stroke-dasharray="36 34"/>
    <path d="M${600 - 291} 0V560M${600 + 291} 0V560" stroke="#d9dfe9" stroke-width="34"/>
    ${side(-1)}${side(1)}</svg>`;
}

export function renderScene6(container: HTMLElement): void {
  container.insertAdjacentHTML(
    'beforeend',
    `
    <section class="scene scene-6" id="scene-6" aria-label="Real estate films">
      <div class="s6-view s6-view--ground" aria-hidden="true"><div class="s6-world"><div class="s6-plan"></div></div></div>
      <div class="s6-fog" aria-hidden="true"></div>
      <h2 class="s6-title"><span class="s6-title__big">REAL ESTATE</span> <span class="s6-title__small">films</span></h2>
      <div class="s6-view s6-view--phones"><div class="s6-world"></div></div>
      <div class="s6-coin"><img src="${VPF_LOGO}" alt="Vizag Property Finder logo" width="640" height="640" /></div>
      <p class="s6-role glass">My role: <strong>video editing</strong></p>
    </section>
    `
  );
  const scene = container.querySelector<HTMLElement>('#scene-6')!;
  scene.querySelector<HTMLElement>('.s6-plan')!.style.backgroundImage =
    `url("data:image/svg+xml,${encodeURIComponent(planTile())}")`;
  const world = scene.querySelector('.s6-view--phones .s6-world')!;
  [...FILMS, LAST_FILM].forEach((film, i) => {
    const slot = document.createElement('div');
    slot.className = 's6-slot';
    slot.innerHTML = '<div class="s6-plot" aria-hidden="true"></div>';
    const phone = createPhone({ ...film, shadowColor: 'rgba(23, 54, 140, 0.3)' });
    if (i === FILMS.length) phone.querySelector('video')!.dataset.twin = film.id;
    slot.append(phone);
    if (i < FILMS.length && film.label.startsWith('Vizag Property Finder')) {
      // On the corner nearest the road, so it is never cut off by the edge of the screen
      slot.insertAdjacentHTML('beforeend', `<img class="s6-badge s6-badge--${i % 2 ? 'left' : 'right'}" src="${VPF_LOGO}" alt="" />`);
    }
    world.append(slot);
  });
}

export function initScene6(): SceneConfig[] {
  const scene = document.querySelector<HTMLElement>('#scene-6')!;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.classList.add('is-static');
    return [];
  }
  const $ = (s: string) => scene.querySelector<HTMLElement>(s)!;
  const mobile = isTall();
  const world = scene.querySelector<HTMLElement>('.s6-view--phones .s6-world')!;
  const plan = $('.s6-plan');
  const slots = Array.from(scene.querySelectorAll<HTMLElement>('.s6-slot'));
  const hero = slots[slots.length - 1];
  // Same film as the last phone of the "i create" slide: keep the two on one frame across the cut
  hero.querySelector<HTMLVideoElement>('video')?.setAttribute('data-twin', LAST_FILM.id);

  // --- Measurements. One plan row is one plot; phones stand in the plots beside the road ---
  const vh = scene.offsetHeight;
  const ph = hero.offsetHeight;
  const pw = hero.offsetWidth;
  const depthOfField = vh * 1.2; // CSS perspective
  const eye = vh * 0.4; // horizon
  const ground = vh * (mobile ? 0.84 : 0.9);
  const x = pw * (mobile ? 0.66 : 1.24);
  const unit = x / 165; // plan pixels to screen pixels
  const gap = 280 * unit * (mobile ? 2 : 1);
  const far = (FILMS.length + 1.7) * gap;
  scene.querySelectorAll<HTMLElement>('.s6-view').forEach((v) => {
    v.style.perspective = `${depthOfField}px`;
    v.style.perspectiveOrigin = `50% ${eye}px`;
  });
  // The ground does not travel with the camera: it is a strip that stops short of the viewer and
  // slides by less than one repeat of the plan, then steps back. It looks the same as an endless
  // road, but nothing ever reaches the camera, which on big screens made the browser draw a
  // gigantic surface and run out of graphics memory (parts of the page went white, videos black).
  const period = 280 * unit; // the plan repeats every 280 plan px
  const nearZ = depthOfField * (mobile ? 0.36 : 0.3) + period; // nearest the strip ever comes
  const farZ = -depthOfField * 4.5;
  const planLength = nearZ - period - farZ;
  // The road is a very long surface. On a phone it is laid out at half size and scaled up, a
  // quarter of the memory for a drawing this soft.
  const shrink = mobile ? 2 : 1;
  plan.style.height = `${planLength / unit / shrink}px`;
  plan.style.width = `${1200 / shrink}px`;
  plan.style.marginLeft = `${-600 / shrink}px`;
  plan.style.backgroundSize = `${1200 / shrink}px ${560 / shrink}px`;
  const slideGround = () => {
    // Where the plan would be if it travelled with the camera, folded into one repeat
    const phase = ((((depthOfField + view.cam - (nearZ - period)) % period) + period) % period);
    plan.style.transform = `translate3d(0,${ground}px,${(farZ + phase).toFixed(1)}px) rotateX(90deg) scale(${unit * shrink})`;
  };

  // --- The hero starts exactly where the "i create" slide left its phone ---
  const before = document.querySelector<HTMLElement>('.s3-end')!;
  const zoom = before.offsetHeight / ph;
  const startZ = depthOfField * (1 - 1 / zoom);
  const startY = eye + (before.offsetTop + before.offsetHeight / 2 - eye) / zoom - ph / 2;

  const view = { cam: 0, z: startZ, y: startY };
  const clamp = gsap.utils.clamp(0, 1);
  const place = () => {
    world.style.transform = `translateZ(${view.cam.toFixed(1)}px)`;
    slideGround();
    slots.forEach((slot, i) => {
      const isHero = slot === hero;
      const side = i % 2 ? 1 : -1;
      const z = isHero ? view.z : -(i + 1) * gap;
      const depth = z + view.cam;
      const arrive = isHero ? 1 : clamp((depth + gap * 7) / (gap * 2));
      const leave = isHero ? 1 : clamp((depthOfField * 0.72 - depth) / (depthOfField * 0.24));
      const alpha = Math.min(arrive, leave);
      slot.style.visibility = alpha > 0.01 ? 'inherit' : 'hidden';
      slot.style.opacity = alpha > 0.99 ? '1' : alpha.toFixed(3);
      const size = 0.55 + 0.45 * arrive;
      slot.style.transform = isHero
        ? `translate3d(0,${view.y.toFixed(1)}px,${z.toFixed(1)}px)`
        : `translate3d(${side * x}px,${(ground - ph).toFixed(1)}px,${z.toFixed(1)}px) rotateY(${-side * (mobile ? 14 : 20)}deg) scale(${size.toFixed(3)})`;
    });
  };
  place();

  // --- Timeline ---
  const tl = gsap.timeline();
  const update = { onUpdate: place };
  const title = $('.s6-title');
  const end = far + depthOfField * 0.16;

  tl.to(view, { z: -far, duration: 0.24, ease: 'power2.inOut', ...update }, 0)
    .to(view, { y: ground - ph, duration: 0.2, ease: 'power2.inOut', ...update }, 0.02)
    .fromTo([$('.s6-view--ground'), $('.s6-fog')], { opacity: 0 }, { opacity: 1, duration: 0.1, ease: 'power1.out' }, 0.02)
    .to(view, { cam: end, duration: 0.8, ease: 'sine.inOut', ...update }, 0.12);

  createWordReveal($('.s6-title__big'), { byChars: true, duration: 0.05, stagger: 0.007 }).enter(tl, 0.07);
  createWordReveal($('.s6-title__small'), { byChars: true, duration: 0.05, stagger: 0.008 }).enter(tl, 0.15);
  tl.to(title, { scale: mobile ? 0.62 : 0.5, y: mobile ? '-3lvh' : '-5lvh', duration: 0.18, ease: 'power2.inOut' }, 0.3);

  // The client's logo rolls in along the ground like a coin and stops beside the last phone
  const coin = $('.s6-coin');
  const near = depthOfField / (depthOfField - (end - far)); // how much bigger the last phone ends up
  lastPhone.height = ph * near;
  lastPhone.middle = eye + (ground - ph / 2 - eye) * near;
  const size = mobile ? pw * 0.58 : vh * 0.36;
  const stop = mobile ? Math.max(10, scene.offsetWidth / 2 - (pw * near) / 2 - size * 0.42) : scene.offsetWidth / 2 - (pw * near) / 2 - size * 1.2;
  const base = eye + (ground - eye) * near - (mobile ? ph * 0.2 : ph * 0.05);
  gsap.set(coin, { width: size, height: size, top: base - size, left: 0 });
  const roll = { x: -size * 1.4 };
  const turn = () => {
    coin.style.transform = `translateX(${roll.x.toFixed(1)}px)`;
    (coin.firstElementChild as HTMLElement).style.transform = `rotate(${(((roll.x - stop) / (size / 2)) * 57.2958).toFixed(2)}deg)`;
  };
  turn();
  tl.to(roll, { x: stop, duration: 0.15, ease: 'power3.out', onUpdate: turn }, 0.765);

  // Glass sits outside every faded group, so it always has a picture behind it
  const role = $('.s6-role');
  tl.fromTo(role, { y: '22lvh' }, { y: 0, duration: 0.08, ease: 'power3.out' }, 0.2);
  // When the last phone comes close it would cover the film, so the label steps aside: to the
  // right of the phone, level with the logo on the left. Where there is no room, it fades away.
  const W = scene.offsetWidth;
  const room = W / 2 - (pw * near) / 2;
  if (room > role.offsetWidth + 40) {
    const dx = (pw * near) / 4 + W / 4;
    const dy = base - size / 2 - (role.offsetTop + role.offsetHeight / 2);
    tl.to(role, { x: dx, y: dy, duration: 0.12, ease: 'power2.inOut' }, 0.7);
  } else {
    tl.to(role, { opacity: 0, y: '6lvh', duration: 0.06, ease: 'power2.in' }, 0.72);
  }

  return [{ id: 'scene-6', el: scene, length: 5.6, timeline: tl, hold: [0.26, 0.93], navDark: () => true }];
}
