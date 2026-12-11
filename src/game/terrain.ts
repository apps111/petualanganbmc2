import { BMC_STATIONS } from './bmcData';

export interface Plateau {
  x: number;
  z: number;
  radius: number;
  height: number;
  blend: number;
}

// Smoothstep utility
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function distToSegmentSq(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const abx = bx - ax;
  const abz = bz - az;
  const apx = px - ax;
  const apz = pz - az;
  const abLenSq = abx * abx + abz * abz;
  if (abLenSq === 0) return apx * apx + apz * apz;
  const t = Math.max(0, Math.min(1, (apx * abx + apz * abz) / abLenSq));
  const cx = ax + abx * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz;
}

// Key flat plateaus so spawn, crossroads, and all 9 monuments sit flush on solid ground
export const PLATEAUS: Plateau[] = [
  // Harbor Spawn Plaza
  { x: 0, z: 22, radius: 6.5, height: 2.2, blend: 4.5 },
  // Central Lighthouse Crossroads
  { x: 0, z: 4, radius: 7.5, height: 2.8, blend: 5.0 },
  // Lighthouse Knoll
  { x: 0, z: -4, radius: 4.0, height: 3.4, blend: 3.5 },
  // West Route: Station 1 (CS), West Lagoon Bank, Station 2 (VP), Station 3 (CH)
  { x: -14, z: 12, radius: 4.5, height: 2.2, blend: 3.0 },
  { x: -12, z: 4, radius: 4.0, height: 2.3, blend: 3.0 },
  { x: -27, z: 4, radius: 4.5, height: 2.5, blend: 3.0 },
  { x: -34, z: 4, radius: 5.5, height: 3.4, blend: 4.0 },
  { x: -30, z: -16, radius: 5.2, height: 3.8, blend: 4.0 },
  // North Route: Station 4 (CR), Bridge South/North, Station 5 (RS), Station 6 (KR)
  { x: -9, z: -10, radius: 4.5, height: 3.2, blend: 3.2 },
  { x: 0, z: -10, radius: 4.2, height: 3.1, blend: 3.0 },
  { x: 0, z: -26, radius: 5.0, height: 3.2, blend: 3.5 },
  { x: 0, z: -34, radius: 5.5, height: 3.6, blend: 4.0 },
  { x: -14, z: -42, radius: 5.5, height: 5.2, blend: 4.5 },
  // East Route: Station 7 (KA), Terraces, Station 8 (KP), Station 9 (C$)
  { x: 16, z: 10, radius: 4.8, height: 2.4, blend: 3.5 },
  { x: 14, z: 2, radius: 4.0, height: 2.5, blend: 3.0 },
  { x: 34, z: 2, radius: 5.5, height: 4.2, blend: 4.2 },
  { x: 30, z: -20, radius: 5.5, height: 4.6, blend: 4.2 },
];

// Path segments that connect plateaus cleanly
const PATH_SEGMENTS: Array<[number, number, number, number, number, number]> = [
  // Spawn -> Central Crossroads
  [0, 22, 0, 4, 3.2, 2.5],
  // Central -> West Pier -> CS
  [0, 4, -12, 4, 2.8, 2.3],
  [-12, 4, -14, 12, 2.5, 2.2],
  // West Bank -> VP -> CH
  [-27, 4, -34, 4, 2.8, 3.0],
  [-34, 4, -30, -16, 2.8, 3.6],
  // Central -> North Bridgehead & CR
  [0, 4, 0, -10, 2.8, 3.0],
  [0, -10, -9, -10, 2.5, 3.15],
  // North Meadow -> RS -> KR
  [0, -26, 0, -34, 3.2, 3.4],
  [0, -34, -14, -42, 3.0, 4.4],
  // Central -> East Workshop & KA -> Stepped Slope -> KP
  [0, 4, 14, 2, 2.8, 2.6],
  [14, 2, 16, 10, 2.5, 2.45],
  [14, 2, 34, 2, 3.0, 3.3],
  // East Mountain Trail backup along ridge
  [34, 2, 34, -4, 2.8, 4.2],
  [30, -16, 30, -20, 2.8, 4.6],
];

