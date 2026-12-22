import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

/**
 * ONE fixed stage, ONE master timeline, ONE ScrollTrigger.
 *
 * Every scene is stacked in `.stage-fixed`. Scenes never scroll past the viewport, so there is
 * never an edge between them. Do not add `pin` or a ScrollTrigger per scene: with scrub
 * smoothing, separate triggers fall out of step at the boundaries and the joins become visible.
 */
export interface SceneConfig {
  id: string;
  el: HTMLElement;
  /** Scroll length in screens: 3 means 300vh */
  length: number;
  /** Scene animation, authored on a 0 to 1 scale. Nothing may run past 1. */
  timeline: gsap.core.Timeline;
  /** Where the content is at rest, 0 to 1. Used by the gentle settle; links go to the first. */
  hold: number | number[];
  /** Start this many screens before the previous scene ends, so the two blend */
  overlap?: number;
  /**
   * For a hard cut onto the same picture (no overlap): this many screens on each side of the cut,
   * the scene is already drawn (nearly transparent) before it starts and the previous scene stays
   * underneath after it, so the first frame never shows a gap.
   */
  handover?: number;
  /** True when the navigation should be black at this scene progress */
  navDark?: (progress: number) => boolean;
}

interface PlacedScene extends SceneConfig {
  start: number;
}

const scenes: PlacedScene[] = [];
let lenis: Lenis | null = null;
let trigger: ScrollTrigger | undefined;
let total = 0;
const stageListeners: ((time: number) => void)[] = [];

/** Called with the stage time (in screens) every time the master timeline moves */
export function onStage(cb: (time: number) => void): void {
  stageListeners.push(cb);
}

