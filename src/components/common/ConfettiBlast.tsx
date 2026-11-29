import React, { useEffect, useRef } from 'react';

interface ConfettiBlastProps {
  triggerKey: number;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  aspect: number;
  color: string;
  rotation: number;
  vRot: number;
  tilt: number;
  vTilt: number;
  alpha: number;
  shape: 'rect' | 'circle';
}

const CONFETTI_COLORS = [
  '#1473E6',
  '#0EA5E9',
  '#38BDF8',
  '#10B981',
  '#34D399',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6'
];

export const ConfettiBlast: React.FC<ConfettiBlastProps> = ({ triggerKey }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!triggerKey || typeof window === 'undefined') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let secondaryTimer: ReturnType<typeof setTimeout> | null = null;
    const particles: ConfettiParticle[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const spawnSideBurst = (side: 'left' | 'right', count: number) => {
      const w = canvas.width || window.innerWidth;
      const h = canvas.height || window.innerHeight;
      const originX = side === 'left' ? 12 : w - 12;
      const originY = h * 0.68;

      for (let i = 0; i < count; i++) {
        // Left shoots up-and-right (-72 deg to -18 deg); Right shoots up-and-left (-162 deg to -108 deg)
        const baseAngle = side === 'left' ? -Math.PI * 0.27 : -Math.PI * 0.73;
        const spread = (Math.random() - 0.5) * (Math.PI * 0.28);
        const angle = baseAngle + spread;
        const speed = 11 + Math.random() * 14;

        particles.push({
          x: originX,
          y: originY + (Math.random() - 0.5) * 40,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 6 + Math.random() * 6,
          aspect: 0.45 + Math.random() * 0.45,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          tilt: Math.random() * Math.PI * 2,
          vTilt: 0.08 + Math.random() * 0.14,
          alpha: 1,
          shape: Math.random() > 0.2 ? 'rect' : 'circle'
        });
      }
    };

    // Primary dual left & right cannon blast
    spawnSideBurst('left', 75);
    spawnSideBurst('right', 75);

    // Secondary celebratory volley from both sides
    secondaryTimer = setTimeout(() => {
      spawnSideBurst('left', 50);
      spawnSideBurst('right', 50);
    }, 240);

    const gravity = 0.36;
    const drag = 0.982;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vx *= drag;
        p.vy = p.vy * drag + gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vRot;
        p.tilt += p.vTilt;

        if (p.y > canvas.height * 0.86) {
          p.alpha -= 0.035;
        }

        if (p.alpha <= 0 || p.y > canvas.height + 40) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const scaleY = Math.cos(p.tilt);
          ctx.fillRect(
            -p.size / 2,
            (-p.size * p.aspect * scaleY) / 2,
            p.size,
            Math.max(2, Math.abs(p.size * p.aspect * scaleY))
          );
        }
        ctx.restore();
      }

      if (particles.length > 0) {
        animId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      if (secondaryTimer) clearTimeout(secondaryTimer);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [triggerKey]);

  if (!triggerKey) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-50"
    />
  );
};
