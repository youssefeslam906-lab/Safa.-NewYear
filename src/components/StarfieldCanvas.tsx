import { useCallback, useEffect, useMemo, useRef } from 'react';

interface StarfieldCanvasProps {
  fireworksBurstKey?: number;
  continuousFireworks?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  radius: number;
  color: string;
}

const FIREWORK_COLORS = ['#f8e5b2', '#e5bd6e', '#f4c7c3', '#fff6e5', '#d99a9e', '#e7c677'];

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function StarfieldCanvas({
  fireworksBurstKey = 0,
  continuousFireworks = false,
}: StarfieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafIdRef = useRef<number>(0);
  const sizeRef = useRef({ width: 0, height: 0 });
  const reducedMotionRef = useRef(false);

  // Pure GPU-composited falling snow (3 depth layers, zero JS per frame!)
  const flakes = useMemo(
    () =>
      Array.from({ length: 44 }, (_, i) => {
        const layer = i % 3; // 0 = far/small, 1 = mid, 2 = near/soft
        const left = seededRandom(i * 13 + 3) * 100;
        const size =
          layer === 0
            ? 2.2 + seededRandom(i * 7 + 1) * 1.4
            : layer === 1
            ? 3.4 + seededRandom(i * 7 + 2) * 1.8
            : 4.8 + seededRandom(i * 7 + 3) * 2.2;
        const duration =
          layer === 0
            ? 12 + seededRandom(i * 11 + 4) * 6
            : layer === 1
            ? 8.5 + seededRandom(i * 11 + 5) * 4.5
            : 6.2 + seededRandom(i * 11 + 6) * 3.2;
        const delay = seededRandom(i * 17 + 7) * duration;
        const opacity =
          layer === 0
            ? 0.28 + seededRandom(i * 19 + 8) * 0.2
            : layer === 1
            ? 0.45 + seededRandom(i * 19 + 9) * 0.22
            : 0.62 + seededRandom(i * 19 + 10) * 0.22;
        const warmTint = i % 5 === 0;

        return {
          id: i,
          style: {
            left: `${left.toFixed(2)}%`,
            width: `${size.toFixed(1)}px`,
            height: `${size.toFixed(1)}px`,
            opacity: Number(opacity.toFixed(2)),
            backgroundColor: warmTint ? '#f6e4bc' : '#fffaf2',
            animationName: i % 2 === 0 ? 'snowFallA' : 'snowFallB',
            animationDuration: `${duration.toFixed(2)}s`,
            animationDelay: `-${delay.toFixed(2)}s`,
          },
        };
      }),
    []
  );

  // On-demand fireworks canvas loop: sleeps at 0% CPU when idle
  const ensureLoopRunning = useCallback(() => {
    if (rafIdRef.current !== 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tick = () => {
      const { width, height } = sizeRef.current;
      const particles = particlesRef.current;
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.05;
        p.vx *= 0.985;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02) {
          const last = particles.length - 1;
          particles[i] = particles[last];
          particles.pop();
          continue;
        }

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (particles.length > 0) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      } else {
        rafIdRef.current = 0;
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, []);

  const spawnBurst = useCallback(
    (cx: number, cy: number, count = 42) => {
      if (reducedMotionRef.current) return;
      const particles = particlesRef.current;
      if (particles.length > 220) return;
      const baseColor =
        FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 1.6 + Math.random() * 4.0;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.016 + Math.random() * 0.014,
          radius: 1.4 + Math.random() * 1.6,
          color: i % 3 === 0 ? '#fff7e8' : baseColor,
        });
      }
      ensureLoopRunning();
    },
    [ensureLoopRunning]
  );

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      sizeRef.current = { width, height };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });
    return () => {
      window.removeEventListener('resize', resize);
      if (rafIdRef.current !== 0) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };
  }, []);

  useEffect(() => {
    if (fireworksBurstKey === 0) return;
    const { width, height } = sizeRef.current;
    spawnBurst(width * 0.5, height * 0.34, 46);
    const t1 = window.setTimeout(
      () => spawnBurst(width * 0.28, height * 0.28, 34),
      260
    );
    const t2 = window.setTimeout(
      () => spawnBurst(width * 0.72, height * 0.3, 36),
      520
    );
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [fireworksBurstKey, spawnBurst]);

  useEffect(() => {
    if (!continuousFireworks) return;
    const interval = window.setInterval(() => {
      const { width, height } = sizeRef.current;
      spawnBurst(
        width * (0.22 + Math.random() * 0.56),
        height * (0.2 + Math.random() * 0.3),
        32
      );
    }, 1350);
    return () => window.clearInterval(interval);
  }, [continuousFireworks, spawnBurst]);

  return (
    <>
      {/* Fixed night sky gradient */}
      <div className="night-sky-layer" aria-hidden="true" />

      {/* Silky GPU-composited falling snow */}
      <div className="snow-layer" aria-hidden="true">
        {flakes.map((flake) => (
          <span
            key={flake.id}
            className="snow-flake"
            style={flake.style}
          />
        ))}
      </div>

      {/* On-demand fireworks canvas (sleeps at 0% CPU when idle) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 z-[1] pointer-events-none"
      />
    </>
  );
}
