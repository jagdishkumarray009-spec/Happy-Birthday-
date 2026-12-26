import { useEffect, useRef } from 'react';

export interface AmbientBackdropHandle {
  launchFireworkBurst: (count?: number) => void;
}

interface AmbientBackdropProps {
  mode: 'gate' | 'celebration' | 'finale';
  fireworkTrigger?: number;
  className?: string;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  color: string;
}

interface GoldParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

interface Heart {
  x: number;
  y: number;
  size: number;
  vy: number;
  swayPhase: number;
  swayAmp: number;
  alpha: number;
  color: string;
}

interface Balloon {
  x: number;
  y: number;
  rx: number;
  ry: number;
  vy: number;
  swayPhase: number;
  color: string;
  highlight: string;
  stringLen: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const BALLOON_PALETTE = [
  { color: '#ec4899', highlight: '#fbcfe8' },
  { color: '#a855f7', highlight: '#e9d5ff' },
  { color: '#f5b95b', highlight: '#fef3c7' },
  { color: '#f472b6', highlight: '#fce7f3' },
  { color: '#fb7185', highlight: '#ffe4e6' },
  { color: '#d8b4fe', highlight: '#faf5ff' },
];

const FIREWORK_COLORS = [
  '#ffd97d',
  '#f472b6',
  '#fde68a',
  '#c084fc',
  '#fb7185',
  '#fff5e4',
  '#f9a8d4',
];

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.beginPath();
  const topCurveHeight = size * 0.3;
  ctx.moveTo(x, y + topCurveHeight);
  ctx.bezierCurveTo(x, y, x - size / 2, y, x - size / 2, y + topCurveHeight);
  ctx.bezierCurveTo(
    x - size / 2,
    y + (size + topCurveHeight) / 2,
    x,
    y + (size + topCurveHeight) / 1.15,
    x,
    y + size,
  );
  ctx.bezierCurveTo(
    x,
    y + (size + topCurveHeight) / 1.15,
    x + size / 2,
    y + (size + topCurveHeight) / 2,
    x + size / 2,
    y + topCurveHeight,
  );
  ctx.bezierCurveTo(x + size / 2, y, x, y, x, y + topCurveHeight);
  ctx.closePath();
  ctx.fill();
}

