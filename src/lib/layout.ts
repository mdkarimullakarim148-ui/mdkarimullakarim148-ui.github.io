/**
 * Two layouts, chosen by the shape of the screen and not its width: tall for phones and tablets held
 * upright, wide for everything else. The same test is in the styles: @media (max-aspect-ratio: 1/1).
 */
export const isTall = () => window.matchMedia('(max-aspect-ratio: 1/1)').matches;

/** A phone on its side: the wide layout with very little height. Same test in the styles. */
export const isShort = () => window.matchMedia('(min-aspect-ratio: 1001/1000) and (max-height: 560px)').matches;

/** Devices that should load less: phones either way up, and tablets held upright */
export const isLight = () => window.matchMedia('(max-width: 768px)').matches || isTall() || isShort();
