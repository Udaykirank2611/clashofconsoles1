import { useEffect, useRef } from "react";
import crackersSound from "@/assets/diwali-crackers.mp3";

/** Festive firecracker bursts over the booking start page (Diwali special). */
export function DiwaliCrackers() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Crackers sound plays with the bursts; browsers may wait for the first tap.
    const audio = new Audio(crackersSound);
    audio.volume = 0.6;
    let soundDone = false;
    const playSound = () => {
      if (soundDone) return;
      audio.play().then(() => (soundDone = true)).catch(() => {});
    };
    playSound();
    window.addEventListener("pointerdown", playSound, { once: true });

    const colors = ["#ffd166", "#ff7b00", "#ff4d6d", "#f72585", "#4cc9f0", "#fff3b0"];
    type P = { x: number; y: number; vx: number; vy: number; life: number; color: string };
    let parts: P[] = [];
    let raf = 0;
    let last = 0;
    const started = performance.now();
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const burst = () => {
      const x = canvas.width * (0.15 + Math.random() * 0.7);
      const y = canvas.height * (0.12 + Math.random() * 0.35);
      const color = colors[Math.floor(Math.random() * colors.length)] ?? "#ffd166";
      for (let i = 0; i < 60; i++) {
        const a = (Math.PI * 2 * i) / 60;
        const s = 1.5 + Math.random() * 3;
        parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color });
      }
    };

    const tick = (t: number) => {
      const elapsed = t - started;
      if (elapsed < 7000 && t - last > 550) {
        burst();
        last = t;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts = parts.filter((p) => p.life > 0);
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.vx *= 0.985;
        p.life -= 0.012;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (elapsed < 7000 || parts.length) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointerdown", playSound);
      audio.pause();
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-40" />;
}
