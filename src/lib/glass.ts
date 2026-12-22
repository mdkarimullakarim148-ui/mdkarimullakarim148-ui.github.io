/**
 * Liquid glass. Add the class `glass` to any small shape (pill, button, panel).
 *
 * CSS gives every browser the frosted look and the bright rim. Chromium can also bend the picture
 * behind the shape, so there we draw a lens map for the exact size of each element and refract
 * through it near the edge, the way thick glass does.
 *
 * Keep it to a few shapes per scene, and never put one inside an element that has a filter, mask
 * or opacity below 1: the browser then has nothing behind the glass to show.
 */
const canRefract = (): boolean =>
  'userAgentData' in navigator && CSS.supports('backdrop-filter', 'url(#a) blur(1px)');

function lensMap(w: number, h: number, radius: number, bezel: number): string {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2;
      const py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - radius);
      const qy = Math.abs(py) - (h / 2 - radius);
      const corner = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const depth = radius - corner - Math.min(Math.max(qx, qy), 0); // distance in from the edge
      const t = Math.min(1, Math.max(0, 1 - depth / bezel));
      const bend = 1 - Math.sqrt(1 - t * t); // slope of a rounded rim
      let nx = 0;
      let ny = 0;
      if (qx > 0 && qy > 0) {
        nx = (qx / (corner || 1)) * Math.sign(px);
        ny = (qy / (corner || 1)) * Math.sign(py);
      } else if (qx > qy) nx = Math.sign(px);
      else ny = Math.sign(py);
      const i = (y * w + x) * 4;
      img.data[i] = 128 - 127 * nx * bend;
      img.data[i + 1] = 128 - 127 * ny * bend;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

export function initGlass(): void {
  if (!canRefract()) return;
  const defs = document.createElement('div');
  defs.setAttribute('aria-hidden', 'true');
  defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  document.body.appendChild(defs);

  let count = 0;
  const ids = new WeakMap<HTMLElement, string>();
  const sizes = new WeakMap<HTMLElement, string>();
  const observer = new ResizeObserver((entries) => {
    entries.forEach(({ target }) => {
      const el = target as HTMLElement;
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      if (w < 8 || h < 8 || sizes.get(el) === `${w}x${h}`) return;
      sizes.set(el, `${w}x${h}`);
      let id = ids.get(el);
      if (id) document.getElementById(id)?.closest('svg')?.remove();
      id = `glass-${count++}`;
      ids.set(el, id);
      const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
      const bezel = Math.min(26, Math.min(w, h) * 0.45);
      const soft = el.dataset.frost ?? '2.5';
      defs.insertAdjacentHTML(
        'beforeend',
        `<svg width="0" height="0"><filter id="${id}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse"
          x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB">
          <feImage href="${lensMap(w, h, radius, bezel)}" x="0" y="0" width="${w}" height="${h}" result="lens" preserveAspectRatio="none"/>
          <feGaussianBlur in="SourceGraphic" stdDeviation="${soft}" result="soft"/>
          <feDisplacementMap in="soft" in2="lens" scale="${Math.round(bezel * 2.4)}" xChannelSelector="R" yChannelSelector="G"/>
        </filter></svg>`
      );
      el.style.backdropFilter = `url(#${id}) saturate(1.5)`;
    });
  });
  document.querySelectorAll<HTMLElement>('.glass').forEach((el) => observer.observe(el));
}
