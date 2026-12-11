import { BMC_STATIONS, BmcStation } from './bmcData';

export type GamePhase = 'title' | 'playing' | 'paused' | 'challenge' | 'canvas_board' | 'gameover';

export interface ObstacleHazard {
  id: string;
  kind: 'barrel' | 'sweeper' | 'steam_vent' | 'hurdle';
  x: number;
  y: number;
  z: number;
  radius: number;
  active: boolean;
  telegraphing: boolean;
}

export interface CollectibleItem {
  id: string;
  kind: 'idea_coin' | 'coconut_energy';
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  invulnTimer: number;
  hearts: number;
  maxHearts: number;
  score: number;
  coinsCollected: number;
  wrongAnswers: number;
  totalAttempts: number;
  elapsedSeconds: number;
  walkDistance: number;
  scaleX: number;
  scaleY: number;
  hitstopTimer: number;
  trauma: number;
}

export const INITIAL_SPAWN = {
  x: 0,
  y: 2.2,
  z: 22,
  yaw: 0,
};

export function createInitialPlayerState(): PlayerState {
  return {
    x: INITIAL_SPAWN.x,
    y: INITIAL_SPAWN.y,
    z: INITIAL_SPAWN.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: INITIAL_SPAWN.yaw,
    grounded: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    invulnTimer: 0,
    hearts: 5,
    maxHearts: 5,
    score: 0,
    coinsCollected: 0,
    wrongAnswers: 0,
    totalAttempts: 0,
    elapsedSeconds: 0,
    walkDistance: 0,
    scaleX: 1,
    scaleY: 1,
    hitstopTimer: 0,
    trauma: 0,
  };
}

// Compute live positions/states of hazards at a given simulation time
export function evaluateHazards(time: number): ObstacleHazard[] {
  const hazards: ObstacleHazard[] = [];

  // West Route: Rolling market barrels sweeping back and forth across the west trail
  const barrel1X = -29.5 + Math.sin(time * 1.45) * 3.8;
  hazards.push({
    id: 'west-barrel-1',
    kind: 'barrel',
    x: barrel1X,
    y: 3.1,
    z: 4,
    radius: 0.95,
    active: true,
    telegraphing: false,
  });

  const barrel2X = -32 + Math.cos(time * 1.25) * 3.5;
  hazards.push({
    id: 'west-barrel-2',
    kind: 'barrel',
    x: barrel2X,
    y: 3.55,
    z: -6,
    radius: 0.95,
    active: true,
    telegraphing: false,
  });

  // West Route: Palm log hurdle at (-31.5, -10)
  hazards.push({
    id: 'west-hurdle-1',
    kind: 'hurdle',
    x: -31.5,
    y: 3.6,
    z: -10.5,
    radius: 1.0,
    active: true,
    telegraphing: false,
  });

  // North Route: Rotating Bamboo Windmill Sweeper tip hazards at (0, -26)
  const sweepAngle = time * 1.45;
  const armLen = 3.2;
  hazards.push({
    id: 'north-sweeper-a',
    kind: 'sweeper',
    x: Math.cos(sweepAngle) * armLen,
    y: 3.55,
    z: -26 + Math.sin(sweepAngle) * armLen,
    radius: 0.85,
    active: true,
    telegraphing: false,
  });
  hazards.push({
    id: 'north-sweeper-b',
    kind: 'sweeper',
    x: Math.cos(sweepAngle + Math.PI) * armLen,
    y: 3.55,
    z: -26 + Math.sin(sweepAngle + Math.PI) * armLen,
    radius: 0.85,
    active: true,
    telegraphing: false,
  });

  // East Route: Timed Volcanic Steam Vents (3.2s cycle: 1.5s calm, 0.8s telegraph, 0.9s active burst)
  const ventCycle = (time % 3.2) / 3.2;
  const ventTelegraph = ventCycle >= 0.47 && ventCycle < 0.72;
  const ventActive = ventCycle >= 0.72;
  hazards.push({
    id: 'east-vent-1',
    kind: 'steam_vent',
    x: 22.8,
    y: 3.35,
    z: 2,
    radius: 1.25,
    active: ventActive,
    telegraphing: ventTelegraph,
  });

  const vent2Cycle = ((time + 1.6) % 3.2) / 3.2;
  hazards.push({
    id: 'east-vent-2',
    kind: 'steam_vent',
    x: 26.6,
    y: 3.85,
    z: 2,
    radius: 1.25,
    active: vent2Cycle >= 0.72,
    telegraphing: vent2Cycle >= 0.47 && vent2Cycle < 0.72,
  });

  return hazards;
}