export function AmbientBackdrop({
  mode,
  fireworkTrigger = 0,
  className = 'fixed inset-0 pointer-events-none z-0',
}: AmbientBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef(mode);
  const sparksRef = useRef<Spark[]>([]);
  const widthRef = useRef(1280);
  const heightRef = useRef(800);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const spawnBurst = (cx?: number, cy?: number) => {
    const w = widthRef.current;
    const h = heightRef.current;
    const x = cx ?? w * (0.14 + Math.random() * 0.72);
    const y = cy ?? h * (0.12 + Math.random() * 0.42);
    const baseColor = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    const secondaryColor = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    const count = modeRef.current === 'finale' ? 42 : 30;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
      const speed = 1.4 + Math.random() * 3.8;
      sparksRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 52 + Math.random() * 36,
        color: i % 3 === 0 ? secondaryColor : baseColor,
        size: 1.5 + Math.random() * 2.1,
      });
    }
  };

  useEffect(() => {
    if (fireworkTrigger > 0) {
      spawnBurst();
      window.setTimeout(() => spawnBurst(), 180);
      window.setTimeout(() => spawnBurst(), 360);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fireworkTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    widthRef.current = width;
    heightRef.current = height;

    const resize = () => {
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || window.innerHeight;
      widthRef.current = width;
      heightRef.current = height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const stars: Star[] = Array.from({ length: 88 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.03,
      color: Math.random() > 0.35 ? '#fff6e0' : '#f9a8d4',
    }));

    const particles: GoldParticle[] = Array.from({ length: 42 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.18 - Math.random() * 0.38,
      r: 1.1 + Math.random() * 2.2,
      alpha: 0.22 + Math.random() * 0.52,
    }));

    const hearts: Heart[] = Array.from({ length: 16 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 10 + Math.random() * 14,
      vy: -0.35 - Math.random() * 0.45,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.35 + Math.random() * 0.55,
      alpha: 0.14 + Math.random() * 0.24,
      color: Math.random() > 0.35 ? '#f472b6' : '#f6d58e',
    }));

    const balloons: Balloon[] = Array.from({ length: 10 }, (_, i) => {
      const palette = BALLOON_PALETTE[i % BALLOON_PALETTE.length];
      return {
        x: ((i + 0.5) / 10) * width + (Math.random() - 0.5) * 40,
        y: height + Math.random() * height * 0.9,
        rx: 18 + Math.random() * 10,
        ry: 24 + Math.random() * 12,
        vy: -0.55 - Math.random() * 0.55,
        swayPhase: Math.random() * Math.PI * 2,
        color: palette.color,
        highlight: palette.highlight,
        stringLen: 46 + Math.random() * 24,
      };
    });

    let rafId = 0;
    let tickCount = 0;
    let nextFireworkAt = modeRef.current === 'finale' ? 32 : 95;

    const renderFrame = () => {
      tickCount += 1;
      const currentMode = modeRef.current;
      ctx.clearRect(0, 0, width, height);

      // Stars
      for (const s of stars) {
        s.phase += s.speed;
        const opacity = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(s.phase));
        ctx.globalAlpha = opacity;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Golden floating dust
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -12) {
          p.y = height + 12;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = '#f8d78b';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating hearts (stronger on gate & finale)
      const heartLimit = currentMode === 'gate' ? 16 : currentMode === 'finale' ? 14 : 9;
      for (let i = 0; i < heartLimit; i++) {
        const h = hearts[i];
        h.y += h.vy;
        h.swayPhase += 0.02;
        h.x += Math.sin(h.swayPhase) * h.swayAmp;
        if (h.y < -30) {
          h.y = height + 24;
          h.x = Math.random() * width;
        }
        ctx.globalAlpha = h.alpha;
        ctx.fillStyle = h.color;
        drawHeart(ctx, h.x, h.y, h.size);
      }

      // Colorful translucent balloons (celebration & finale)
      if (currentMode === 'celebration' || currentMode === 'finale') {
        const balloonCount = currentMode === 'finale' ? balloons.length : 7;
        for (let i = 0; i < balloonCount; i++) {
          const b = balloons[i];
          b.y += b.vy;
          b.swayPhase += 0.018;
          const bx = b.x + Math.sin(b.swayPhase) * 18;
          if (b.y < -b.ry - b.stringLen - 20) {
            b.y = height + b.ry + 30;
            b.x = Math.random() * width;
          }

          // String
          ctx.globalAlpha = 0.28;
          ctx.strokeStyle = '#f7e5ef';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(bx, b.y + b.ry);
          ctx.quadraticCurveTo(
            bx + Math.sin(b.swayPhase * 1.4) * 12,
            b.y + b.ry + b.stringLen * 0.5,
            bx,
            b.y + b.ry + b.stringLen,
          );
          ctx.stroke();

          // Balloon body
          ctx.globalAlpha = currentMode === 'finale' ? 0.68 : 0.42;
          const grad = ctx.createRadialGradient(
            bx - b.rx * 0.35,
            b.y - b.ry * 0.35,
            2,
            bx,
            b.y,
            b.ry,
          );
          grad.addColorStop(0, b.highlight);
          grad.addColorStop(0.55, b.color);
          grad.addColorStop(1, 'rgba(30, 8, 44, 0.5)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(bx, b.y, b.rx, b.ry, Math.sin(b.swayPhase) * 0.08, 0, Math.PI * 2);
          ctx.fill();

          // Knot
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.moveTo(bx - 3, b.y + b.ry);
          ctx.lineTo(bx + 3, b.y + b.ry);
          ctx.lineTo(bx, b.y + b.ry + 5);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Fireworks
      if (currentMode === 'celebration' || currentMode === 'finale') {
        if (tickCount >= nextFireworkAt && sparksRef.current.length < 240) {
          spawnBurst();
          if (currentMode === 'finale' && Math.random() > 0.35) {
            spawnBurst();
          }
          nextFireworkAt =
            tickCount + (currentMode === 'finale' ? 58 + Math.random() * 44 : 115 + Math.random() * 90);
        }
      }

      const sparks = sparksRef.current;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life += 1;
        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        sp.vx *= 0.975;
        sp.vy = sp.vy * 0.975 + 0.036;
        sp.x += sp.vx;
        sp.y += sp.vy;
        const alpha = 1 - sp.life / sp.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();
    window.addEventListener('resize', resize);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" data-testid={`backdrop-${mode}`} />;
}
