import { scrollNext, scrollProgress } from '../lib/scroll';

/**
 * Scroll guidance, there the whole way through: a large hint on the opening slide, then a smaller
 * one in the corner on every other slide. Both move on to the next moment when pressed, and both
 * go at the very end.
 */
export function initScrollGuide(nav: HTMLElement): void {
  const touch = window.matchMedia('(pointer: coarse)').matches;
  nav.insertAdjacentHTML(
    'afterend',
    `
    <button type="button" class="guide guide--intro glass">
      <i class="guide__${touch ? 'swipe' : 'mouse'}" aria-hidden="true"></i>${touch ? 'Swipe up' : 'Scroll'} to explore
    </button>
    <button type="button" class="guide guide--next glass" aria-label="${touch ? 'Swipe up' : 'Scroll'} to explore, or press to go to the next part">
      <span>${touch ? 'Swipe up' : 'Scroll to explore'}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
    </button>`
  );
  const intro = document.querySelector<HTMLButtonElement>('.guide--intro')!;
  const next = document.querySelector<HTMLButtonElement>('.guide--next')!;
  const set = (el: HTMLButtonElement, on: boolean) => {
    el.classList.toggle('is-on', on);
    el.tabIndex = on ? 0 : -1;
  };

  let ready = false;
  const update = () => {
    if (!ready) return;
    const top = window.scrollY < window.innerHeight * 0.15;
    set(intro, top);
    set(next, !top && scrollProgress() < 0.975);
  };
  window.addEventListener('scroll', update, { passive: true });
  [intro, next].forEach((b) => {
    set(b, false);
    b.addEventListener('click', scrollNext);
  });
  window.setTimeout(() => {
    ready = true;
    update();
  }, scrollY > innerHeight * 0.15 ? 1400 : 4000); // after the opening has played
}
