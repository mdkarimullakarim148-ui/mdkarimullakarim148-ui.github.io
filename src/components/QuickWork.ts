import { getLenis } from '../lib/scroll';
import { openFullscreenPlayer } from './FullscreenPlayer';
import { openDesignViewer } from './DesignViewer';

/**
 * Selected work, for visitors in a hurry: the best films and design work in one grid with filters, opened from
 * "See work" on the first screen and from Work in the navigation. The scroll story stays as it is
 * behind it.
 */

type Kind = 'property' | 'brand' | 'event' | 'motion' | 'branding' | 'graphics';

interface Project {
  id: string;
  client: string;
  what: string;
  kinds: Kind[];
  loop?: boolean;
  /** Design work: the pictures to look through, the first one is the cover. No film. */
  images?: string[];
}

const FILTERS: [Kind | 'all', string][] = [
  ['all', 'All'],
  ['property', 'Real estate'],
  ['branding', 'Branding'],
  ['graphics', 'Graphics'],
  ['brand', 'Brand films'],
  ['event', 'Events'],
  ['motion', 'Motion graphics'],
];

const PROJECTS: Project[] = [
  { id: 'bluebay', client: 'Vizag Property Finder', what: 'Blue Bay Beach Corridor, drone film', kinds: ['property', 'motion'], loop: true },
  {
    id: '1feet',
    client: '1Feet',
    what: 'Brand identity for a property platform',
    kinds: ['branding'],
    images: ['brand-1feet.jpg', 'design/feet-cover.webp', 'design/feet-board.webp', 'design/feet-moodboard.webp', 'design/feet-showcase.webp'],
  },
  { id: 'chro', client: 'CHRO Properties', what: 'Land explainer with motion graphics', kinds: ['property', 'motion'], loop: true },
  {
    id: 'girijan',
    client: 'Girijan',
    what: 'Aloe vera soap, packaging and posters',
    kinds: ['branding', 'graphics'],
    images: ['design/gcc-poster-2.webp', 'design/gcc-mockup.webp', 'design/gcc-dieline.webp', 'design/gcc-poster-1.webp'],
  },
  { id: 'r-abhiram', client: 'Ralla', what: 'Abhiram’s story, customer film', kinds: ['brand'], loop: true },
  { id: 'fomo1', client: 'FOMO Icepops', what: 'Reel, how did we end up here', kinds: ['brand'], loop: true },
  {
    id: 'gz-posters',
    client: 'Ground Zero',
    what: 'Event posters for a founders’ community',
    kinds: ['graphics'],
    images: ['Dbx5zM7gV2q', 'Det1H_4n6Wq', 'DXv58p3CZ51', 'DWLSZyxgcJ9', 'DW7qV3pAQOB', 'DTUdm2ykkoO', 'DXKOZjcgfQz', 'DVsVcptD0wP'].map((n) => `gz/${n}.webp`),
  },
  { id: 'vpf', client: 'Vizag Property Finder', what: 'Avenue Plantation reel', kinds: ['property'], loop: true },
  {
    id: 'ralla-posts',
    client: 'Ralla',
    what: 'Social media posts and posters',
    kinds: ['graphics'],
    images: ['ralla-c5.webp', 'ralla-c2.webp', 'ralla-c1.webp', 'ralla-c3.webp', 'ralla-c4.webp'],
  },
  { id: 'hyse', client: 'HySe Cafe', what: 'Cafe reel', kinds: ['brand'], loop: true },
  {
    id: 'no-excuses',
    client: 'No Excuses',
    what: 'Basketball poster design',
    kinds: ['graphics'],
    images: ['design/basketball.webp'],
  },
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
              <button type="button" class="qw__card" data-film="${p.id}" aria-label="${p.images ? 'View' : 'Play'} ${p.client}, ${p.what}">
                <span class="qw__media">
                  <img src="/media/${p.images ? p.images[0] : `${p.id}.jpg`}" alt="" loading="lazy" decoding="async" />
                  ${p.loop ? `<video muted playsinline loop preload="none" data-src="/media/${p.id}-loop.mp4"></video>` : ''}
                  ${p.images ? '' : '<i class="qw__play" aria-hidden="true"></i>'}
                </span>
                <span class="qw__client">${p.client}</span>
                <span class="qw__what">${p.what}${p.images && p.images.length > 1 ? `, ${p.images.length} pictures` : ''}</span>
              </button>
            </li>`
          ).join('')}
        </ul>
        <p class="qw__more">Or close this and scroll through the full story, with every film and design.</p>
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
    const label = `${p.client}, ${p.what}`;
    card.addEventListener('click', () => (p.images ? openDesignViewer(p.images, label, card) : openFullscreenPlayer(p.id, label, card)));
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
    if (document.querySelector('.fs-player.is-open, .dv.is-open')) return; // the film or picture closes first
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
