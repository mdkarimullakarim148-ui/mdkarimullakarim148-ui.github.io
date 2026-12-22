import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';

export interface WordRevealOptions {
  /** Split into characters instead of words (for single big words) */
  byChars?: boolean;
  /** Duration of each word/char arrival */
  duration?: number;
  /** Gap between units (default 40% of duration). Keep (units x stagger + duration) inside the scene. */
  stagger?: number;
  /** Starting y offset (default '60%') */
  fromY?: string;
  /** Exit y offset (default '-55%') */
  exitY?: string;
  /** Starting blur in px (default 14) */
  blurPx?: number;
  /** Ease for arrival (default 'power3.out') */
  ease?: string;
}

export interface WordRevealHandle {
  units: HTMLElement[];
  /** Add arrival animation to a GSAP timeline at `position` */
  enter: (tl: gsap.core.Timeline, position?: gsap.Position) => gsap.core.Timeline;
  /** Add exit animation to a GSAP timeline at `position` */
  exit: (tl: gsap.core.Timeline, position?: gsap.Position) => gsap.core.Timeline;
  /** Play standalone (e.g. on initial load for Scene 0) */
  playNow: (delay?: number) => gsap.core.Tween;
  /** Clean up SplitText wrapper */
  revert: () => void;
}

/**
 * Signature text animation:
 * Splits text into words (or chars), starting at y: 60%, opacity: 0, blur(14px),
 * landing at y: 0, opacity: 1, blur(0), staggered so next starts at ~40% of previous.
 */
export function createWordReveal(
  element: HTMLElement,
  options: WordRevealOptions = {}
): WordRevealHandle {
  const {
    byChars = false,
    duration = 0.6,
    fromY = '60%',
    exitY = '-55%',
    blurPx = 14,
    ease = 'power3.out',
    stagger = duration * 0.4,
  } = options;

  const split = new SplitText(element, {
    type: byChars ? 'words,chars' : 'words',
    wordsClass: byChars ? 'reveal-group' : 'reveal-word',
    charsClass: 'reveal-word',
  });

  const units = (byChars ? split.chars : split.words) as HTMLElement[];

  gsap.set(units, {
    y: fromY,
    opacity: 0,
    filter: `blur(${blurPx}px)`,
  });

  const enter = (tl: gsap.core.Timeline, position: gsap.Position = 0) => {
    return tl.to(
      units,
      {
        y: '0%',
        opacity: 1,
        filter: 'blur(0px)',
        duration,
        stagger,
        ease,
      },
      position
    );
  };

  const exit = (tl: gsap.core.Timeline, position: gsap.Position = '>') => {
    return tl.to(
      units,
      {
        y: exitY,
        opacity: 0,
        filter: `blur(${blurPx}px)`,
        duration: duration * 0.85,
        stagger: stagger * 0.7,
        ease: 'power2.in',
      },
      position
    );
  };

  const playNow = (delay = 0.15) => {
    return gsap.to(units, {
      y: '0%',
      opacity: 1,
      filter: 'blur(0px)',
      duration: duration * 1.15,
      stagger: stagger * 1.1,
      delay,
      ease,
    });
  };

  return {
    units,
    enter,
    exit,
    playNow,
    revert: () => split.revert(),
  };
}
