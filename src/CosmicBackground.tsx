import { useRef, useEffect } from 'react';

interface Star {
  x: number;
  y: number;
  z: number;
  radius: number;
  opacity: number;
  twinkleSpeed: number;
  twinklePhase: number;
  color: string;
}

interface NebulaParticle {
  x: number;
  y: number;
  radius: number;
  color: string;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  trail: { x: number; y: number }[];
}

const STAR_COLORS = [
  'rgba(255, 255, 255, 0.9)',
  'rgba(200, 220, 255, 0.85)',
  'rgba(255, 240, 200, 0.8)',
  'rgba(180, 200, 255, 0.75)',
  'rgba(255, 200, 220, 0.7)',
];

const NEBULA_COLORS = [
  'rgba(80, 30, 120, 0.03)',
  'rgba(20, 40, 100, 0.03)',
  'rgba(100, 20, 80, 0.03)',
  'rgba(10, 60, 120, 0.02)',
  'rgba(60, 10, 100, 0.03)',
];

interface CosmicBackgroundProps {
  starCount?: number;
  nebulaCount?: number;
  speed?: number;
  className?: string;
}

function replaceAlpha(color: string, alpha: number): string {
  return color.replace(/[\d.]+\)$/, alpha.toFixed(2) + ')');
}

export default function CosmicBackground({
  starCount = 400,
  nebulaCount = 8,
  speed = 0.3,
  className = '',
}: CosmicBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<Star[]>([]);
  const nebulaRef = useRef<NebulaParticle[]>([]);
  const shootingStarsRef = useRef<ShootingStar[]>([]);
  const animRef = useRef<number>(0);
  const timeRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Initialize stars
    const stars: Star[] = [];
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        z: Math.random() * 3 + 0.5,
        radius: Math.random() * 1.8 + 0.2,
        opacity: Math.random() * 0.5 + 0.5,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        twinklePhase: Math.random() * Math.PI * 2,
        color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
      });
    }
    starsRef.current = stars;

    // Initialize nebula particles
    const nebulae: NebulaParticle[] = [];
    for (let i = 0; i < nebulaCount; i++) {
      nebulae.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        radius: Math.random() * 200 + 100,
        color: NEBULA_COLORS[Math.floor(Math.random() * NEBULA_COLORS.length)],
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15,
        life: 1,
        maxLife: 1,
      });
    }
    nebulaRef.current = nebulae;

    const animate = () => {
      if (!canvas || !ctx) return;
      timeRef.current += 0.016;
      const t = timeRef.current;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw nebula background fill
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw nebula clouds
      for (const n of nebulaRef.current) {
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < -n.radius) n.x = canvas.width + n.radius;
        if (n.x > canvas.width + n.radius) n.x = -n.radius;
        if (n.y < -n.radius) n.y = canvas.height + n.radius;
        if (n.y > canvas.height + n.radius) n.y = -n.radius;

        const gradient = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.radius);
        gradient.addColorStop(0, n.color.replace('0.03', '0.06'));
        gradient.addColorStop(0.4, n.color);
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        ctx.fillRect(n.x - n.radius, n.y - n.radius, n.radius * 2, n.radius * 2);
      }

      // Draw stars
      for (const star of starsRef.current) {
        const depthFactor = star.z / 3;
        const twinkle = Math.sin(t * star.twinkleSpeed * 100 + star.twinklePhase) * 0.3 + 0.7;
        const alpha = star.opacity * twinkle * depthFactor;

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius * depthFactor, 0, Math.PI * 2);
        ctx.fillStyle = replaceAlpha(star.color, alpha);
        ctx.fill();

        // Glow for bright stars
        if (star.z > 2 && alpha > 0.6) {
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.radius * depthFactor * 3, 0, Math.PI * 2);
          const glow = ctx.createRadialGradient(
            star.x, star.y, 0,
            star.x, star.y, star.radius * depthFactor * 3
          );
          glow.addColorStop(0, replaceAlpha(star.color, alpha * 0.3));
          glow.addColorStop(1, 'transparent');
          ctx.fillStyle = glow;
          ctx.fill();
        }

        // Slight movement for depth effect
        star.y -= speed * 0.3 * depthFactor;
        if (star.y < -5) {
          star.y = canvas.height + 5;
          star.x = Math.random() * canvas.width;
        }
      }

      // Shooting stars
      if (Math.random() < 0.003 && shootingStarsRef.current.length < 2) {
        const startX = Math.random() * canvas.width * 0.8;
        const startY = Math.random() * canvas.height * 0.3;
        shootingStarsRef.current.push({
          x: startX,
          y: startY,
          vx: 6 + Math.random() * 4,
          vy: 4 + Math.random() * 3,
          life: 1,
          maxLife: 1,
          trail: [],
        });
      }

      for (let i = shootingStarsRef.current.length - 1; i >= 0; i--) {
        const ss = shootingStarsRef.current[i];
        ss.life -= 0.008;
        ss.x += ss.vx;
        ss.y += ss.vy;
        ss.trail.push({ x: ss.x, y: ss.y });
        if (ss.trail.length > 30) ss.trail.shift();

        if (ss.life <= 0) {
          shootingStarsRef.current.splice(i, 1);
          continue;
        }

        // Draw trail
        if (ss.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(ss.trail[0].x, ss.trail[0].y);
          for (let j = 1; j < ss.trail.length; j++) {
            ctx.lineTo(ss.trail[j].x, ss.trail[j].y);
          }
          ctx.strokeStyle = 'rgba(255, 255, 255, ' + (ss.life * 0.8).toFixed(2) + ')';
          ctx.lineWidth = 1.5;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Draw head
        ctx.beginPath();
        ctx.arc(ss.x, ss.y, 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, ' + ss.life.toFixed(2) + ')';
        ctx.fill();
      }

      animRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resize);
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [starCount, nebulaCount, speed]);

  return (
    <canvas
      ref={canvasRef}
      className={'fixed inset-0 w-full h-full ' + className}
      style={{ background: 'transparent' }}
    />
  );
}
