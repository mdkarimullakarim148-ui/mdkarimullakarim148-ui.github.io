import { getLenis } from '../lib/scroll';
import { openFullscreenPlayer } from './FullscreenPlayer';

/**
 * Selected work, for visitors in a hurry: the best films in one grid with filters, opened from
 * "See work" on the first screen and from Work in the navigation. The scroll story stays as it is
 * behind it.
 */

type Kind = 'property' | 'brand' | 'event' | 'motion';

interface Project {
  id: string;
  client: string;
  what: string;
  kinds: Kind[];
  loop: boolean;
}

const FILTERS: [Kind | 'all', string][] = [
  ['all', 'All'],
  ['property', 'Real estate'],
  ['brand', 'Brand films'],
  ['event', 'Events'],
  ['motion', 'Motion graphics'],
];

const PROJECTS: Project[] = [
  { id: 'bluebay', client: 'Vizag Property Finder', what: 'Blue Bay Beach Corridor, drone film', kinds: ['property', 'motion'], loop: true },
  { id: 'chro', client: 'CHRO Properties', what: 'Land explainer with motion graphics', kinds: ['property', 'motion'], loop: true },
  { id: 'r-abhiram', client: 'Ralla', what: 'Abhiram’s story, customer film', kinds: ['brand'], loop: true },
  { id: 'fomo1', client: 'FOMO Icepops', what: 'Reel, how did we end up here', kinds: ['brand'], loop: true },
  { id: 'vpf', client: 'Vizag Property Finder', what: 'Avenue Plantation reel', kinds: ['property'], loop: true },
  { id: 'krissm', client: 'Krissm', what: 'Logo tracked on a drone shot', kinds: ['motion'], loop: false },
  { id: 'hyse', client: 'HySe Cafe', what: 'Cafe reel', kinds: ['brand'], loop: true },
  { id: 'c-books', client: 'Ground Zero', what: 'Founders Books & Brew', kinds: ['event'], loop: true },
  { id: 'groundzero', client: 'Ground Zero', what: 'Founders’ cleanup drive', kinds: ['event'], loop: true },
];

let panel: HTMLElement | null = null;
let opener: HTMLElement | null = null;

function build(): HTMLElement {
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div class="qw" role="dialog" aria-modal="true" aria-labelledby="qw-title" data-lenis-prevent hidden>
      <div class="qw__inner">
        <header class="qw__head">
          <h2 class="qw__title" id="qw-title">Selected work</h2>
          <button type="button" class="qw__close glass" aria-label="Close selected work">Close</button>
        </header>
        <div class="qw__filters" role="group" aria-label="Filter by type">
          ${FILTERS.map(([k, label], i) => `<button type="button" class="qw__filter" data-kind="${k}" aria-pressed="${i === 0}">${label}</button>`).join('')}
        </div>
        <ul class="qw__grid">
          ${PROJECTS.map(
            (p) => `<li class="qw__item" data-kinds="${p.kinds.join(' ')}">
              <button type="button" class="qw__card" data-film="${p.id}" aria-label="Play ${p.client}, ${p.what}">
                <span class="qw__media">
                  <img src="/media/${p.id}.jpg" alt="" loading="lazy" decoding="async" />
                  ${p.loop ? `<video muted playsinline loop preload="none" data-src="/media/${p.id}-loop.mp4"></video>` : ''}
                  <i class="qw__play" aria-hidden="true"></i>
                </span>
                <span class="qw__client">${p.client}</span>
                <span class="qw__what">${p.what}</span>
              </button>
            </li>`
          ).join('')}
        </ul>
        <p class="qw__more">Or close this and scroll through the full story, with every film.</p>
      </div>
    </div>`
  );
  const el = document.querySelector<HTMLElement>('.qw')!;

  el.querySelector('.qw__close')!.addEventListener('click', closeQuickWork);
  el.addEventListener('click', (e) => {
    if (e.target === el) closeQuickWork();
  });

  const filters = Array.from(el.querySelectorAll<HTMLButtonElement>('.qw__filter'));
  const items = Array.from(el.querySelectorAll<HTMLElement>('.qw__item'));
  filters.forEach((f) =>
    f.addEventListener('click', () => {
      const kind = f.dataset.kind!;
      filters.forEach((o) => o.setAttribute('aria-pressed', String(o === f)));
      items.forEach((it) => (it.hidden = kind !== 'all' && !it.dataset.kinds!.split(' ').includes(kind)));
    })
  );

  el.querySelectorAll<HTMLButtonElement>('.qw__card').forEach((card) => {
    const p = PROJECTS.find((x) => x.id === card.dataset.film)!;
    card.addEventListener('click', () => openFullscreenPlayer(p.id, `${p.client}, ${p.what}`, card));
    const video = card.querySelector('video');
    if (!video || !window.matchMedia('(hover: hover)').matches) return;
    const play = () => {
      if (video.dataset.src) {
        video.src = video.dataset.src;
        delete video.dataset.src;
      }
      video.currentTime = 0;
      video.play().catch(() => {});
      card.classList.add('is-playing');
    };
    const stop = () => {
      video.pause();
      card.classList.remove('is-playing');
    };
    card.addEventListener('mouseenter', play);
    card.addEventListener('focus', play);
    card.addEventListener('mouseleave', stop);
    card.addEventListener('blur', stop);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || el.hidden) return;
    if (document.querySelector('.fs-player.is-open')) return; // the film closes first
    closeQuickWork();
  });
  // Keep the keyboard inside the panel while it is open
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focusable = Array.from(el.querySelectorAll<HTMLElement>('button')).filter((b) => !b.closest('[hidden]'));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
  return el;
}

export function openQuickWork(from?: HTMLElement): void {
  panel ??= build();
  opener = from ?? (document.activeElement as HTMLElement | null);
  panel.hidden = false;
  document.documentElement.classList.add('qw-open');
  getLenis().stop();
  requestAnimationFrame(() => {
    panel!.classList.add('is-open');
    panel!.querySelector<HTMLElement>('.qw__close')!.focus({ preventScroll: true });
  });
}

export function closeQuickWork(): void {
  if (!panel || panel.hidden) return;
  panel.classList.remove('is-open');
  panel.querySelectorAll('video').forEach((v) => v.pause());
  document.documentElement.classList.remove('qw-open');
  getLenis().start();
  window.setTimeout(() => {
    if (!panel!.classList.contains('is-open')) panel!.hidden = true;
  }, 350);
  opener?.focus({ preventScroll: true });
}
