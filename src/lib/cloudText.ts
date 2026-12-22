/**
 * Draws a word as cloud lettering: hundreds of soft puffs packed inside the letter shapes,
 * with blue-grey shade below and bright light on top. Drawn once, so animating it is cheap.
 */
const SIZE = 220; // drawing size in px per em; CSS scales it
const PAD = 0.2; // room around the letters, in em

function puffSprite(rgb: string, random: () => number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  // Several off-centre blobs, so the puff has an uneven, natural edge
  for (let i = 0; i < 9; i++) {
    const angle = random() * Math.PI * 2;
    const reach = i === 0 ? 0 : 12 + random() * 20;
    const x = 64 + Math.cos(angle) * reach;
    const y = 64 + Math.sin(angle) * reach;
    const r = i === 0 ? 42 : 14 + random() * 16;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},0.95)`);
    g.addColorStop(0.55, `rgba(${rgb},0.7)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  return c;
}

export function renderCloudText(host: HTMLElement): void {
  const text = host.textContent?.trim() ?? '';
  if (!text) return;

  let seed = 11 + text.length * 97;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const font = `${SIZE}px "Bagel Fat One"`;
  const mask = document.createElement('canvas');
  let m = mask.getContext('2d', { willReadFrequently: true })!;
  m.font = font;
  const spacing = SIZE * 0.035;
  const width = [...text].reduce((w, ch) => w + m.measureText(ch).width + spacing, 0);
  const w = (mask.width = Math.ceil(width + SIZE * PAD * 2));
  const h = (mask.height = Math.ceil(SIZE * (1 + PAD * 2)));
  m = mask.getContext('2d', { willReadFrequently: true })!;
  m.font = font;
  m.textBaseline = 'alphabetic';
  let pen = SIZE * PAD;
  for (const ch of text) {
    m.fillText(ch, pen, SIZE * (PAD + 0.8));
    pen += m.measureText(ch).width + spacing;
  }

  const alpha = m.getImageData(0, 0, w, h).data;
  const step = 9;
  const points: Array<[number, number]> = [];
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const px = Math.min(w - 1, Math.round(x + (random() - 0.5) * step));
      const py = Math.min(h - 1, Math.max(0, Math.round(y + (random() - 0.5) * step)));
      if (px >= 0 && alpha[(py * w + px) * 4 + 3] > 128) points.push([px, py]);
    }
  }
  // Random order, so puffs overlap naturally
  for (let i = points.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [points[i], points[j]] = [points[j], points[i]];
  }

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d')!;
  const pass = (rgb: string, opacity: number, min: number, max: number, dy: number, keep: number) => {
    const sprites = [0, 1, 2, 3].map(() => puffSprite(rgb, random));
    ctx.globalAlpha = opacity;
    for (const [x, y] of points) {
      if (random() > keep) continue;
      const r = SIZE * (min + random() * (max - min));
      ctx.drawImage(sprites[Math.floor(random() * 4)], x - r, y - r + SIZE * dy, r * 2, r * 2);
    }
  };
  pass('142,178,208', 0.4, 0.05, 0.085, 0.026, 0.7); // shade underneath
  // Soft solid core: keeps the letters readable and stops the puffs looking like separate balls
  ctx.globalAlpha = 1;
  // The letters are painted white and softened with a white shadow: Safari has no canvas filters,
  // and without one the core stayed black
  m.globalCompositeOperation = 'source-in';
  m.fillStyle = '#fff';
  m.fillRect(0, 0, w, h);
  ctx.shadowColor = '#fff';
  ctx.shadowBlur = SIZE * 0.024;
  ctx.drawImage(mask, 0, 0);
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  pass('232,240,247', 0.5, 0.035, 0.07, 0.006, 0.8); // body
  pass('255,255,255', 0.75, 0.03, 0.06, -0.01, 0.7); // light from above
  pass('190,210,228', 0.3, 0.03, 0.06, 0.022, 0.12); // small folds
  pass('255,255,255', 0.6, 0.02, 0.045, -0.018, 0.25); // crisp highlights

  out.style.height = `${1 + PAD * 2}em`;
  out.style.width = `${w / SIZE}em`;
  out.style.margin = `${-PAD}em`;
  out.setAttribute('aria-hidden', 'true');
  host.replaceChildren(out);
}
