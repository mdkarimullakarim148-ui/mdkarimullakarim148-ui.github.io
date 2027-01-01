import { getLenis } from '../lib/scroll';

/**
 * Full-screen viewer for design work: one picture at a time, swiped or stepped through.
 * It opens on top of whatever was there, Selected work or the page itself, which stays where it was.
 */
let el: HTMLElement | null = null;
let opener: HTMLElement | null = null;
let count = 0;

const $ = <T extends HTMLElement>(s: string) => el!.querySelector<T>(s)!;

function build(): HTMLElement {
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div class="dv" role="dialog" aria-modal="true" aria-label="Design work" data-lenis-prevent hidden>
      <div class="dv__track" tabindex="-1"></div>
      <p class="dv__caption"><b></b><span aria-live="polite"></span></p>
      <button type="button" class="dv__step dv__step--prev glass" aria-label="Previous picture"></button>
      <button type="button" class="dv__step dv__step--next glass" aria-label="Next picture"></button>
      <button type="button" class="dv__close glass" aria-label="Close picture">&times;</button>
    </div>`
  );
  el = document.querySelector<HTMLElement>('.dv')!;
  const track = $('.dv__track');
  $('.dv__close').addEventListener('click', close);
  $('.dv__step--prev').addEventListener('click', () => step(-1));
  $('.dv__step--next').addEventListener('click', () => step(1));
  track.addEventListener('scroll', label, { passive: true });
  track.addEventListener('click', (e) => {
    if (!(e.target instanceof HTMLImageElement)) close();
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Escape') {
      e.stopPropagation(); // leaves Selected work open behind it
      close();
    } else if (e.key === 'Tab') {
      const all = Array.from(el!.querySelectorAll<HTMLButtonElement>('button')).filter((b) => !b.hidden && !b.disabled);
      const i = all.indexOf(document.activeElement as HTMLButtonElement);
      e.preventDefault();
      all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    }
  });
  return el;
}

const at = () => {
  const track = $('.dv__track');
  return Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
};

function step(by: number): void {
  const track = $('.dv__track');
  const to = Math.min(count - 1, Math.max(0, at() + by));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  track.scrollTo({ left: to * track.clientWidth, behavior: calm ? 'auto' : 'smooth' });
}

function label(): void {
  const i = at();
  $('.dv__caption span').textContent = count > 1 ? `${i + 1} of ${count}` : '';
  $<HTMLButtonElement>('.dv__step--prev').disabled = i === 0;
  $<HTMLButtonElement>('.dv__step--next').disabled = i === count - 1;
}

export function openDesignViewer(images: string[], title: string, from?: HTMLElement, start = 0): void {
  el ??= build();
  opener = from ?? null;
  count = images.length;
  $('.dv__caption b').textContent = title;
  $('.dv__track').innerHTML = images
    .map((src, i) => `<figure class="dv__slide"><img src="/media/${src}" alt="${title}${count > 1 ? `, picture ${i + 1}` : ''}" decoding="async" /></figure>`)
    .join('');
  el.classList.toggle('is-single', count === 1);
  el.hidden = false;
  $('.dv__track').scrollLeft = start * $('.dv__track').clientWidth;
  getLenis().stop();
  label();
  requestAnimationFrame(() => {
    el!.classList.add('is-open');
    $('.dv__close').focus({ preventScroll: true });
  });
}

function close(): void {
  if (!el || !el.classList.contains('is-open')) return;
  el.classList.remove('is-open');
  // Selected work keeps the page still itself while it is open
  if (!document.documentElement.classList.contains('qw-open')) getLenis().start();
  window.setTimeout(() => {
    if (el!.classList.contains('is-open')) return;
    el!.hidden = true;
    $('.dv__track').innerHTML = ''; // lets go of the pictures
  }, 300);
  opener?.focus({ preventScroll: true });
}
