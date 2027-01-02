import { useEffect, useRef } from 'react';

type P = [number, number, number];

// A cut diamond: flat table on top, ring of facets, point at the bottom.
const SIDES = 8;
const ring = (r: number, y: number, turn = 0): P[] => Array.from({ length: SIDES }, (_, i) => {
  const a = (i + turn) / SIDES * Math.PI * 2;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
});
const top = ring(0.56, -0.55, 0.5);
const girdle = ring(1, -0.15);
const tip: P = [0, 0.95, 0];
const faces: P[][] = [top];
for (let i = 0; i < SIDES; i++) {
  const j = (i + 1) % SIDES;
  faces.push([top[i], girdle[j], girdle[i]], [top[i], top[j], girdle[j]], [girdle[i], girdle[j], tip]);
}

// Outward normal of each face, worked out once.
const normals = faces.map(f => {
  const [a, b, c] = f;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n: P = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const mid = f.reduce((s, p) => [s[0] + p[0] / f.length, s[1] + p[1] / f.length, s[2] + p[2] / f.length], [0, 0, 0]);
  if (n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0) n = [-n[0], -n[1], -n[2]];
  const len = Math.hypot(...n) || 1;
  return [n[0] / len, n[1] / len, n[2] / len] as P;
});

export function Background3D() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let w = 0, h = 0, frame = 0, last = -100;
    const rand = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

    function draw(time: number) {
      const t = time / 1000;
      ctx!.clearRect(0, 0, w, h);
      const count = w < 700 ? 16 : 30;
      for (let i = 0; i < count; i++) {
        const depth = rand(i, 1);                       // 0 far, 1 near
        const size = 8 + depth * depth * (w < 700 ? 26 : 38);
        const span = h + size * 4;
        const y = ((rand(i, 2) * span - t * (8 + depth * 18)) % span + span) % span - size * 2;
        // keep most diamonds near the sides, where they do not sit under the text
        const side = rand(i, 3) < 0.5 ? rand(i, 4) * 0.28 : 1 - rand(i, 4) * 0.28;
        const x = (i % 3 === 0 ? rand(i, 4) : side) * w + Math.sin(t * 0.5 + i) * 10;
        const spin = t * (0.35 + rand(i, 5) * 0.6) + i;
        const tilt = 0.32 + Math.sin(t * 0.4 + i * 2) * 0.18;
        const lean = (rand(i, 6) - 0.5) * 0.7;
        const turn = ([px, py, pz]: P): P => {
          const x1 = px * Math.cos(spin) + pz * Math.sin(spin), z1 = pz * Math.cos(spin) - px * Math.sin(spin);
          const y2 = py * Math.cos(tilt) + z1 * Math.sin(tilt), z2 = z1 * Math.cos(tilt) - py * Math.sin(tilt);
          return [x1 * Math.cos(lean) - y2 * Math.sin(lean), x1 * Math.sin(lean) + y2 * Math.cos(lean), z2];
        };
        ctx!.globalAlpha = 0.14 + depth * 0.4;
        for (let f = 0; f < faces.length; f++) {
          const n = turn(normals[f]);
          if (n[2] <= 0) continue;                      // facing away
          const light = Math.max(0, n[0] * -0.4 + n[1] * -0.55 + n[2] * 0.73);
          const shine = Math.pow(light, 3);
          ctx!.fillStyle = `hsl(${212 - light * 24} ${85 + shine * 15}% ${22 + light * 38 + shine * 30}%)`;
          ctx!.strokeStyle = 'rgba(205,245,255,.55)';
          ctx!.lineWidth = 0.7;
          ctx!.beginPath();
          faces[f].forEach((p, k) => { const q = turn(p); ctx![k ? 'lineTo' : 'moveTo'](x + q[0] * size, y + q[1] * size); });
          ctx!.closePath();
          ctx!.fill();
          ctx!.stroke();
        }
      }
      ctx!.fillStyle = '#ffd76a';
      for (let i = 0; i < 28; i++) {
        ctx!.globalAlpha = Math.max(0, Math.sin(t * (0.8 + rand(i, 8)) + i * 3)) * 0.7;
        ctx!.beginPath();
        ctx!.arc(rand(i, 9) * w, rand(i, 10) * h, 0.6 + rand(i, 11) * 1.3, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.globalAlpha = 1;
    }

    // about 30 frames a second is enough for slow movement and saves battery
    function loop(time: number) {
      if (time - last >= 32) { last = time; draw(time); }
      frame = requestAnimationFrame(loop);
    }
    function start() {
      cancelAnimationFrame(frame);
      if (still.matches) draw(4000);
      else if (!document.hidden) frame = requestAnimationFrame(loop);
    }
    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas!.width = w * ratio; canvas!.height = h * ratio;
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
      last = -100;
      if (still.matches) draw(4000);
    }
    resize(); start();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', start);
    still.addEventListener('change', start);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', start);
      still.removeEventListener('change', start);
    };
  }, []);
  return <canvas ref={ref} className="bg-3d" aria-hidden="true" />;
}
