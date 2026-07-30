import { useRef, useEffect } from 'react';

interface RingParticle {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  color: string;
  opacity: number;
}

function toHsla(hsl: string, alpha: number): string {
  return hsl.replace(')', ', ' + alpha.toFixed(2) + ')').replace('hsl', 'hsla');
}

export default function EventHorizonCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (rect) {
        canvas.width = rect.width;
        canvas.height = rect.height;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: RingParticle[] = [];
    const particleCount = 300;

    for (let i = 0; i < particleCount; i++) {
      const baseRadius = Math.random() * 0.6 + 0.15;
      particles.push({
        angle: Math.random() * Math.PI * 2,
        radius: baseRadius,
        speed: (0.3 + Math.random() * 0.7) * (1 - baseRadius * 0.5),
        size: Math.random() * 2 + 0.5,
        color: Math.random() < 0.7
          ? 'hsl(' + (20 + Math.random() * 40).toFixed(0) + ', 80%, ' + (60 + Math.random() * 30).toFixed(0) + '%)'
          : 'hsl(' + (240 + Math.random() * 30).toFixed(0) + ', 70%, ' + (50 + Math.random() * 40).toFixed(0) + '%)',
        opacity: Math.random() * 0.6 + 0.2,
      });
    }

    const animate = () => {
      if (!canvas || !ctx) return;
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const maxRadius = Math.min(cx, cy) * 0.85;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw outer nebula glow
      const outerGlow = ctx.createRadialGradient(cx, cy, maxRadius * 0.05, cx, cy, maxRadius * 1.2);
      outerGlow.addColorStop(0, 'transparent');
      outerGlow.addColorStop(0.1, 'rgba(40, 10, 60, 0.25)');
      outerGlow.addColorStop(0.4, 'rgba(80, 20, 40, 0.15)');
      outerGlow.addColorStop(0.7, 'rgba(20, 10, 40, 0.08)');
      outerGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = outerGlow;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw accretion disk particles
      for (const p of particles) {
        p.angle += p.speed * 0.008;
        const r = p.radius * maxRadius;
        const x = cx + Math.cos(p.angle) * r;
        const y = cy + Math.sin(p.angle) * r * 0.35;

        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = toHsla(p.color, p.opacity);
        ctx.fill();

        // Motion trail glow for larger particles
        if (p.size > 1.2) {
          ctx.beginPath();
          ctx.arc(x, y, p.size * 2.5, 0, Math.PI * 2);
          const glow = ctx.createRadialGradient(x, y, 0, x, y, p.size * 2.5);
          glow.addColorStop(0, toHsla(p.color, p.opacity * 0.3));
          glow.addColorStop(1, 'transparent');
          ctx.fillStyle = glow;
          ctx.fill();
        }
      }

      // Draw event horizon (dark center)
      const ehGradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxRadius * 0.08);
      ehGradient.addColorStop(0, 'rgba(0, 0, 0, 1)');
      ehGradient.addColorStop(0.5, 'rgba(5, 0, 10, 0.95)');
      ehGradient.addColorStop(1, 'rgba(10, 0, 20, 0)');
      ctx.fillStyle = ehGradient;
      ctx.beginPath();
      ctx.arc(cx, cy, maxRadius * 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Photon ring
      ctx.beginPath();
      ctx.arc(cx, cy, maxRadius * 0.1, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 200, 100, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, maxRadius * 0.12, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 180, 60, 0.2)';
      ctx.lineWidth = 3;
      ctx.stroke();

      animRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resize);
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full"
      style={{ background: 'black' }}
    />
  );
}
