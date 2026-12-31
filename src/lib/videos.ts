/**
 * Plays only the few videos that are really visible, largest first.
 *
 * All scenes are stacked in one fixed stage, so an IntersectionObserver would report every
 * video as on screen. This checks visibility, size and (in the carousel) which way it faces.
 */
export function initVideos(): void {
  const limit = window.matchMedia('(max-width: 768px)').matches ? 3 : 7;
  const videos = Array.from(document.querySelectorAll<HTMLVideoElement>('video.lazy-video'));
  let warmed = false;

  // Safari drops the poster while a clip is loading or unloaded, which left a black screen.
  // The same picture behind the video fills that gap.
  videos.forEach((v) => {
    if (!v.poster) return;
    v.style.backgroundImage = `url("${v.poster}")`;
    v.style.backgroundSize = 'cover';
    v.style.backgroundPosition = v.style.objectPosition || '50% 50%';
  });

  // Every loaded video holds a decoder and memory. Scrolling the site up and down loads them all,
  // and past a point the browser starts drawing some of them black, so the ones left behind are
  // unloaded again (their poster comes back) and only the most recent few stay ready.
  const cap = limit + (limit > 3 ? 3 : 1);
  const loaded = new Map<HTMLVideoElement, number>(); // video -> last time it was wanted
  const load = (v: HTMLVideoElement) => {
    loaded.set(v, performance.now());
    const source = v.querySelector<HTMLSourceElement>('source[data-src]');
    if (!source) return;
    source.src = source.dataset.src!;
    source.removeAttribute('data-src');
    v.load();
  };
  const unload = (v: HTMLVideoElement) => {
    loaded.delete(v);
    const source = v.querySelector<HTMLSourceElement>('source[src]');
    if (!source) return;
    v.pause();
    source.dataset.src = source.getAttribute('src')!;
    source.removeAttribute('src');
    v.load(); // drops the decoder; the poster shows again
  };

  const score = (v: HTMLVideoElement): number => {
    if (v.dataset.play === '0') return 0; // its scene has not given the start yet
    if (getComputedStyle(v).visibility === 'hidden') return 0;
    const scene = v.closest<HTMLElement>('.scene');
    if (scene && Number(getComputedStyle(scene).opacity) < 0.05) return 0; // drawn ahead of a cut, not yet seen
    const facing = Number(v.closest<HTMLElement>('[data-facing]')?.dataset.facing ?? 1);
    if (facing < 0.25) return 0;
    const r = v.getBoundingClientRect();
    const w = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
    const h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    return w > 0 && h > 0 ? w * h * facing : 0;
  };

  const update = () => {
    const playerOpen = document.querySelector('.fs-player.is-open') !== null;
    // These always begin at their first frame: fetched early, and wound back whenever they leave view
    videos.forEach((v) => {
      if (v.dataset.restart === undefined || playerOpen || document.hidden || score(v) > 0) return;
      if (!v.paused) v.pause();
      if (v.currentTime > 0) v.currentTime = 0;
      if (v.closest('.scene')?.classList.contains('is-parked') === false && scrollY > innerHeight) {
        v.preload = 'auto';
        load(v);
      }
    });
    const ranked = videos
      .map((v) => ({ v, s: document.hidden || playerOpen ? 0 : score(v) }))
      .sort((a, b) => b.s - a.s);
    // A twin runs hidden, in step with the same film in a phone, so the cut between them is invisible
    const twins = new Set<HTMLVideoElement>();
    videos.forEach((v) => {
      const id = v.dataset.twin;
      if (!id) return;
      const lead = videos.find((o) => o !== v && !o.dataset.twin && o.poster.endsWith(`/${id}.jpg`));
      if (!lead) return;
      // Whichever copy is on screen leads; the hidden one keeps playing on the same frame, so the
      // cut between them is invisible in both scroll directions
      const [shown, hidden] = score(v) > 0 ? [v, lead] : [lead, v];
      if (shown.paused || score(hidden) > 0) return;
      load(hidden);
      if (Math.abs(hidden.currentTime - shown.currentTime) > 0.12) hidden.currentTime = shown.currentTime;
      if (hidden.paused) hidden.play().catch(() => undefined);
      twins.add(hidden);
    });
    // Two versions of one shot on top of each other: keep them on the same frame
    videos.forEach((v) => {
      const lead = v.dataset.lock && videos.find((o) => o.poster.endsWith(`/${v.dataset.lock}.jpg`));
      if (lead && !lead.paused && Math.abs(v.currentTime - lead.currentTime) > 0.07) v.currentTime = lead.currentTime;
    });
    ranked.forEach(({ v, s }, i) => {
      if (twins.has(v)) return;
      if (s > 0 && i < limit) {
        load(v);
        if (v.paused) v.play().catch(() => undefined); // the poster stays if autoplay is refused
      } else if (!v.paused) v.pause();
    });
    // Free the videos that have been out of view the longest
    if (loaded.size > cap) {
      const now = performance.now();
      const idle = [...loaded]
        .filter(([v, t]) => v.paused && !twins.has(v) && now - t > 2000)
        .sort((a, b) => a[1] - b[1]);
      for (let i = 0; i < idle.length && loaded.size > cap; i++) unload(idle[i][0]);
    }
    // After the visitor starts scrolling, fetch the first phones before they arrive
    if (!warmed && scrollY > innerHeight) {
      warmed = true;
      videos.slice(0, 3).forEach(load);
    }
  };
  window.setInterval(update, 250);
  document.addEventListener('visibilitychange', update);
}
