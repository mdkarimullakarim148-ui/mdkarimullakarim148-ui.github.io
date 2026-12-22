import { getLenis } from '../lib/scroll';

let playerEl: HTMLElement | null = null;
let videoEl: HTMLVideoElement | null = null;
let captionEl: HTMLElement | null = null;
let instaEl: HTMLAnchorElement | null = null;
let lastFocusedEl: HTMLElement | null = null;

function ensurePlayer(): HTMLElement {
  if (playerEl) return playerEl;

  const modal = document.createElement('div');
  modal.className = 'fs-player';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Fullscreen video player');

  modal.innerHTML = `
    <button class="fs-player__close glass" type="button" aria-label="Close video player">&times;</button>
    <div class="fs-player__frame">
      <video class="fs-player__video" controls playsinline></video>
      <div class="fs-player__bar">
        <div class="fs-player__caption glass"></div>
        <a class="fs-player__insta glass" target="_blank" rel="noopener" hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" /></svg>
          Watch on Instagram
        </a>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  videoEl = modal.querySelector<HTMLVideoElement>('.fs-player__video');
  captionEl = modal.querySelector<HTMLElement>('.fs-player__caption');
  instaEl = modal.querySelector<HTMLAnchorElement>('.fs-player__insta');
  // Leaving for Instagram: stop the film here, it plays there
  instaEl?.addEventListener('click', () => videoEl?.pause());
  const closeBtn = modal.querySelector<HTMLButtonElement>('.fs-player__close');

  closeBtn?.addEventListener('click', closeFullscreenPlayer);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeFullscreenPlayer();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && playerEl?.classList.contains('is-open')) {
      closeFullscreenPlayer();
    }
  });

  playerEl = modal;
  return modal;
}

export function openFullscreenPlayer(id: string, label: string, triggerEl?: HTMLElement, instagram?: string): void {
  const modal = ensurePlayer();
  lastFocusedEl = triggerEl ?? (document.activeElement as HTMLElement | null);

  // Wide and tall films both show whole: the frame takes the shape of the poster
  const poster = new Image();
  poster.onload = () => modal.style.setProperty('--shape', String(poster.naturalWidth / poster.naturalHeight));
  poster.src = `/media/${id}.jpg`;

  if (videoEl) {
    videoEl.poster = `/media/${id}.jpg`;
    videoEl.src = `/media/${id}-full.mp4`;
    videoEl.muted = false;
    videoEl.currentTime = 0;
    videoEl.play().catch(() => {
      /* user can press play via controls if blocked */
    });
  }

  if (captionEl) {
    captionEl.textContent = label;
  }
  if (instaEl) {
    instaEl.hidden = !instagram;
    if (instagram) instaEl.href = instagram;
    else instaEl.removeAttribute('href');
  }

  modal.classList.add('is-open');
  try {
    getLenis().stop();
  } catch {
    /* ignore if lenis not ready */
  }
  document.documentElement.style.overflow = 'hidden';

  const closeBtn = modal.querySelector<HTMLButtonElement>('.fs-player__close');
  closeBtn?.focus();
}

export function closeFullscreenPlayer(): void {
  if (!playerEl || !playerEl.classList.contains('is-open')) return;

  playerEl.classList.remove('is-open');
  if (videoEl) {
    videoEl.pause();
    videoEl.removeAttribute('src');
    videoEl.load();
  }

  document.documentElement.style.overflow = '';
  try {
    getLenis().start();
  } catch {
    /* ignore */
  }

  if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
    lastFocusedEl.focus();
  }
  lastFocusedEl = null;
}