// Deterministic procedural island terrain height at world (x, z)
export function groundHeightAt(x: number, z: number): number {
  // Base island radial falloff (elliptical archipelago)
  const nx = x / 48;
  const nz = z / 52;
  const r2 = nx * nx + nz * nz;
  const islandMask = 1 - smoothstep(0.48, 1.12, r2);

  // Rolling organic hills (zero external noise deps)
  const hill1 = Math.sin(x * 0.085 + 0.4) * Math.cos(z * 0.075 - 0.3) * 1.4;
  const hill2 = Math.sin(x * 0.19 - z * 0.15) * 0.45;
  const ridgeEast = smoothstep(10, 36, x) * 2.1;
  const ridgeNorth = smoothstep(-24, -46, z) * 2.2;

  let h = -2.8 + islandMask * (4.9 + hill1 + hill2 + ridgeEast + ridgeNorth);

  // Carve West Turquoise Lagoon channel (x between -24.5 and -15.5, z between -12 and 16)
  if (x > -25.5 && x < -14.5 && z > -14 && z < 16) {
    const channelX = 1 - smoothstep(2.2, 5.2, Math.abs(x - -20));
    const channelZ = 1 - smoothstep(9.0, 14.0, Math.abs(z - 1));
    h -= channelX * channelZ * 4.2;
  }

  // Carve North Canyon Gorge under suspension bridge (z between -22 and -13, x between -12 and 12)
  if (z > -24 && z < -12 && x > -14 && x < 14) {
    const gorgeZ = 1 - smoothstep(2.5, 5.2, Math.abs(z - -17.5));
    const gorgeX = 1 - smoothstep(7.0, 13.5, Math.abs(x));
    h -= gorgeZ * gorgeX * 5.2;
  }

  // Carve East Mineral Fissure before Cost Structure (z between -14 and -5, x between 22 and 40)
  if (z > -15 && z < -4 && x > 21 && x < 41) {
    const fissZ = 1 - smoothstep(2.2, 4.5, Math.abs(z - -9.5));
    const fissX = 1 - smoothstep(6.0, 10.0, Math.abs(x - 31));
    h -= fissZ * fissX * 4.8;
  }

  // Smoothly blend in walkable trail segments
  for (let i = 0; i < PATH_SEGMENTS.length; i++) {
    const [ax, az, bx, bz, halfW, targetH] = PATH_SEGMENTS[i];
    const dSq = distToSegmentSq(x, z, ax, az, bx, bz);
    if (dSq < (halfW + 3.5) * (halfW + 3.5)) {
      const d = Math.sqrt(dSq);
      const w = 1 - smoothstep(halfW * 0.65, halfW + 3.2, d);
      h = h * (1 - w) + targetH * w;
    }
  }

  // Smoothly flatten key plateaus so monuments & spawn never tilt or float
  for (let i = 0; i < PLATEAUS.length; i++) {
    const p = PLATEAUS[i];
    const dx = x - p.x;
    const dz = z - p.z;
    const dSq = dx * dx + dz * dz;
    const maxR = p.radius + p.blend;
    if (dSq < maxR * maxR) {
      const d = Math.sqrt(dSq);
      const w = 1 - smoothstep(p.radius, maxR, d);
      h = h * (1 - w) + p.height * w;
    }
  }

  return h;
}

export interface MovingPlatformState {
  id: string;
  kind: 'raft' | 'lift' | 'bridge_plank' | 'step_stone';
  x: number;
  y: number;
  z: number;
  halfW: number;
  halfD: number;
  vx: number;
  vz: number;
}

