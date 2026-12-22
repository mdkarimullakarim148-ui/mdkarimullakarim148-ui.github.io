import type { Layout, Telephone } from './Telephone';

/**
 * The same telephone as a picture, for browsers that block 3D (an iPhone in Lockdown Mode, for
 * one). The picture is a still of the 3D model. It drops, bounces, swings and rings the same way.
 */

// Measured on the picture, as shares of its size: where the cord meets the handset, and the
// handset length the 3D layout was given when the still was taken
const RATIO = 411 / 2269; // width / height
const ATTACH = { x: 235 / 411, y: 960 / 2269 };
const LENGTH = 1200 / 2269;

export function createTelephonePicture(canvas: HTMLCanvasElement, layout: () => Layout, onFrame?: () => void): Telephone {
  const img = new Image();
  img.src = '/media/telephone.webp';
  img.alt = '';
  img.className = 'bk-phone-pic';
  canvas.after(img);
  canvas.style.visibility = 'hidden';

  const want = { drop: 0, ring: 0, visible: false };
  const sim = { y: 0, vy: 0, sw: 0, vsw: 0, init: false };
  let running = false;
  let last = 0;
  let clock = 0;
  let place = { x: 0, y: 0, w: 0, h: 0 };

  const frame = (now: number) => {
    if (!want.visible) {
      running = false;
      sim.init = false;
      img.style.visibility = 'hidden';
      return;
    }
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    clock += dt;
    const vw = window.innerWidth;
    const vh = canvas.clientHeight || window.innerHeight;
    const L = layout();
    const size = L.size * vh;
    const top = -1.2 * size; // fully above the screen
    const target = top + (L.y * vh - top) * want.drop;
    if (!sim.init) {
      sim.y = target;
      sim.vy = 0;
      sim.init = true;
    }
    // The same spring and pendulum as the 3D one, in handset lengths
    sim.vy += (70 * (target - sim.y) - 9 * sim.vy) * dt;
    sim.y += sim.vy * dt;
    sim.vsw += (-18 * sim.sw - 2.2 * sim.vsw - (sim.vy / size) * 0.2) * dt;
    sim.sw += sim.vsw * dt;
    const idle = Math.sin(clock * 1.05) * 0.018;
    const shake = want.ring * Math.sin(clock * 46) * 0.03 * (0.6 + 0.4 * Math.sin(clock * 7));

    const h = size / LENGTH;
    const w = h * RATIO;
    place = { x: L.x * vw - ATTACH.x * w, y: sim.y - ATTACH.y * h, w, h };
    img.style.height = `${h}px`;
    img.style.transform = `translate3d(${place.x}px, ${place.y}px, 0) rotate(${sim.sw + idle + shake}rad)`;
    img.style.visibility = 'visible';
    onFrame?.();
    requestAnimationFrame(frame);
  };

  return {
    set(state) {
      Object.assign(want, state);
      if (want.visible && !running) {
        running = true;
        last = 0;
        requestAnimationFrame(frame);
      }
    },
    box() {
      if (!want.visible || !place.h) return null;
      const y = place.y + ATTACH.y * place.h;
      const bottom = place.y + place.h;
      return { x: place.x, y, w: place.w, h: bottom - y, bottom };
    },
    hover() {},
  };
}
