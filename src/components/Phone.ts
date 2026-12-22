import { openFullscreenPlayer } from './FullscreenPlayer';

export interface PhoneOptions {
  /** Media id, e.g. 'hyse', 'vpf', 'dussehra', 'founder' */
  id: string;
  /** Accessible label & caption in fullscreen player */
  label: string;
  /** Soft shadow color (CSS color) */
  shadowColor?: string;
  /** Extra CSS class on the outer wrapper */
  className?: string;
  /** Use poster image only instead of video loop */
  posterOnly?: boolean;
  /** The film's post on Instagram, linked from the fullscreen player */
  instagram?: string;
}

export function createPhone(options: PhoneOptions): HTMLElement {
  const { id, label, shadowColor = 'rgba(23, 54, 140, 0.35)', className = '', posterOnly = false, instagram } =
    options;

  const wrap = document.createElement('div');
  wrap.className = `phone-wrap ${className}`.trim();
  wrap.style.setProperty('--phone-shadow', shadowColor);
  wrap.setAttribute('role', 'button');
  wrap.setAttribute('tabindex', '0');
  wrap.setAttribute('aria-label', `Play ${label} video`);

  const mediaHtml = posterOnly
    ? `<img src="/media/${id}.jpg" alt="${label}" loading="lazy" />`
    : `<video
        class="lazy-video"
        data-phone-video="true"
        muted
        playsinline
        loop
        preload="none"
        poster="/media/${id}.jpg"
      >
        <source data-src="/media/${id}-loop.mp4" type="video/mp4" />
      </video>`;

  wrap.innerHTML = `
    <div class="phone-float">
      <div class="phone-body">
        <div class="phone-edge phone-edge--1" aria-hidden="true"></div>
        <div class="phone-edge phone-edge--2" aria-hidden="true"></div>
        <div class="phone-edge phone-edge--3" aria-hidden="true"></div>
        <div class="phone-edge phone-edge--back" aria-hidden="true"></div>
        <div class="phone-bezel">
          <div class="phone-screen">
            <div class="phone-island" aria-hidden="true"></div>
            ${mediaHtml}
            <div class="phone-glare" aria-hidden="true"></div>
          </div>
        </div>
      </div>
    </div>
  `;

  const open = () => openFullscreenPlayer(id, label, wrap, instagram);
  wrap.addEventListener('click', open);
  wrap.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  });

  return wrap;
}
