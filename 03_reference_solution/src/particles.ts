export type ForceMode = "Vortex" | "Attractor" | "Wave";

export interface ParticleState {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  radius: number;
  color: string;
  energyMj: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTE = ["#38BDF8", "#2DD4BF", "#A855F7", "#F59E0B", "#60A5FA"];

export function simulateParticles(
  seed: number,
  count: number,
  mode: ForceMode,
  timeSec: number,
): ParticleState[] {
  const rng = mulberry32(seed * 997 + count * 31);
  const cx = 430;
  const cy = 220;
  const dt = 0.25;
  const tPrev = Math.max(0, timeSec - dt);

  const posAt = (
    angle0: number,
    r0: number,
    speed: number,
    phase0: number,
    t: number,
  ): { x: number; y: number } => {
    if (mode === "Vortex") {
      const ang = angle0 + t * speed * (1.2 + (220 - r0) / 260);
      const rad = Math.max(24, r0 + 28 * Math.sin(t * 0.9 + phase0));
      return {
        x: Number((cx + Math.cos(ang) * rad * 1.45).toFixed(2)),
        y: Number((cy + Math.sin(ang) * rad * 0.85).toFixed(2)),
      };
    }
    if (mode === "Attractor") {
      const prog = t / 8.0;
      const pull = 1 - 0.55 * prog;
      const ang = angle0 + t * speed * 0.7;
      return {
        x: Number((cx + Math.cos(ang) * r0 * pull * 1.5).toFixed(2)),
        y: Number((cy + Math.sin(ang) * r0 * pull * 0.95).toFixed(2)),
      };
    }
    // Wave mode
    const baseX = 70 + ((angle0 / (Math.PI * 2)) * 720 + t * speed * 42) % 720;
    const baseY = cy + Math.sin(baseX * 0.015 + t * 1.8 + phase0) * (40 + r0 * 0.45);
    return { x: Number(baseX.toFixed(2)), y: Number(baseY.toFixed(2)) };
  };

  const out: ParticleState[] = [];
  for (let i = 0; i < count; i++) {
    const angle0 = rng() * Math.PI * 2;
    const r0 = 42 + rng() * 145;
    const speed = 0.55 + rng() * 1.15;
    const phase0 = rng() * Math.PI * 2;
    const radius = Number((3.2 + rng() * 3.6).toFixed(1));
    const color = PALETTE[i % PALETTE.length];
    const cur = posAt(angle0, r0, speed, phase0, timeSec);
    const prev = posAt(angle0, r0, speed, phase0, tPrev);
    const dist = Math.hypot(cur.x - prev.x, cur.y - prev.y);
    const energyMj = Number((12 + dist * 1.8 + (i % 5)).toFixed(1));
    out.push({
      id: i + 1,
      x: cur.x,
      y: cur.y,
      prevX: prev.x,
      prevY: prev.y,
      radius,
      color,
      energyMj,
    });
  }
  return out;
}

export function getPhaseMeta(timeSec: number): { label: string; tag: string; pct: number } {
  if (timeSec < 1.5) return { label: "Emission", tag: "EMISSION", pct: 10 };
  if (timeSec < 3.5) return { label: "Acceleration", tag: "ACCELERATION", pct: 32 };
  if (timeSec < 5.5) return { label: "Resonance", tag: "RESONANCE", pct: 58 };
  if (timeSec < 7.5) return { label: "Dispersion", tag: "DISPERSION", pct: 82 };
  return { label: "Equilibrium", tag: "EQUILIBRIUM", pct: 100 };
}
