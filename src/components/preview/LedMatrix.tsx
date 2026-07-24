// Animated LED-matrix renderer. Rasterizes the message once, then paints the
// display grid every frame applying the selected effect. Author: Amal Babu
import { useEffect, useMemo, useRef } from 'react';
import type { EffectId, Message } from '@/types';
import { rasterize, type Grid } from './rasterize';
import { normalizeHex } from '@/services/protocol';

interface Props {
  message: Message;
  rows?: number;
  cols?: number;
  playing?: boolean;
  className?: string;
}

const hexToRgb = (hex: string): [number, number, number] => {
  const h = normalizeHex(hex).slice(1);
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
};

const hslToRgb = (h: number, s: number, l: number): [number, number, number] => {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
};

export function LedMatrix({
  message,
  rows = 16,
  cols = 64,
  playing = true,
  className,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>();
  const startRef = useRef<number>(performance.now());

  const grid: Grid = useMemo(
    () => rasterize(message.text || ' ', rows, message.style),
    [message.text, rows, message.style],
  );

  // Keep the latest message accessible inside the animation closure.
  const msgRef = useRef(message);
  msgRef.current = message;
  const gridRef = useRef(grid);
  gridRef.current = grid;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (now: number) => {
      const m = msgRef.current;
      const g = gridRef.current;
      const t = playing ? (now - startRef.current) / 1000 : 0;
      const W = canvas.width;
      const H = canvas.height;
      const cell = Math.min(W / cols, H / rows);
      const ox = (W - cell * cols) / 2;
      const oy = (H - cell * rows) / 2;
      const radius = cell * 0.42;

      ctx.clearRect(0, 0, W, H);

      const [br, bg, bb] = hexToRgb(m.color);
      const bright = m.brightness / 255;
      const eff = m.effect;
      const speed = 6 + m.scroll.speed * 0.5;

      // Global effect modifiers.
      const scrollX = eff === 'scroll_left' ? -t * speed
        : eff === 'scroll_right' ? t * speed : 0;
      const scrollY = eff === 'scroll_up' ? -t * speed
        : eff === 'scroll_down' ? t * speed : 0;
      const reverse = m.scroll.reverse ? -1 : 1;

      // How far to travel before wrapping (text width + display).
      const spanX = g.cols + cols;
      const baseX = eff.startsWith('scroll_left') || eff.startsWith('scroll_right')
        ? wrap(scrollX * reverse, spanX, eff === 'scroll_right') + (eff === 'scroll_left' ? cols : -g.cols)
        : Math.floor((cols - g.cols) / 2);
      const spanY = g.rows + rows;
      const baseY = eff === 'scroll_up' || eff === 'scroll_down'
        ? wrap(scrollY * reverse, spanY, eff === 'scroll_down') + (eff === 'scroll_up' ? rows : -g.rows)
        : Math.floor((rows - g.rows) / 2);

      const blink = m.blink.enabled
        ? m.blink.fade
          ? 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (2000 / m.blink.interval)))
          : Math.sin(t * (Math.PI * 1000 / m.blink.interval)) > 0 ? 1 : 0.08
        : 1;
      const effBlink = eff === 'blink'
        ? (Math.sin(t * 6) > 0 ? 1 : 0.05) : 1;
      const fade = eff === 'fade' ? 0.5 + 0.5 * Math.sin(t * 2) : 1;
      const pulse = eff === 'pulse' ? 0.55 + 0.45 * Math.sin(t * 4) : 1;
      const zoom = eff === 'zoom' ? 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(t * 1.6)) : 1;
      const bounceY = eff === 'bounce' ? Math.round(Math.abs(Math.sin(t * 3)) * -3) : 0;
      const slideX = eff === 'slide'
        ? Math.round((1 - Math.min(1, t % 3)) * cols) : 0;
      const reveal = eff === 'typewriter'
        ? Math.floor((t * 6) % (g.cols + 8)) : g.cols;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          // Map display cell back to grid cell.
          let gr = r - baseY - bounceY;
          let gc = c - baseX - slideX;

          if (eff === 'wave') gr -= Math.round(Math.sin(t * 3 + c * 0.4) * 2);
          if (eff === 'zoom') {
            gr = Math.round((gr - g.rows / 2) / zoom + g.rows / 2);
            gc = Math.round((gc - g.cols / 2) / zoom + g.cols / 2);
          }

          let on = gr >= 0 && gr < g.rows && gc >= 0 && gc < g.cols
            ? g.lit[gr * g.cols + gc] : 0;

          if (eff === 'typewriter' && gc > reveal) on = 0;

          // Ambient effects paint even where text is dark.
          let cr = br, cg = bg, cb = bb;
          let intensity = on ? 1 : 0.06;

          if (on) {
            if (eff === 'rainbow') [cr, cg, cb] = hslToRgb((c * 6 + t * 120) % 360, 0.9, 0.55);
            else if (eff === 'fire') {
              const heat = 1 - r / rows;
              [cr, cg, cb] = hslToRgb(12 + heat * 40, 1, 0.35 + heat * 0.25 + Math.random() * 0.08);
            } else if (eff === 'sparkle') intensity = Math.random() > 0.75 ? 1 : 0.3;
            else if (eff === 'noise') intensity = 0.4 + Math.random() * 0.6;
          } else {
            if (eff === 'matrix') {
              const col = (c * 53 % 97) / 97;
              const head = ((t * (2 + col * 4)) % rows);
              const d = (head - r + rows) % rows;
              if (d < 5) { [cr, cg, cb] = [40, 255, 120]; intensity = (5 - d) / 5 * 0.9; }
            } else if (eff === 'snow') {
              const flake = (Math.sin(c * 12.9 + Math.floor(t * (1 + (c % 3))) ) * 43758.5) % 1;
              if (Math.abs(flake) > 0.985) { [cr, cg, cb] = [220, 240, 255]; intensity = 0.8; }
            } else if (eff === 'clock' && r === Math.floor(rows / 2)) {
              intensity = 0.02;
            }
          }

          const a = intensity * bright * blink * effBlink * fade * pulse *
            (eff === 'random' ? 0.4 + Math.random() * 0.6 : 1);

          const px = ox + c * cell + cell / 2;
          const py = oy + r * cell + cell / 2;

          if (a > 0.5) {
            ctx.shadowBlur = radius * 1.4;
            ctx.shadowColor = `rgba(${cr},${cg},${cb},${a})`;
          } else {
            ctx.shadowBlur = 0;
          }
          ctx.fillStyle = on || intensity > 0.1
            ? `rgba(${cr},${cg},${cb},${Math.min(1, a)})`
            : 'rgba(120,140,170,0.05)';
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.shadowBlur = 0;
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, [cols, rows, playing]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      role="img"
      aria-label={`LED preview showing "${message.text}" with ${message.effect} effect`}
    />
  );
}

// Smoothly wrap a scrolling offset so text loops seamlessly.
function wrap(value: number, span: number, positive: boolean): number {
  const v = ((value % span) + span) % span;
  return positive ? v : -v;
}

export const effectLabels: Record<EffectId, string> = {
  static: 'Static',
  scroll_left: 'Scroll Left',
  scroll_right: 'Scroll Right',
  scroll_up: 'Scroll Up',
  scroll_down: 'Scroll Down',
  blink: 'Blink',
  fade: 'Fade',
  zoom: 'Zoom',
  bounce: 'Bounce',
  slide: 'Slide',
  wave: 'Wave',
  pulse: 'Pulse',
  rainbow: 'Rainbow',
  fire: 'Fire',
  matrix: 'Matrix Rain',
  snow: 'Snow',
  sparkle: 'Sparkle',
  noise: 'Noise',
  clock: 'Clock',
  typewriter: 'Typewriter',
  random: 'Random',
};