export function checkHazardCollision(
  player: Pick<PlayerState, 'x' | 'y' | 'z' | 'invulnTimer'>,
  hazards: ObstacleHazard[]
): ObstacleHazard | null {
  if (player.invulnTimer > 0) return null;
  for (let i = 0; i < hazards.length; i++) {
    const h = hazards[i];
    if (!h.active) continue;
    const dx = player.x - h.x;
    const dz = player.z - h.z;
    const dy = Math.abs(player.y - h.y);
    // Allow jumping cleanly over low obstacles!
    const clearHeight = h.kind === 'steam_vent' ? 2.2 : 1.05;
    if (dy < clearHeight && dx * dx + dz * dz <= (h.radius + 0.42) * (h.radius + 0.42)) {
      return h;
    }
  }
  return null;
}

export function applyJumpPhysics(
  player: PlayerState,
  jumpJustPressed: boolean,
  jumpHeld: boolean,
  dt: number
): boolean {
  const COYOTE_MAX = 0.11;
  const BUFFER_MAX = 0.13;
  const JUMP_VEL = 10.6;

  if (player.grounded) {
    player.coyoteTimer = COYOTE_MAX;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (jumpJustPressed) {
    player.jumpBufferTimer = BUFFER_MAX;
  } else {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  let jumped = false;
  if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    player.vy = JUMP_VEL;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.scaleX = 0.84;
    player.scaleY = 1.2;
    jumped = true;
  }

  // Variable jump cut if player releases Space early while ascending
  if (!jumpHeld && player.vy > 3.5) {
    player.vy *= 0.65;
  }

  return jumped;
}

export function applyDamage(
  player: PlayerState,
  knockX: number,
  knockZ: number
): { defeated: boolean } {
  if (player.invulnTimer > 0) return { defeated: false };
  player.hearts = Math.max(0, player.hearts - 1);
  player.invulnTimer = 1.35;
  player.hitstopTimer = 0.05;
  player.trauma = Math.min(1, player.trauma + 0.65);
  player.vx = knockX * 7.5;
  player.vz = knockZ * 7.5;
  player.vy = Math.max(player.vy, 5.2);
  player.grounded = false;
  return { defeated: player.hearts <= 0 };
}

export function evaluateBmcAnswer(
  station: BmcStation,
  selectedIndex: number,
  alreadyUnlocked: boolean
): {
  correct: boolean;
  pointsAwarded: number;
  explanation: string;
} {
  const correct = selectedIndex === station.correctIndex;
  if (!correct) {
    return {
      correct: false,
      pointsAwarded: 0,
      explanation: station.explanation,
    };
  }
  return {
    correct: true,
    pointsAwarded: alreadyUnlocked ? 25 : 150,
    explanation: station.explanation,
  };
}

export function isVictoryAchieved(unlockedIds: Set<string>): boolean {
  return unlockedIds.size >= BMC_STATIONS.length;
}

export function findNearestStation(
  x: number,
  z: number,
  unlockedIds: Set<string>,
  onlyLocked = false
): { station: BmcStation; distance: number } | null {
  let best: BmcStation | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < BMC_STATIONS.length; i++) {
    const s = BMC_STATIONS[i];
    if (onlyLocked && unlockedIds.has(s.id)) continue;
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best ? { station: best, distance: bestDist } : null;
}

export function calculateAccuracyPercent(totalAttempts: number, wrongAnswers: number): number {
  if (totalAttempts <= 0) return 100;
  const correct = Math.max(0, totalAttempts - wrongAnswers);
  return Math.round((correct / totalAttempts) * 100);
}
