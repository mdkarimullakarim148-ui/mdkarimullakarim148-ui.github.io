/**
 * Draws an image sequence on stacked canvases, one canvas per layer, like a film scrubbed by scroll.
 * Only the frames around the current one are kept decoded, so memory stays small.
 */
export interface FrameLayer {
  canvas: HTMLCanvasElement;
  /** Url of a frame, or null when this layer is empty on that frame */
  url: (frame: number) => string | null;
  /** When this layer has its own pixel size */
  size?: [number, number];
  /** Called when a frame is really on the canvas */
  painted?: (frame: number) => void;
}

/** With `together`, a frame is drawn only once every layer has it, so layers never show different moments. */
export function createFramePlayer(layers: FrameLayer[], count: number, size: [number, number], step = 1, together = false, ahead = 6) {
  const sizes = layers.map((l) => l.size ?? size);
  const keep = ahead * step;
  let wanted = new Set<string>();
  const snap = (f: number) => Math.min(count - 1, Math.max(0, Math.round(f / step) * step));
  const blobs = new Map<string, Promise<Blob>>();
  const ready = new Map<string, ImageBitmap>();
  const pending = new Set<string>();
  const drawn = layers.map(() => -2);
  const contexts = layers.map(({ canvas }, i) => {
    [canvas.width, canvas.height] = sizes[i];
    return canvas.getContext('2d')!;
  });
  let current = -1;

  const fetchBlob = (url: string) => {
    if (!blobs.has(url)) blobs.set(url, fetch(url).then((r) => r.blob()));
    return blobs.get(url)!;
  };

  const paint = () => {
    if (together && layers.some((l) => l.url(current) && !ready.has(l.url(current)!))) return;
    layers.forEach((layer, i) => {
      const [w, h] = sizes[i];
      const url = layer.url(current);
      if (!url) {
        if (drawn[i] !== -1) contexts[i].clearRect(0, 0, w, h);
        drawn[i] = -1;
        return;
      }
      const bitmap = ready.get(url);
      if (!bitmap || drawn[i] === current) return;
      contexts[i].clearRect(0, 0, w, h);
      contexts[i].drawImage(bitmap, 0, 0, w, h);
      drawn[i] = current;
      layer.painted?.(current);
    });
  };

  const decodeAround = () => {
    wanted = new Set<string>();
    for (let d = 0; d <= keep; d += step) {
      for (const f of d ? [current + d, current - d] : [current]) {
        if (f < 0 || f >= count) continue;
        layers.forEach((layer, i) => {
          const [w, h] = sizes[i];
          const url = layer.url(f);
          if (!url) return;
          wanted.add(url);
          if (ready.has(url) || pending.has(url)) return;
          pending.add(url);
          fetchBlob(url)
            // A fast scroll may have moved on already: do not decode what nobody will see
            .then((b) => (wanted.has(url) ? createImageBitmap(b, { resizeWidth: w, resizeHeight: h }) : null))
            .then((bitmap) => {
              if (!bitmap) return;
              if (!wanted.has(url)) {
                bitmap.close();
                return;
              }
              ready.set(url, bitmap);
              paint();
            })
            .catch(() => undefined)
            .finally(() => pending.delete(url));
        });
      }
    }
    ready.forEach((bitmap, url) => {
      if (wanted.has(url)) return;
      bitmap.close();
      ready.delete(url);
    });
  };

  return {
    show(frame: number) {
      const f = snap(frame);
      if (f === current) return;
      current = f;
      decodeAround();
      paint();
    },
    /** Let go of the decoded frames; the next show() brings them back */
    release() {
      wanted.clear();
      ready.forEach((bitmap) => bitmap.close());
      ready.clear();
      current = -1;
    },
    /** Download everything ahead of time, without decoding */
    preload() {
      for (let f = 0; f < count; f += step) {
        layers.forEach((layer) => {
          const url = layer.url(f);
          if (url) fetchBlob(url).catch(() => undefined);
        });
      }
    },
  };
}
