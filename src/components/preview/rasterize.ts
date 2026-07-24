// Rasterize arbitrary text (Unicode, emoji, Malayalam, RTL) into a
// boolean lit-pixel grid by sampling an offscreen canvas. Rendering through
// the browser's text engine gives full script + emoji coverage for free.
// Author: Amal Babu
import type { FontId, TextStyle } from '@/types';

export interface Grid {
  rows: number;
  cols: number;
  lit: Uint8Array; // row-major, 1 = on
}

const fontFamily: Record<FontId, string> = {
  tiny: '"JetBrains Mono", monospace',
  medium: 'Inter, sans-serif',
  bold: 'Inter, sans-serif',
  pixel: '"JetBrains Mono", monospace',
  retro: '"Poppins", sans-serif',
  lcd: '"JetBrains Mono", monospace',
  digital: '"JetBrains Mono", monospace',
  dotmatrix: '"JetBrains Mono", monospace',
  f5x7: '"JetBrains Mono", monospace',
  f8x8: '"JetBrains Mono", monospace',
  f16x16: 'Inter, sans-serif',
};

const isBold = (f: FontId): boolean => f === 'bold' || f === 'f16x16';

let scratch: HTMLCanvasElement | null = null;
const getScratch = (): HTMLCanvasElement => {
  if (!scratch) scratch = document.createElement('canvas');
  return scratch;
};

/**
 * Produce a lit-pixel grid `rows` tall. Width grows with the text so the
 * caller can scroll it across a narrower display.
 */
export function rasterize(
  text: string,
  rows: number,
  style: TextStyle,
): Grid {
  const cvs = getScratch();
  const ctx = cvs.getContext('2d', { willReadFrequently: true })!;

  // Pixel-per-cell supersample for crisp sampling.
  const scale = 4;
  const glyphPx = rows * scale;
  const weight = isBold(style.font) ? '700' : '500';
  ctx.font = `${weight} ${glyphPx * 0.82}px ${fontFamily[style.font]}`;
  ctx.textBaseline = 'middle';

  const safeText = text.length ? text : ' ';
  const spacing = style.letterSpacing * scale;
  const widths = [...safeText].map((ch) => ctx.measureText(ch).width + spacing);
  const totalW = Math.max(scale, Math.ceil(widths.reduce((a, b) => a + b, 0)));
  const h = rows * scale;

  cvs.width = totalW;
  cvs.height = h;

  // font resets after resize
  ctx.font = `${weight} ${glyphPx * 0.82}px ${fontFamily[style.font]}`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.clearRect(0, 0, totalW, h);

  let x = 0;
  for (let i = 0; i < [...safeText].length; i++) {
    const ch = [...safeText][i];
    ctx.fillText(ch, x, h / 2);
    x += widths[i];
  }

  const img = ctx.getImageData(0, 0, totalW, h).data;
  const cols = Math.ceil(totalW / scale);
  const lit = new Uint8Array(rows * cols);

  // Downsample: a cell is lit if any sub-pixel exceeds the alpha threshold.
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let on = 0;
      for (let sy = 0; sy < scale && !on; sy++) {
        for (let sx = 0; sx < scale; sx++) {
          const px = c * scale + sx;
          const py = r * scale + sy;
          if (px >= totalW || py >= h) continue;
          const alpha = img[(py * totalW + px) * 4 + 3];
          if (alpha > 96) {
            on = 1;
            break;
          }
        }
      }
      lit[r * cols + c] = on;
    }
  }

  return applyTransforms({ rows, cols, lit }, style);
}

/** Apply mirror / flip / 180° rotation on the lit grid. */
function applyTransforms(g: Grid, style: TextStyle): Grid {
  let { rows, cols, lit } = g;

  const map = (fn: (r: number, c: number) => [number, number], nr = rows, nc = cols) => {
    const out = new Uint8Array(nr * nc);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (!lit[r * cols + c]) continue;
        const [tr, tc] = fn(r, c);
        out[tr * nc + tc] = 1;
      }
    rows = nr;
    cols = nc;
    lit = out;
  };

  if (style.mirror) map((r, c) => [r, cols - 1 - c]);
  if (style.flip) map((r, c) => [rows - 1 - r, c]);
  if (style.rotation === 180) map((r, c) => [rows - 1 - r, cols - 1 - c]);
  if (style.rotation === 90) map((r, c) => [c, rows - 1 - r], cols, rows);
  if (style.rotation === 270) map((r, c) => [cols - 1 - c, r], cols, rows);

  return { rows, cols, lit };
}
