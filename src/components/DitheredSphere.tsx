/**
 * Dithered sphere — RN port of the web app's `@paper-design/shaders-react`
 * `Dithering` component with `type="8x8"` + `shape="sphere"`.
 *
 * The web version is a continuously animated WebGL shader. In React Native
 * we pre-compute 8 phase-shifted Bayer frames at module load and cycle
 * through them with a setInterval, giving the same shimmering look without
 * per-frame compute cost. The sphere silhouette is clipped to a true circle
 * so the edge stays crisp regardless of dither density.
 */
import React, { useEffect, useMemo, useState } from 'react';
import Svg, { Circle, Defs, ClipPath, G, Rect } from 'react-native-svg';
import { colors } from '@/theme';

// Bayer 8×8 threshold matrix (values 0–63).
const BAYER_8: number[][] = [
  [0, 48, 12, 60, 3, 51, 15, 63],
  [32, 16, 44, 28, 35, 19, 47, 31],
  [8, 56, 4, 52, 11, 59, 7, 55],
  [40, 24, 36, 20, 43, 27, 39, 23],
  [2, 50, 14, 62, 1, 49, 13, 61],
  [34, 18, 46, 30, 33, 17, 45, 29],
  [10, 58, 6, 54, 9, 57, 5, 53],
  [42, 26, 38, 22, 41, 25, 37, 21],
];

const RES = 44; // grid resolution — higher = crisper rim
const FRAMES = 8;

interface Dot {
  x: number;
  y: number;
}

// Compute a single frame at the given coverage and phase offset.
// Phase shifts the Bayer cell lookup over time to create shimmer.
function computeFrame(coverage: number, phase: number): Dot[] {
  // Light vector — upper-left, slightly forward.
  const lx = -0.45;
  const ly = -0.55;
  const lz = 0.75;
  const lMag = Math.sqrt(lx * lx + ly * ly + lz * lz);
  const nlx = lx / lMag;
  const nly = ly / lMag;
  const nlz = lz / lMag;

  const dots: Dot[] = [];
  for (let y = 0; y < RES; y++) {
    for (let x = 0; x < RES; x++) {
      const nx = ((x + 0.5) / RES) * 2 - 1;
      const ny = ((y + 0.5) / RES) * 2 - 1;
      const r2 = nx * nx + ny * ny;
      // Hard circular clip — anything past r=1 is outside the sphere.
      if (r2 > 0.98) continue;
      const z = Math.sqrt(Math.max(0, 1 - r2));

      // Lambert, then a softer curve so the terminator isn't razor-thin.
      const lambert = Math.max(0, nx * nlx + ny * nly + z * nlz);
      let intensity = 0.12 + 0.9 * Math.pow(lambert, 0.55);

      // Rim falloff — pushes the outer dots darker, giving a true sphere
      // edge instead of a flat disc.
      const rim = Math.pow(1 - r2, 0.35);
      intensity *= 0.55 + 0.45 * rim;

      // Coverage knob from the web's STATE_SCALE (0.56–0.68).
      intensity *= 0.75 + 0.55 * coverage;

      if (intensity > 1) intensity = 1;

      // Bayer threshold with a phase offset so successive frames shimmer.
      const bx = (x + phase) & 7;
      const by = (y + (phase >> 1)) & 7;
      const threshold = (BAYER_8[by][bx] + 0.5) / 64;

      if (intensity > threshold) dots.push({ x, y });
    }
  }
  return dots;
}

interface Props {
  size: number;
  /** 0.5–0.75 — mirrors web STATE_SCALE. */
  coverage?: number;
  /** Dither shimmer speed in ms per frame. */
  frameMs?: number;
  color?: string;
}

export function DitheredSphere({
  size,
  coverage = 0.6,
  frameMs = 140,
  color = colors.ink,
}: Props) {
  // Pre-compute all phase frames once per coverage value. Memoized so state
  // changes don't trigger rework.
  const frames = useMemo(() => {
    const out: Dot[][] = [];
    for (let i = 0; i < FRAMES; i++) {
      out.push(computeFrame(coverage, i));
    }
    return out;
  }, [coverage]);

  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => {
      setIdx((i) => (i + 1) % FRAMES);
    }, frameMs);
    return () => clearInterval(t);
  }, [frameMs]);

  const dots = frames[idx];

  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${RES} ${RES}`}
    >
      <Defs>
        {/* Circular clip guarantees the silhouette is a true circle no
            matter what the Bayer pattern does near the rim. */}
        <ClipPath id="sphereClip">
          <Circle cx={RES / 2} cy={RES / 2} r={RES / 2 - 0.5} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#sphereClip)">
        {dots.map((d, i) => (
          <Rect
            key={i}
            // Overshoot the cell size so neighbours overlap by ~16% on all
            // sides. Without this, subpixel anti-aliasing on Android leaves
            // faint grid seams between adjacent dots.
            x={d.x - 0.08}
            y={d.y - 0.08}
            width={1.16}
            height={1.16}
            fill={color}
          />
        ))}
      </G>
    </Svg>
  );
}
