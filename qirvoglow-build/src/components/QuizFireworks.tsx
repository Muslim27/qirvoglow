import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Quiz answer celebration. Canvas-based so the app-wide flat-paint
 * `animation: none` scroll fix cannot kill it; one layer, pointer-events
 * none, removes itself when the show is over.
 * win:   medal pops with rings and turning rays, five star fireworks,
 *        confetti cannons from both lower corners, praise text.
 * wrong: red edge glow, shaking cross medal, ripples and falling embers.
 */

type Kind = 'win' | 'wrong';
interface Bit {
  x: number; y: number; vx: number; vy: number; g: number; drag: number;
  life: number; max: number; size: number; color: string;
  shape: 'star' | 'dot' | 'paper'; rot: number; vr: number;
}

const GOLDS = ['#f2c542', '#f59e0b', '#d8b268', '#fff0a8'];
const COLORS = ['#10b981', '#34d399', '#2dd4bf', '#f2c542', '#f59e0b', '#ec4899', '#8b5cf6', '#38bdf8'];
const REDS = ['#ef4444', '#f87171', '#fb923c', '#b91c1c'];

function star(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

const backOut = (p: number) => 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);

export function QuizFireworks({ kind = 'win', title = '' }: { kind?: Kind; title?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.scale(dpr, dpr);

    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
    const win = kind === 'win';
    const total = win ? 2900 : 1500;
    const cx = W / 2;
    const cy = H * 0.4;
    let bits: Bit[] = [];

    const burst = (x: number, y: number, count: number, palette: string[], power: number) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rand(-0.08, 0.08);
        const s = rand(power * 0.35, power);
        bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.5, g: 0.07, drag: 0.975, life: 0, max: rand(800, 1400),
          size: rand(2.2, 5.5), color: pick(palette), shape: i % 3 === 0 ? 'star' : 'dot', rot: rand(0, 6), vr: rand(-0.15, 0.15) });
      }
    };
    const cannon = (fromLeft: boolean) => {
      for (let i = 0; i < 55; i++) {
        const a = (fromLeft ? -rand(52, 80) : -rand(100, 128)) * (Math.PI / 180);
        const s = rand(7, 17);
        bits.push({ x: fromLeft ? -6 : W + 6, y: H * 0.86, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0.2, drag: 0.975, life: 0, max: rand(1800, 2700),
          size: rand(5, 9), color: pick(COLORS), shape: i % 6 === 0 ? 'star' : 'paper', rot: rand(0, 6), vr: rand(-0.25, 0.25) });
      }
    };

    const shows = win
      ? [
          { at: 0, run: () => { burst(cx, cy, 70, GOLDS, 11); cannon(true); cannon(false); } },
          { at: 260, run: () => burst(W * 0.2, H * 0.22, 54, COLORS, 7) },
          { at: 480, run: () => burst(W * 0.8, H * 0.2, 54, COLORS, 7) },
          { at: 760, run: () => burst(W * 0.28, H * 0.62, 44, GOLDS, 6) },
          { at: 960, run: () => burst(W * 0.74, H * 0.58, 44, COLORS, 6) },
        ]
      : [{ at: 0, run: () => burst(cx, cy, 36, REDS, 6) }];

    let raf = 0;
    let last = 0;
    let start = 0;
    let next = 0;

    const frame = (now: number) => {
      if (!start) { start = now; last = now; }
      const dt = Math.min(now - last, 50);
      last = now;
      const t = now - start;
      const step = dt / 16.7;
      const out = Math.max(0, Math.min(1, (total - t) / 450));
      while (next < shows.length && t >= shows[next].at) shows[next++].run();
      ctx.clearRect(0, 0, W, H);

      // soft colour wash over the screen
      const wash = ctx.createRadialGradient(cx, cy, 30, cx, cy, Math.max(W, H) * 0.75);
      if (win) { wash.addColorStop(0, 'rgba(255,236,160,0.55)'); wash.addColorStop(0.45, 'rgba(16,185,129,0.22)'); wash.addColorStop(1, 'rgba(4,40,28,0.35)'); }
      else { wash.addColorStop(0, 'rgba(254,202,202,0.25)'); wash.addColorStop(0.55, 'rgba(239,68,68,0.22)'); wash.addColorStop(1, 'rgba(127,29,29,0.62)'); }
      ctx.globalAlpha = Math.min(1, t / 140) * out;
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, W, H);

      // turning light rays behind the medal
      if (win) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t / 1500);
        ctx.globalAlpha = 0.3 * out * Math.min(1, t / 250);
        ctx.fillStyle = '#ffe58a';
        for (let i = 0; i < 14; i++) {
          ctx.rotate((Math.PI * 2) / 14);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.max(W, H) * 0.55, -26);
          ctx.lineTo(Math.max(W, H) * 0.55, 26);
          ctx.fill();
        }
        ctx.restore();
      }

      // expanding rings
      for (let i = 0; i < 3; i++) {
        const p = (t - i * 170) / 900;
        if (p <= 0 || p >= 1) continue;
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.strokeStyle = win ? (i === 1 ? '#34d399' : '#f2c542') : '#ef4444';
        ctx.lineWidth = 7 * (1 - p) + 1;
        ctx.beginPath();
        ctx.arc(cx, cy, 50 + p * Math.min(W, 420) * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      }

      bits = bits.filter((b) => b.life < b.max && b.y < H + 30);
      for (const b of bits) {
        b.life += dt;
        b.vx *= Math.pow(b.drag, step);
        b.vy = b.vy * Math.pow(b.drag, step) + b.g * step;
        b.x += b.vx * step;
        b.y += b.vy * step;
        b.rot += b.vr * step;
        ctx.globalAlpha = Math.max(0, Math.min(1, (1 - b.life / b.max) * 1.8)) * out;
        ctx.fillStyle = b.color;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        if (b.shape === 'star') star(ctx, b.size * 1.5);
        else if (b.shape === 'paper') ctx.fillRect(-b.size / 2, -b.size * 0.8, b.size, b.size * 1.6 * Math.abs(Math.sin(b.life / 120 + b.rot)) + 2);
        else { ctx.beginPath(); ctx.arc(0, 0, b.size * 0.8, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }

      // medal
      const pop = backOut(Math.min(1, t / 380));
      const shake = win ? 0 : Math.sin(t / 28) * 16 * Math.max(0, 1 - t / 650);
      ctx.save();
      ctx.translate(cx + shake, cy);
      ctx.scale(Math.max(0.01, pop), Math.max(0.01, pop));
      ctx.globalAlpha = out;
      const rim = ctx.createLinearGradient(-58, -58, 58, 58);
      rim.addColorStop(0, '#fff6c2'); rim.addColorStop(0.5, '#e2b23f'); rim.addColorStop(1, '#8a5f12');
      ctx.fillStyle = win ? rim : '#fecaca';
      ctx.shadowColor = win ? 'rgba(242,197,66,0.9)' : 'rgba(185,28,28,0.8)';
      ctx.shadowBlur = 30;
      ctx.beginPath(); ctx.arc(0, 0, 60, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      const face = ctx.createLinearGradient(0, -50, 0, 50);
      face.addColorStop(0, win ? '#22c58b' : '#f87171'); face.addColorStop(1, win ? '#04503a' : '#991b1b');
      ctx.fillStyle = face;
      ctx.beginPath(); ctx.arc(0, 0, 51, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath(); ctx.ellipse(0, -24, 36, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      if (win) { ctx.moveTo(-24, 2); ctx.lineTo(-7, 19); ctx.lineTo(27, -17); }
      else { ctx.moveTo(-19, -19); ctx.lineTo(19, 19); ctx.moveTo(19, -19); ctx.lineTo(-19, 19); }
      ctx.stroke();
      ctx.restore();

      // praise / try again banner
      if (title) {
        const p = Math.max(0, Math.min(1, (t - 180) / 320));
        if (p > 0) {
          ctx.save();
          ctx.translate(cx, cy + 108);
          const s = Math.max(0.01, backOut(p));
          ctx.scale(s, s);
          ctx.globalAlpha = out;
          ctx.font = "800 25px 'Plus Jakarta Sans','Hind Siliguri',system-ui,sans-serif";
          const w = Math.min(W - 40, ctx.measureText(title).width + 46);
          ctx.fillStyle = win ? '#fffaf0' : '#fff1f1';
          ctx.strokeStyle = win ? '#c9a24d' : '#ef4444';
          ctx.lineWidth = 3;
          ctx.beginPath();
          const h = 52;
          ctx.moveTo(-w / 2 + h / 2, -h / 2);
          ctx.arc(w / 2 - h / 2, 0, h / 2, -Math.PI / 2, Math.PI / 2);
          ctx.arc(-w / 2 + h / 2, 0, h / 2, Math.PI / 2, (Math.PI * 3) / 2);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = win ? '#064e3b' : '#991b1b';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(title, 0, 2, w - 24);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;

      if (t >= total) { setDone(true); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (done) return null;
  return createPortal(
    <canvas ref={canvasRef} aria-hidden="true"
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 9998 }} />,
    document.body,
  );
}
