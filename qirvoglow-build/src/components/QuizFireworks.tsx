import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Quiz celebration fireworks (Sheikh 2026-12-21): a rocket flies UP,
 * bursts in the sky, and the sparks + confetti pieces FALL back down.
 * Canvas-based so the app-wide flat-paint `animation: none` scroll fix
 * cannot kill it, and it costs one composited layer on low-end phones.
 * Rendered through a portal, full-screen, pointer-events none, and it
 * removes itself when the show is over.
 */

interface Spark {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; size: number; color: string;
}
interface Confetti {
  x: number; y: number; vx: number; vy: number;
  w: number; h: number; rot: number; vr: number;
  life: number; maxLife: number; color: string; phase: number;
}
interface Rocket {
  x: number; y: number; startY: number; targetY: number;
  t: number; dur: number; color: string; launched: boolean; delay: number;
}

const COLORS = ['#10b981', '#34d399', '#5ef2a5', '#f2c542', '#f59e0b', '#d8b268', '#fff3c4'];

export function QuizFireworks() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.scale(dpr, dpr);

    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const rockets: Rocket[] = [0.5, 0.24, 0.76].map((fx, i) => ({
      x: W * fx + rand(-24, 24),
      y: H + 10,
      startY: H + 10,
      targetY: H * rand(0.16, 0.34),
      t: 0,
      dur: rand(520, 640),
      color: COLORS[i % COLORS.length],
      launched: false,
      delay: i * 380,
    }));
    let sparks: Spark[] = [];
    let confetti: Confetti[] = [];

    const burst = (x: number, y: number) => {
      for (let i = 0; i < 84; i++) {
        const angle = (i / 84) * Math.PI * 2 + rand(-0.05, 0.05);
        const speed = rand(1.6, 5.6);
        sparks.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          life: 0, maxLife: rand(850, 1500),
          size: rand(1.6, 3.2),
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
        });
      }
      for (let i = 0; i < 30; i++) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(0.8, 3.4);
        confetti.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.4,
          w: rand(5, 8), h: rand(8, 13),
          rot: rand(0, Math.PI * 2), vr: rand(-0.18, 0.18),
          life: 0, maxLife: rand(1500, 2100),
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          phase: rand(0, Math.PI * 2),
        });
      }
    };

    let raf = 0;
    let last = performance.now();
    const start = last;

    const frame = (now: number) => {
      const dt = Math.min(now - last, 50);
      last = now;
      const elapsed = now - start;
      const step = dt / 16.7;
      ctx.clearRect(0, 0, W, H);

      // Rockets flying up
      for (const r of rockets) {
        if (r.launched || elapsed < r.delay) continue;
        r.t += dt;
        const p = Math.min(r.t / r.dur, 1);
        const ease = 1 - Math.pow(1 - p, 2.4);
        r.y = r.startY + (r.targetY - r.startY) * ease;
        // glowing head + falling trail sparks
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff3c4';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 3; i++) {
          sparks.push({
            x: r.x + rand(-2, 2), y: r.y + rand(2, 10),
            vx: rand(-0.4, 0.4), vy: rand(0.6, 1.6),
            life: 0, maxLife: rand(260, 480),
            size: rand(1.2, 2.2), color: r.color,
          });
        }
        if (p >= 1) {
          r.launched = true;
          burst(r.x, r.targetY);
        }
      }

      // Sparks: burst outward, then gravity pulls them down
      sparks = sparks.filter((s) => s.life < s.maxLife);
      for (const s of sparks) {
        s.life += dt;
        s.vy += 0.055 * step;
        s.vx *= Math.pow(0.985, step);
        s.vy *= Math.pow(0.992, step);
        s.x += s.vx * step;
        s.y += s.vy * step;
        const fade = 1 - s.life / s.maxLife;
        const twinkle = 0.65 + 0.35 * Math.sin(s.life / 45 + s.x);
        ctx.globalAlpha = Math.max(0, fade) * twinkle;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (0.5 + fade * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }

      // Confetti pieces fluttering down
      confetti = confetti.filter((c) => c.life < c.maxLife && c.y < H + 24);
      for (const c of confetti) {
        c.life += dt;
        c.vy += 0.035 * step;
        c.vy = Math.min(c.vy, 2.6);
        c.vx *= Math.pow(0.99, step);
        c.x += (c.vx + Math.sin(c.life / 160 + c.phase) * 0.9) * step;
        c.y += c.vy * step;
        c.rot += c.vr * step;
        const fade = 1 - c.life / c.maxLife;
        ctx.globalAlpha = Math.max(0, Math.min(1, fade * 1.6));
        ctx.fillStyle = c.color;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h * Math.abs(Math.sin(c.life / 130 + c.phase)) + 1.5);
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      const allLaunched = rockets.every((r) => r.launched);
      if (allLaunched && sparks.length === 0 && confetti.length === 0) {
        setDone(true);
        return;
      }
      if (elapsed > 4200) {
        setDone(true);
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (done) return null;
  return createPortal(
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed', inset: 0, width: '100%', height: '100%',
        pointerEvents: 'none', zIndex: 9998,
      }}
    />,
    document.body,
  );
}