/** Stage time (in screens) of a moment in a scene */
export function timeOf(id: string, progress: number): number {
  const scene = scenes.find((s) => s.id === id);
  return scene ? scene.start + scene.length * progress : 0;
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const holdsOf = (scene: PlacedScene) => [scene.hold].flat();

function scrollFor(scene: PlacedScene, hold = holdsOf(scene)[0]): number {
  if (!trigger) return 0;
  const at = (scene.start + scene.length * hold) / total;
  return trigger.start + (trigger.end - trigger.start) * at;
}

export function getLenis(): Lenis {
  if (!lenis) throw new Error('Lenis not initialized yet');
  return lenis;
}

/** Scroll position of a moment in a scene, progress 0 to 1 */
export function scrollOf(id: string, progress: number): number {
  const scene = scenes.find((s) => s.id === id);
  return scene ? scrollFor(scene, progress) : 0;
}

/** Which scene is on screen now, and how far through it (0 to 1) */
export function placeNow(): { id: string; progress: number } | null {
  if (!trigger || !scenes.length) return null;
  const t = ((window.scrollY - trigger.start) / Math.max(1, trigger.end - trigger.start)) * total;
  const scene = [...scenes].reverse().find((s) => s.start <= t) ?? scenes[0];
  return { id: scene.id, progress: Math.min(1, Math.max(0, (t - scene.start) / scene.length)) };
}

/** How far through the whole page, 0 to 1 */
export function scrollProgress(): number {
  return window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
}

/** Ease on to the next resting point */
export function scrollNext(): void {
  const screen = window.innerHeight;
  const next = scenes
    .flatMap((s) => holdsOf(s).map((h) => scrollFor(s, h)))
    .filter((y) => y > window.scrollY + screen * 0.12)
    .sort((a, b) => a - b)[0] ?? window.scrollY + screen;
  const screens = (next - window.scrollY) / screen;
  lenis?.scrollTo(next, { duration: Math.min(5, 0.8 + screens * 0.9), easing: (t) => (1 - Math.cos(Math.PI * t)) / 2 });
}

export function scrollToScene(id: string): void {
  const key = id.replace('#', '');
  const scene = scenes.find((s) => s.id === key);
  if (scene && trigger) lenis?.scrollTo(scrollFor(scene), { duration: 1.6 });
  else document.getElementById(key)?.scrollIntoView();
}

export function initScrollEngine(): Lenis {
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  if (!reduced()) initSettle(lenis);
  return lenis;
}

/** Join all scenes into one scrubbed timeline. Call once, after every scene is built. */
export function buildStage(configs: SceneConfig[], onNav: (isDark: boolean) => void): void {
  const track = document.querySelector<HTMLElement>('.scroll-track')!;
  // Scenes are authored long; the page scrolls them 40% shorter (half on phones, where a swipe
  // travels further) so nobody has to scroll for ages to reach the next film
  const lengthScale = window.matchMedia('(max-width: 768px)').matches ? 0.5 : 0.6;
  const master = gsap.timeline({ paused: true, defaults: { ease: 'none' } });

  scenes.length = 0;
  let cursor = 0;
  configs.forEach((cfg, i) => {
    const length = cfg.length * lengthScale;
    const start = Math.max(0, cursor - (cfg.overlap ?? 0) * lengthScale);
    const end = start + length;
    const isLast = i === configs.length - 1;

    cfg.timeline.set({}, {}, 1); // fixes the authored length at exactly 1
    if (cfg.timeline.duration() > 1.001) {
      console.warn(`${cfg.id}: timeline runs past 1 (${cfg.timeline.duration().toFixed(2)})`);
    }
    cfg.timeline.duration(length);
    master.add(cfg.timeline, start);

    gsap.set(cfg.el, { visibility: i === 0 ? 'visible' : 'hidden' });
    const next = configs[i + 1];
    const keep = next && !next.overlap ? (next.handover ?? 0) * lengthScale : 0;
    const warm = (cfg.handover ?? 0) * lengthScale;
    if (i > 0 && warm && !cfg.overlap) {
      master.set(cfg.el, { visibility: 'visible', opacity: 0.002 }, Math.max(0, start - warm));
      master.set(cfg.el, { opacity: 1 }, start);
    } else if (i > 0) master.set(cfg.el, { visibility: 'visible' }, start);
    if (!isLast) master.set(cfg.el, { visibility: 'hidden' }, end + keep);

    scenes.push({ ...cfg, length, start });
    cursor = end;
  });
  total = cursor;

  // Work every tween out once while all scenes still have a layout, because scenes far from view
  // are taken out of the page below and could not be measured later
  master.progress(1, true).progress(0, true);
  // A hidden scene still holds its pictures and layers in memory. All of them together were more
  // than an iPhone allows a page, and it closed the site. Only the scenes near view stay laid out.
  const NEAR = 0.4; // screens
  const park = (t: number) =>
    scenes.forEach((s) => {
      const far = t < s.start - NEAR || t > s.start + s.length + NEAR;
      s.el.classList.toggle('is-parked', far && s.el.style.visibility === 'hidden');
    });
  park(0);
  track.style.height = `calc(${total} * 100svh + 100svh)`;

  trigger = ScrollTrigger.create({
    trigger: track,
    start: 'top top',
    end: 'bottom bottom',
    animation: master,
    scrub: 0.6,
  });

  // Lenis measured the page before the track had a height. Without this the first scroll
  // is clamped to 0 and snaps back to the top.
  const measure = () => lenis?.resize();
  measure();
  ScrollTrigger.addEventListener('refresh', measure);

  let wasDark: boolean | null = null;
  master.eventCallback('onUpdate', () => {
    const t = master.time();
    park(t);
    stageListeners.forEach((cb) => cb(t));
    const scene = [...scenes].reverse().find((s) => t >= s.start) ?? scenes[0];
    const dark = scene.navDark?.((t - scene.start) / scene.length) ?? false;
    if (dark !== wasDark) onNav((wasDark = dark));
  });
}

/** When scrolling stops near a scene's hold point, ease to it. Any input cancels it. */
function initSettle(l: Lenis): void {
  let timer = 0;
  let settling = false;

  const cancel = () => {
    window.clearTimeout(timer);
    settling = false;
  };
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((type) =>
    window.addEventListener(type, cancel, { passive: true })
  );

  l.on('scroll', () => {
    if (settling) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (!trigger) return;
      const screen = (trigger.end - trigger.start) / total;
      for (const scene of scenes) {
        // Distances in screens. The pull never reaches further than a third of a screen.
        const reach = Math.min(scene.length * 0.12, 0.33);
        for (const hold of holdsOf(scene)) {
          const target = scrollFor(scene, hold);
          const distance = Math.abs(window.scrollY - target) / screen;
          if (distance > 0.01 && distance <= reach) {
            settling = true;
            l.scrollTo(target, { duration: 0.8, onComplete: () => { settling = false; } });
            return;
          }
        }
      }
    }, 180);
  });
}