// Evaluates dynamic platforms (moving river rafts, suspension bridge deck, stepped rocks, mountain stone lift)
export function getDynamicPlatforms(time: number): MovingPlatformState[] {
  const platforms: MovingPlatformState[] = [];

  // 1. West Lagoon Moving River Rafts (connecting x=-15 to x=-25 around z=4)
  const raft1Z = 4 + Math.sin(time * 1.15) * 3.2;
  const raft1Vz = Math.cos(time * 1.15) * 3.2 * 1.15;
  platforms.push({
    id: 'west-raft-1',
    kind: 'raft',
    x: -17.3,
    y: 0.45,
    z: raft1Z,
    halfW: 1.9,
    halfD: 2.1,
    vx: 0,
    vz: raft1Vz,
  });

  const raft2Z = 4 - Math.sin(time * 1.15) * 3.2;
  const raft2Vz = -Math.cos(time * 1.15) * 3.2 * 1.15;
  platforms.push({
    id: 'west-raft-2',
    kind: 'raft',
    x: -22.2,
    y: 0.45,
    z: raft2Z,
    halfW: 1.9,
    halfD: 2.1,
    vx: 0,
    vz: raft2Vz,
  });

  // 2. North Canyon Suspension Bridge Deck (z from -12.5 to -23.5 at x=0)
  for (let i = 0; i < 6; i++) {
    const bz = -13.2 - i * 1.85;
    const swayY = 3.12 + Math.sin(time * 2.2 + i * 0.7) * 0.09;
    platforms.push({
      id: `north-plank-${i}`,
      kind: 'bridge_plank',
      x: 0,
      y: swayY,
      z: bz,
      halfW: 2.2,
      halfD: 1.15,
      vx: 0,
      vz: 0,
    });
  }

  // 3. East Mountain Ascending Stone Terraces (x=19..28, z=2)
  const terraceHeights = [2.85, 3.35, 3.85];
  for (let i = 0; i < 3; i++) {
    platforms.push({
      id: `east-step-${i}`,
      kind: 'step_stone',
      x: 19 + i * 3.8,
      y: terraceHeights[i],
      z: 2,
      halfW: 2.1,
      halfD: 2.4,
      vx: 0,
      vz: 0,
    });
  }

  // 4. East Mineral Fissure Moving Stone Ferry Lift (x=31.5, z oscillating between -4.5 and -14.5)
  const phase = (Math.sin(time * 0.85) + 1) * 0.5;
  const liftZ = -4.5 - phase * 10.0;
  const liftVz = -Math.cos(time * 0.85) * 0.85 * 5.0;
  platforms.push({
    id: 'east-lift',
    kind: 'lift',
    x: 31.5,
    y: 4.35,
    z: liftZ,
    halfW: 2.4,
    halfD: 2.4,
    vx: 0,
    vz: liftVz,
  });

  return platforms;
}

export interface SurfaceSample {
  y: number;
  platform: MovingPlatformState | null;
  inWater: boolean;
}

export function sampleWalkableSurface(x: number, z: number, playerY: number, time: number): SurfaceSample {
  const groundY = groundHeightAt(x, z);
  let bestY = groundY;
  let bestPlatform: MovingPlatformState | null = null;

  const platforms = getDynamicPlatforms(time);
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    if (Math.abs(x - p.x) <= p.halfW && Math.abs(z - p.z) <= p.halfD) {
      if (p.y >= bestY - 0.15 && playerY >= p.y - 1.2) {
        bestY = p.y;
        bestPlatform = p;
      }
    }
  }

  const inWater = bestPlatform === null && bestY < -0.25;
  return { y: bestY, platform: bestPlatform, inWater };
}

// Returns nearest safe plateau for water/fall recovery
export function findNearestSafePlateau(x: number, z: number): Plateau {
  let best = PLATEAUS[0];
  let bestDistSq = Infinity;
  for (let i = 0; i < PLATEAUS.length; i++) {
    const p = PLATEAUS[i];
    const dx = x - p.x;
    const dz = z - p.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = p;
    }
  }
  return best;
}

export function getMonumentGroundPositions() {
  return BMC_STATIONS.map((st) => ({
    ...st,
    y: groundHeightAt(st.x, st.z),
  }));
}
