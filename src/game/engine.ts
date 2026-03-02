import {
  BASE_TERRAIN_SCROLL_SPEED,
  ENEMY_SIZE,
  ENEMY_VARIANTS,
  MAX_ENEMY_HEIGHT,
  MAX_HEALTH,
  MIN_TUNNEL_GAP,
  PICKUP_SIZE,
  PLAYER_MAX_X,
  PLAYER_MIN_X,
  PLAYER_SIZE,
  PLAYER_START_X,
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
  TERRAIN_MAX_DEPTH,
  TERRAIN_MIN_DEPTH,
} from './config';

const rand = (min: number, max: number) => Math.random() * (max - min) + min;
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const getPaceMultiplier = (difficultyLevel: number) => clamp(0.72 + difficultyLevel * 0.12, 0.72, 1.65);
const LEVEL_DURATION_SECONDS = 60;
const INDOOR_MIN_DURATION = 10;
const INDOOR_MAX_DURATION = 15;
const OUTDOOR_MIN_DURATION = 18;
const OUTDOOR_MAX_DURATION = 30;
const ENV_TRANSITION_DURATION = 2.2;
const BOSS_ENTRY_X = SCREEN_WIDTH - 220;
const BOSS_PALETTES = [
  { hull: '#334155', border: '#e2e8f0', cockpit: '#7dd3fc', glow: '#38bdf8' },
  { hull: '#3f3f46', border: '#fca5a5', cockpit: '#fda4af', glow: '#fb7185' },
  { hull: '#14532d', border: '#86efac', cockpit: '#4ade80', glow: '#22c55e' },
  { hull: '#4c1d95', border: '#c4b5fd', cockpit: '#a78bfa', glow: '#8b5cf6' },
  { hull: '#78350f', border: '#fdba74', cockpit: '#fb923c', glow: '#f97316' },
];
const getTerrainDepthRange = (difficultyLevel: number) => {
  const maxDepth = clamp(58 + difficultyLevel * 14, 58, TERRAIN_MAX_DEPTH);
  return {
    min: TERRAIN_MIN_DEPTH,
    max: maxDepth,
  };
};

const intersects = (a: any, b: any) => {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
};

type ExplosionOptions = { radius?: number; life?: number; color?: string };
type EnemySpawnOptions = { variant?: (typeof ENEMY_VARIANTS)[number]; y?: number; xOffset?: number };
type TurretSpawnOptions = { attachedTo?: 'ceiling' | 'floor'; xOffset?: number };

const createExplosion = (x: number, y: number, options: ExplosionOptions = {}) => ({
  id: `exp-${Date.now()}-${Math.random()}`,
  x,
  y,
  radius: options.radius || 48,
  life: options.life || 0.34,
  maxLife: options.life || 0.34,
  color: options.color || '#fb7185',
});

const createDroppedPickup = (enemy: any) => {
  const roll = Math.random();
  const type = roll < 0.48 ? 'health' : roll < 0.72 ? 'weapon' : roll < 0.9 ? 'shield' : 'blast';
  const base = {
    id: `drop-${Date.now()}-${Math.random()}`,
    x: enemy.x + enemy.w * 0.25,
    y: enemy.y + enemy.h * 0.25,
    w: PICKUP_SIZE,
    h: PICKUP_SIZE,
    speed: 170,
    type,
  };
  if (type === 'health') {
    return { ...base, heal: 22 };
  }
  return base;
};

const createIndoorTile = (layer: number, x: number) => {
  const layerSpeedFactor = [0.34, 0.62][layer] ?? 0.5;
  const minW = layer === 0 ? 160 : 120;
  const maxW = layer === 0 ? 260 : 200;
  const minH = layer === 0 ? 110 : 84;
  const maxH = layer === 0 ? 170 : 132;
  const w = rand(minW, maxW);
  const h = rand(minH, maxH);
  const yPad = layer === 0 ? 10 : 26;
  const y = rand(yPad, SCREEN_HEIGHT - h - yPad);
  return {
    id: `indoor-${layer}-${Date.now()}-${Math.random()}`,
    layer,
    x,
    y,
    w,
    h,
    speedFactor: layerSpeedFactor,
    tone: Math.floor(rand(0, 4)),
  };
};

const createIndoorBackdrop = () => {
  const byLayer = [[], []] as any[][];
  for (let layer = 0; layer < 2; layer += 1) {
    let cursor = -40;
    while (cursor < SCREEN_WIDTH + 220) {
      const tile = createIndoorTile(layer, cursor);
      byLayer[layer].push(tile);
      cursor += tile.w - rand(28, 40);
    }
  }
  return byLayer.flat();
};

const updateIndoorBackdrop = (tiles: any[], pace: number, dt: number, fillRight = true) => {
  const byLayer = [0, 1].map((layer) =>
    tiles
      .filter((tile) => tile.layer === layer)
      .map((tile) => ({ ...tile, x: tile.x - BASE_TERRAIN_SCROLL_SPEED * tile.speedFactor * pace * dt }))
      .filter((tile) => tile.x + tile.w > -120)
  );

  if (fillRight) {
    for (let layer = 0; layer < 2; layer += 1) {
      const layerTiles = byLayer[layer];
      let cursor =
        layerTiles.length > 0
          ? layerTiles[layerTiles.length - 1].x + layerTiles[layerTiles.length - 1].w - 16
          : -40;
      while (cursor < SCREEN_WIDTH + 220) {
        const tile = createIndoorTile(layer, cursor);
        layerTiles.push(tile);
        cursor += tile.w - rand(28, 40);
      }
    }
  }

  return byLayer.flat();
};

const randomIndoorDuration = () => rand(INDOOR_MIN_DURATION, INDOOR_MAX_DURATION);
const randomOutdoorDuration = () => rand(OUTDOOR_MIN_DURATION, OUTDOOR_MAX_DURATION);

const updateEnvironment = (state: any, pace: number, dt: number) => {
  state.environmentTransition = state.environmentTransition || 'none';
  state.environmentTransitionDuration =
    state.environmentTransitionDuration || ENV_TRANSITION_DURATION;
  state.environmentTransitionTimer = state.environmentTransitionTimer || 0;
  if (state.environmentTransition === 'entering') {
    state.environmentTransitionTimer = Math.max(0, state.environmentTransitionTimer - dt);
    if (state.environmentTransitionTimer <= 0) {
      state.environmentTransition = 'none';
    }
  }

  state.environmentTimer -= dt;

  if (state.environmentMode === 'indoor') {
    state.indoorBackdrop = updateIndoorBackdrop(state.indoorBackdrop || [], pace, dt, true);
  } else if (state.environmentTransition === 'exiting') {
    state.indoorBackdrop = updateIndoorBackdrop(state.indoorBackdrop || [], pace, dt, false);
    if ((state.indoorBackdrop || []).length === 0) {
      state.environmentTransition = 'none';
      state.environmentTransitionTimer = 0;
    }
  }

  if (state.environmentTimer > 0) {
    return;
  }

  if (state.environmentMode === 'outdoor') {
    state.environmentMode = 'indoor';
    state.environmentTimer = randomIndoorDuration();
    state.indoorBackdrop = createIndoorBackdrop();
    state.environmentTransition = 'entering';
    state.environmentTransitionDuration = ENV_TRANSITION_DURATION;
    state.environmentTransitionTimer = ENV_TRANSITION_DURATION;
    return;
  }

  state.environmentMode = 'outdoor';
  state.environmentTimer = randomOutdoorDuration();
  state.environmentTransition = 'exiting';
  state.environmentTransitionDuration = ENV_TRANSITION_DURATION;
  state.environmentTransitionTimer = ENV_TRANSITION_DURATION;
};

export const createStarfield = (count: number) => {
  return Array.from({ length: count }).map((_, i) => ({
    id: `star-${i}`,
    x: rand(0, SCREEN_WIDTH),
    y: rand(0, SCREEN_HEIGHT),
    size: rand(1, 3),
    speed: rand(40, 170),
  }));
};

const createEnemy = (
  ceilingSegments,
  floorSegments,
  difficultyLevel = 0,
  options: EnemySpawnOptions = {}
) => {
  const pace = getPaceMultiplier(difficultyLevel);
  const variant = options.variant || ENEMY_VARIANTS[Math.floor(Math.random() * ENEMY_VARIANTS.length)];
  const hard = Math.random() < variant.hardChance + difficultyLevel * 0.03;
  const baseHp = variant.hp + Math.floor(difficultyLevel * 0.08);
  return {
    id: `${Date.now()}-${Math.random()}`,
    type: 'fighter',
    variant: variant.id,
    x: SCREEN_WIDTH + (options.xOffset ?? 40),
    y:
      options.y !== undefined
        ? options.y
        : ceilingSegments && floorSegments
        ? getSpawnFlightY(ceilingSegments, floorSegments, variant.size.h)
        : rand(30, SCREEN_HEIGHT - variant.size.h - 30),
    w: variant.size.w,
    h: variant.size.h,
    hp: hard ? baseHp + 1 : baseHp,
    speed: rand(variant.speed[0], variant.speed[1]) * pace * (hard ? 0.95 : 1),
    score: variant.score + Math.floor(difficultyLevel * 10) + (hard ? 36 : 0),
    shotCooldown: rand(0.5, 1.6) / (0.9 + difficultyLevel * 0.06),
    damage: variant.damage + (hard ? 4 : 0),
    hard,
  };
};

const getTerrainDepthAtX = (segments: any[], x: number) => {
  const seg = segments.find((item) => x >= item.x && x <= item.x + item.width);
  if (!seg) {
    return 40;
  }
  return seg.depth;
};

const getCorridorAtX = (ceilingSegments: any[], floorSegments: any[], x: number) => {
  const ceilingDepth = getTerrainDepthAtX(ceilingSegments, x);
  const floorDepth = getTerrainDepthAtX(floorSegments, x);
  return {
    top: ceilingDepth,
    bottom: SCREEN_HEIGHT - floorDepth,
    ceilingDepth,
    floorDepth,
  };
};

const playerHitsTerrain = (playerBox: any, ceilingSegments: any[], floorSegments: any[]) => {
  const sampleXs = [playerBox.x + 4, playerBox.x + playerBox.w * 0.5, playerBox.x + playerBox.w - 4];
  for (const x of sampleXs) {
    const corridor = getCorridorAtX(ceilingSegments, floorSegments, x);
    if (playerBox.y < corridor.top || playerBox.y + playerBox.h > corridor.bottom) {
      return true;
    }
  }
  return false;
};

const getSpawnFlightY = (ceilingSegments: any[], floorSegments: any[], entityHeight: number) => {
  const spawnX = SCREEN_WIDTH + 20;
  const corridor = getCorridorAtX(ceilingSegments, floorSegments, spawnX);
  const top = corridor.top + 10;
  const bottom = corridor.bottom - 10 - entityHeight;
  if (bottom <= top) {
    return SCREEN_HEIGHT * 0.5 - entityHeight * 0.5;
  }
  return rand(top, bottom);
};

const TURRET_BARREL_LENGTH = 18;

const getTurretPivot = (enemy: any) => {
  return {
    x: enemy.x + enemy.w * 0.5,
    y: enemy.y + enemy.h * 0.5,
  };
};

const getTurretAimDeg = (enemy: any, playerX: number, playerY: number) => {
  const pivot = getTurretPivot(enemy);
  const rawDeg = (Math.atan2(playerY - pivot.y, playerX - pivot.x) * 180) / Math.PI;
  const normalizedDeg = rawDeg < 0 ? rawDeg + 360 : rawDeg;
  // Turret is left-facing, so constrain sweep to 180 degrees.
  return clamp(normalizedDeg, 90, 270);
};

const getTurretMuzzle = (enemy: any) => {
  const pivot = getTurretPivot(enemy);
  const angleDeg = enemy.turretAngleDeg ?? 180;
  const angleRad = (angleDeg * Math.PI) / 180;
  return {
    x: pivot.x + Math.cos(angleRad) * (TURRET_BARREL_LENGTH * 0.5),
    y: pivot.y + Math.sin(angleRad) * (TURRET_BARREL_LENGTH * 0.5),
    angleDeg,
    angleRad,
  };
};

const createTurretEnemy = (
  ceilingSegments,
  floorSegments,
  difficultyLevel = 0,
  options: TurretSpawnOptions = {}
) => {
  const pace = getPaceMultiplier(difficultyLevel);
  const hard = Math.random() > 0.58;
  const attachedTo = options.attachedTo || (Math.random() > 0.5 ? 'ceiling' : 'floor');
  const turretHeight = 34;
  const spawnX = SCREEN_WIDTH + (options.xOffset ?? 44);
  const corridor = getCorridorAtX(ceilingSegments, floorSegments, spawnX);
  const y =
    attachedTo === 'ceiling'
      ? corridor.ceilingDepth - 2
      : SCREEN_HEIGHT - corridor.floorDepth - turretHeight + 2;

  return {
    id: `${Date.now()}-${Math.random()}`,
    type: 'turret',
    x: spawnX,
    y,
    w: 44,
    h: turretHeight,
    hp: hard ? 6 + Math.floor(difficultyLevel * 0.18) : 4 + Math.floor(difficultyLevel * 0.12),
    speed: BASE_TERRAIN_SCROLL_SPEED * pace,
    score: hard ? 320 : 180,
    shotCooldown: rand(0.6, 1.4) / (0.92 + difficultyLevel * 0.08),
    damage: hard ? 20 : 12,
    hard,
    attachedTo,
  };
};

const createBossEnemy = (level: number) => {
  const palette = BOSS_PALETTES[(level - 1) % BOSS_PALETTES.length];
  return {
    id: `boss-${level}-${Date.now()}-${Math.random()}`,
    type: 'boss',
    x: SCREEN_WIDTH + 160,
    y: SCREEN_HEIGHT * 0.5 - 66,
    w: 184,
    h: 132,
    hp: 70 + (level - 1) * 20,
    maxHp: 70 + (level - 1) * 20,
    speed: 120,
    score: 2200 + level * 620,
    shotCooldown: 1.35,
    damage: 16 + level * 2,
    bossPalette: palette,
    hard: true,
  };
};

const createMetalSegment = (type: string, x: number, difficultyLevel = 0) => {
  const width = rand(95, 170);
  const tone = Math.floor(rand(0, 4));
  const ridge = Math.floor(rand(2, 6));
  const range = getTerrainDepthRange(difficultyLevel);
  const depth = rand(range.min, range.max);

  return {
    id: `${type}-${Date.now()}-${Math.random()}`,
    type,
    x,
    width,
    depth,
    tone,
    ridge,
  };
};

const createMetalTrack = (type: string, difficultyLevel = 0) => {
  const range = getTerrainDepthRange(difficultyLevel);
  const segments = { ceiling: [], floor: [] };
  let cursor = -20;
  let prevCeilingDepth = range.min + 20;
  let prevFloorDepth = range.min + 26;

  while (cursor < SCREEN_WIDTH + 220) {
    const template = createMetalSegment(type, cursor, difficultyLevel);
    const width = template.width;
    let ceilingDepth = clamp(
      prevCeilingDepth + rand(-32, 32),
      range.min,
      range.max
    );
    let floorDepth = clamp(
      prevFloorDepth + rand(-32, 32),
      range.min,
      range.max
    );

    const gap = SCREEN_HEIGHT - ceilingDepth - floorDepth;
    if (gap < MIN_TUNNEL_GAP) {
      const overflow = MIN_TUNNEL_GAP - gap;
      if (ceilingDepth >= floorDepth) {
        ceilingDepth = Math.max(TERRAIN_MIN_DEPTH, ceilingDepth - overflow);
      } else {
        floorDepth = Math.max(TERRAIN_MIN_DEPTH, floorDepth - overflow);
      }
    }

    const correctedGap = SCREEN_HEIGHT - ceilingDepth - floorDepth;
    if (correctedGap < MIN_TUNNEL_GAP) {
      const needed = MIN_TUNNEL_GAP - correctedGap;
      ceilingDepth = Math.max(TERRAIN_MIN_DEPTH, ceilingDepth - needed * 0.5);
      floorDepth = Math.max(TERRAIN_MIN_DEPTH, floorDepth - needed * 0.5);
    }

    segments.ceiling.push({ ...template, type: 'ceiling', width, depth: ceilingDepth });
    segments.floor.push({ ...template, type: 'floor', width, depth: floorDepth });

    prevCeilingDepth = ceilingDepth;
    prevFloorDepth = floorDepth;
    cursor += width - 2;
  }

  return segments;
};

const updateMetalTrack = (ceilingSegments: any[], floorSegments: any[], difficultyLevel: number, dt: number) => {
  const pace = getPaceMultiplier(difficultyLevel);
  const scrollSpeed = BASE_TERRAIN_SCROLL_SPEED * pace;
  const range = getTerrainDepthRange(difficultyLevel);
  const movedCeiling = ceilingSegments
    .map((seg) => ({ ...seg, x: seg.x - scrollSpeed * dt }))
    .filter((seg) => seg.x + seg.width > -40);
  const movedFloor = floorSegments
    .map((seg) => ({ ...seg, x: seg.x - scrollSpeed * dt }))
    .filter((seg) => seg.x + seg.width > -40);

  let cursor =
    movedCeiling.length > 0
      ? movedCeiling[movedCeiling.length - 1].x + movedCeiling[movedCeiling.length - 1].width
      : -20;
  let prevCeilingDepth =
    movedCeiling.length > 0 ? movedCeiling[movedCeiling.length - 1].depth : range.min + 20;
  let prevFloorDepth =
    movedFloor.length > 0 ? movedFloor[movedFloor.length - 1].depth : range.min + 26;

  while (cursor < SCREEN_WIDTH + 220) {
    const template = createMetalSegment('ceiling', cursor, difficultyLevel);
    const width = template.width;
    let ceilingDepth = clamp(
      prevCeilingDepth + rand(-30, 30),
      range.min,
      range.max
    );
    let floorDepth = clamp(
      prevFloorDepth + rand(-30, 30),
      range.min,
      range.max
    );
    const gap = SCREEN_HEIGHT - ceilingDepth - floorDepth;
    if (gap < MIN_TUNNEL_GAP) {
      const overflow = MIN_TUNNEL_GAP - gap;
      if (ceilingDepth >= floorDepth) {
        ceilingDepth = Math.max(TERRAIN_MIN_DEPTH, ceilingDepth - overflow);
      } else {
        floorDepth = Math.max(TERRAIN_MIN_DEPTH, floorDepth - overflow);
      }
    }

    const ceilingSeg = { ...template, type: 'ceiling', width, depth: ceilingDepth };
    const floorSeg = { ...template, type: 'floor', width, depth: floorDepth };
    movedCeiling.push(ceilingSeg);
    movedFloor.push(floorSeg);
    prevCeilingDepth = ceilingDepth;
    prevFloorDepth = floorDepth;
    cursor += width - 2;
  }

  return { ceiling: movedCeiling, floor: movedFloor };
};

const planNextWave = (state: any, difficultyLevel: number) => {
  const spawnX = SCREEN_WIDTH + 36;
  const corridor = getCorridorAtX(state.ceilingSegments, state.floorSegments, spawnX);
  const safeTop = corridor.top + 10;
  const safeBottom = corridor.bottom - MAX_ENEMY_HEIGHT - 10;
  const laneMid = clamp((safeTop + safeBottom) * 0.5, safeTop, safeBottom);
  const laneTop = clamp(laneMid - 52, safeTop, safeBottom);
  const laneBottom = clamp(laneMid + 52, safeTop, safeBottom);
  const waveRoll = Math.random();
  const queue = [];

  if (waveRoll < 0.36) {
    // Vertical formation of fighters.
    const count = difficultyLevel >= 4 ? 5 : 4;
    const startY = clamp(laneMid - ((count - 1) * 34) / 2, safeTop, safeBottom);
    for (let i = 0; i < count; i += 1) {
      queue.push({
        delay: i * 0.22,
        spawn: {
          kind: 'fighter',
          variant: i % 2 === 0 ? 'scout' : 'fighter',
          y: clamp(startY + i * 34, safeTop, safeBottom),
        },
      });
    }
    return queue;
  }

  if (waveRoll < 0.62) {
    // Turret pair wave.
    queue.push({ delay: 0, spawn: { kind: 'turret', attachedTo: 'ceiling' } });
    queue.push({ delay: 0.28, spawn: { kind: 'turret', attachedTo: 'floor' } });
    if (difficultyLevel >= 3) {
      queue.push({ delay: 0.56, spawn: { kind: 'fighter', y: laneMid } });
    }
    return queue;
  }

  if (waveRoll < 0.82) {
    // Mixed squadron.
    queue.push({ delay: 0, spawn: { kind: 'fighter', variant: 'scout', y: laneTop } });
    queue.push({ delay: 0.22, spawn: { kind: 'fighter', variant: 'bomber', y: laneBottom } });
    queue.push({
      delay: 0.48,
      spawn: { kind: 'turret', attachedTo: Math.random() > 0.5 ? 'ceiling' : 'floor' },
    });
    queue.push({ delay: 0.72, spawn: { kind: 'fighter', variant: 'fighter', y: laneMid } });
    return queue;
  }

  // Staggered V-like squadron.
  const offsets = [0, -46, 46, -86, 86];
  for (let i = 0; i < offsets.length; i += 1) {
    queue.push({
      delay: i * 0.18,
      spawn: { kind: 'fighter', y: clamp(laneMid + offsets[i], safeTop, safeBottom) },
    });
  }
  if (difficultyLevel >= 5) {
    queue.push({
      delay: 0.52,
      spawn: { kind: 'turret', attachedTo: Math.random() > 0.5 ? 'ceiling' : 'floor' },
    });
  }
  return queue;
};

const spawnFromWaveInstruction = (state: any, instruction: any, difficultyLevel: number) => {
  if (instruction.kind === 'turret') {
    return createTurretEnemy(state.ceilingSegments, state.floorSegments, difficultyLevel, {
      attachedTo: instruction.attachedTo,
      xOffset: instruction.xOffset,
    });
  }

  return createEnemy(state.ceilingSegments, state.floorSegments, difficultyLevel, {
    variant: ENEMY_VARIANTS.find((v) => v.id === instruction.variant),
    y: instruction.y,
    xOffset: instruction.xOffset,
  });
};

export const createGameState = () => ({
  ...(() => {
    const terrain = createMetalTrack('ceiling', 0);
    return {
      ceilingSegments: terrain.ceiling,
      floorSegments: terrain.floor,
    };
  })(),
  elapsedTime: 0,
  playerX: PLAYER_START_X,
  playerY: SCREEN_HEIGHT * 0.5 - PLAYER_SIZE.h / 2,
  playerHealth: MAX_HEALTH,
  score: 0,
  level: 1,
  levelTimer: LEVEL_DURATION_SECONDS,
  bossActive: false,
  weaponTimer: 0,
  shieldTimer: 0,
  fireCooldown: 0,
  spawnCooldown: 0.9,
  spawnQueue: [],
  environmentMode: 'outdoor',
  environmentTimer: randomOutdoorDuration(),
  indoorBackdrop: [],
  environmentTransition: 'none',
  environmentTransitionDuration: ENV_TRANSITION_DURATION,
  environmentTransitionTimer: 0,
  playerDead: false,
  gameOverDelay: 0,
  gameOverHandled: false,
  enemies: [],
  bullets: [],
  enemyBullets: [],
  pickups: [],
  explosions: [],
});

export const createDemoState = () => ({
  ...(() => {
    const terrain = createMetalTrack('ceiling', 0);
    return {
      ceilingSegments: terrain.ceiling,
      floorSegments: terrain.floor,
    };
  })(),
  t: 0,
  playerX: PLAYER_START_X,
  playerY: SCREEN_HEIGHT * 0.5 - PLAYER_SIZE.h / 2,
  playerDead: false,
  shieldTimer: 0,
  fireCooldown: 0,
  spawnCooldown: 0.5,
  spawnQueue: [],
  environmentMode: 'outdoor',
  environmentTimer: randomOutdoorDuration(),
  indoorBackdrop: [],
  environmentTransition: 'none',
  environmentTransitionDuration: ENV_TRANSITION_DURATION,
  environmentTransitionTimer: 0,
  enemies: [],
  bullets: [],
  enemyBullets: [],
  pickups: [],
  explosions: [],
});


export function updateStars(stars: any[], dt: number, paceMultiplier = 1) {
  if (paceMultiplier <= 0) {
    return;
  }
  for (const star of stars) {
    star.x -= star.speed * dt * paceMultiplier;
    if (star.x < -4) {
      star.x = SCREEN_WIDTH + rand(0, 40);
      star.y = rand(0, SCREEN_HEIGHT);
      star.speed = rand(40, 170);
      star.size = rand(1, 3);
    }
  }
}

export function updateDemo(state: any, dt: number) {
  state.t += dt;
  const nextTerrain = updateMetalTrack(
    state.ceilingSegments || [],
    state.floorSegments || [],
    0,
    dt
  );
  state.ceilingSegments = nextTerrain.ceiling;
  state.floorSegments = nextTerrain.floor;
  updateEnvironment(state, 0.85, dt);
  state.playerX = PLAYER_START_X + Math.sin(state.t * 0.9) * 36;
  const demoCorridor = getCorridorAtX(
    state.ceilingSegments,
    state.floorSegments,
    state.playerX + PLAYER_SIZE.w * 0.5
  );
  const demoCenter = (demoCorridor.top + demoCorridor.bottom) * 0.5 - PLAYER_SIZE.h * 0.5;
  const swing = Math.min(42, (demoCorridor.bottom - demoCorridor.top - PLAYER_SIZE.h) * 0.22);
  state.playerY = clamp(
    demoCenter + Math.sin(state.t * 1.8) * swing,
    2,
    SCREEN_HEIGHT - PLAYER_SIZE.h - 2
  );

  state.fireCooldown -= dt;
  state.spawnCooldown -= dt;

  if (state.fireCooldown <= 0) {
    state.bullets.push({
      id: `db-${Date.now()}-${Math.random()}`,
      x: state.playerX + PLAYER_SIZE.w - 8,
      y: state.playerY + PLAYER_SIZE.h / 2 - 2,
      w: 16,
      h: 4,
      speed: 720,
    });
    state.fireCooldown = 0.22;
  }

  if (state.spawnCooldown <= 0) {
    state.enemies.push(
      Math.random() > 0.72
        ? createTurretEnemy(state.ceilingSegments, state.floorSegments, 0)
        : createEnemy(state.ceilingSegments, state.floorSegments, 0)
    );
    state.spawnCooldown = rand(0.85, 1.45);
  }

  state.bullets = state.bullets
    .map((b) => ({ ...b, x: b.x + b.speed * dt }))
    .filter((b) => b.x < SCREEN_WIDTH + 30);

  for (const enemy of state.enemies) {
    enemy.x -= enemy.speed * dt;
    enemy.shotCooldown -= dt;

    if (enemy.type === 'turret') {
      enemy.turretAngleDeg = getTurretAimDeg(
        enemy,
        state.playerX + PLAYER_SIZE.w * 0.5,
        state.playerY + PLAYER_SIZE.h * 0.5
      );
    }

    if (enemy.shotCooldown <= 0) {
      if (enemy.type === 'turret') {
        const muzzle = getTurretMuzzle(enemy);
        state.enemyBullets.push({
          id: `deb-${Date.now()}-${Math.random()}`,
          x: muzzle.x,
          y: muzzle.y,
          w: 8,
          h: 8,
          vx: Math.cos(muzzle.angleRad) * 300,
          vy: Math.sin(muzzle.angleRad) * 300,
        });
        enemy.shotCooldown = rand(0.95, 1.6);
      } else {
        state.enemyBullets.push({
          id: `deb-${Date.now()}-${Math.random()}`,
          x: enemy.x - 8,
          y: enemy.y + enemy.h / 2 - 2,
          w: 12,
          h: 4,
          speed: 460,
        });
        enemy.shotCooldown = rand(0.8, 1.7);
      }
    }
  }

  state.enemyBullets = state.enemyBullets
    .map((b) => ({ ...b, x: b.x + (b.vx ?? -b.speed) * dt, y: b.y + (b.vy ?? 0) * dt }))
    .filter((b) => b.x > -40 && b.x < SCREEN_WIDTH + 40 && b.y > -40 && b.y < SCREEN_HEIGHT + 40);

  state.enemies = state.enemies.filter((enemy) => enemy.x > -120);
  state.explosions = (state.explosions || [])
    .map((blast) => ({ ...blast, life: blast.life - dt }))
    .filter((blast) => blast.life > 0);
}

export function updateGame(
  state: any,
  input: any,
  dt: number,
  onGameOver: () => void,
  sounds: any
) {
  state.elapsedTime += dt;
  state.level = state.level || 1;
  state.levelTimer = state.levelTimer ?? LEVEL_DURATION_SECONDS;
  state.bossActive = Boolean(state.bossActive);
  const difficultyLevel = Math.max(0, state.level - 1);
  const pace = getPaceMultiplier(difficultyLevel);
  state.explosions = state.explosions
    .map((blast) => ({ ...blast, life: blast.life - dt }))
    .filter((blast) => blast.life > 0);

  if (!state.bossActive) {
    updateEnvironment(state, pace, dt);
    const nextTerrain = updateMetalTrack(
      state.ceilingSegments || [],
      state.floorSegments || [],
      difficultyLevel,
      dt
    );
    state.ceilingSegments = nextTerrain.ceiling;
    state.floorSegments = nextTerrain.floor;
  }

  if (state.playerDead) {
    state.gameOverDelay -= dt;
    if (state.gameOverDelay <= 0 && !state.gameOverHandled) {
      state.gameOverHandled = true;
      onGameOver();
    }
    return;
  }

  const moveSpeed = 540;
  const dx = (input.targetX ?? state.playerX) - state.playerX;
  const dy = (input.targetY ?? state.playerY) - state.playerY;
  state.playerX += clamp(dx, -moveSpeed * dt, moveSpeed * dt);
  state.playerY += clamp(dy, -moveSpeed * dt, moveSpeed * dt);
  state.playerX = clamp(state.playerX, PLAYER_MIN_X, PLAYER_MAX_X);
  state.playerY = clamp(state.playerY, 2, SCREEN_HEIGHT - PLAYER_SIZE.h - 2);

  state.weaponTimer = Math.max(0, state.weaponTimer - dt);
  state.shieldTimer = Math.max(0, state.shieldTimer - dt);
  state.fireCooldown -= dt;
  if (!state.bossActive) {
    state.spawnCooldown -= dt;
    state.levelTimer = Math.max(0, state.levelTimer - dt);
  }
  state.spawnQueue = state.spawnQueue || [];

  if (input.firing && state.fireCooldown <= 0) {
    const bulletX = state.playerX + PLAYER_SIZE.w - 8;
    const bulletY = state.playerY + PLAYER_SIZE.h / 2 - 2;
    const isSpread = state.weaponTimer > 0;
    const spreadPattern = isSpread ? [-360, -160, 0, 160, 360] : [0];

    for (const vy of spreadPattern) {
      state.bullets.push({
        id: `pb-${Date.now()}-${Math.random()}`,
        x: bulletX,
        y: bulletY,
        w: 18,
        h: 4,
        speed: 860,
        vy,
      });
    }

    state.fireCooldown = isSpread ? 0.15 : 0.12;
    sounds?.onShoot?.(isSpread);
  }

  if (state.bossActive) {
    state.spawnQueue = [];
  } else {
    for (const queued of state.spawnQueue) {
      queued.delay -= dt;
    }

    for (let i = state.spawnQueue.length - 1; i >= 0; i -= 1) {
      const queued = state.spawnQueue[i];
      if (queued.delay <= 0) {
        state.enemies.push(spawnFromWaveInstruction(state, queued.spawn, difficultyLevel));
        state.spawnQueue.splice(i, 1);
      }
    }

    if (state.spawnCooldown <= 0 && state.spawnQueue.length === 0) {
      const nextWave = planNextWave(state, difficultyLevel);
      state.spawnQueue = nextWave.map((entry) => ({ ...entry }));
      state.spawnCooldown = rand(2.5, 4.0) / pace;
    }

    if (state.levelTimer <= 0) {
      state.bossActive = true;
      state.enemies = [createBossEnemy(state.level)];
      state.enemyBullets = [];
      state.pickups = [];
      state.spawnQueue = [];
      state.spawnCooldown = 999;
    }
  }

  state.bullets = state.bullets
    .map((b) => ({ ...b, x: b.x + b.speed * dt, y: b.y + (b.vy || 0) * dt }))
    .filter((b) => b.x < SCREEN_WIDTH + 30 && b.y > -20 && b.y < SCREEN_HEIGHT + 20);

  state.enemyBullets = state.enemyBullets
    .map((b) => ({ ...b, x: b.x + (b.vx ?? -b.speed) * dt, y: b.y + (b.vy ?? 0) * dt }))
    .filter((b) => b.x > -40 && b.x < SCREEN_WIDTH + 40 && b.y > -40 && b.y < SCREEN_HEIGHT + 40);

  if (!state.bossActive) {
    state.pickups = state.pickups
      .map((p) => ({ ...p, x: p.x - p.speed * dt }))
      .filter((p) => p.x > -50);
  }

  for (const enemy of state.enemies) {
    enemy.shotCooldown -= dt;

    if (enemy.type === 'boss') {
      const centerY = SCREEN_HEIGHT * 0.5 - enemy.h * 0.5;
      enemy.x += clamp(BOSS_ENTRY_X - enemy.x, -enemy.speed * dt, enemy.speed * dt);
      enemy.y = clamp(
        centerY + Math.sin((state.elapsedTime + state.level * 0.7) * 1.3) * 42,
        16,
        SCREEN_HEIGHT - enemy.h - 16
      );

      if (enemy.x < SCREEN_WIDTH - enemy.w * 0.1 && enemy.shotCooldown <= 0) {
        const pivotX = enemy.x + enemy.w * 0.18;
        const pivotY = enemy.y + enemy.h * 0.5;
        const targetX = state.playerX + PLAYER_SIZE.w * 0.5;
        const targetY = state.playerY + PLAYER_SIZE.h * 0.5;
        const angle = Math.atan2(targetY - pivotY, targetX - pivotX);
        const spread = [-0.22, 0, 0.22];
        const speed = 320 + state.level * 24;

        for (const offset of spread) {
          state.enemyBullets.push({
            id: `boss-eb-${Date.now()}-${Math.random()}`,
            x: pivotX,
            y: pivotY,
            w: 12,
            h: 12,
            vx: Math.cos(angle + offset) * speed,
            vy: Math.sin(angle + offset) * speed,
            damage: enemy.damage,
          });
        }

        enemy.shotCooldown = rand(0.85, 1.25) / clamp(1 + state.level * 0.04, 1, 2.4);
      }
      continue;
    }

    enemy.x -= enemy.speed * dt;

    if (enemy.type === 'turret') {
      enemy.turretAngleDeg = getTurretAimDeg(
        enemy,
        state.playerX + PLAYER_SIZE.w * 0.5,
        state.playerY + PLAYER_SIZE.h * 0.5
      );
    }

    if (enemy.x >= SCREEN_WIDTH * 0.92 || enemy.shotCooldown > 0) {
      continue;
    }

    if (enemy.type === 'turret') {
      const muzzle = getTurretMuzzle(enemy);
      const projectileSpeed = enemy.hard ? 360 : 310;
      state.enemyBullets.push({
        id: `eb-${Date.now()}-${Math.random()}`,
        x: muzzle.x,
        y: muzzle.y,
        w: 10,
        h: 10,
        vx: Math.cos(muzzle.angleRad) * projectileSpeed * pace,
        vy: Math.sin(muzzle.angleRad) * projectileSpeed * pace,
        damage: enemy.damage,
      });
      enemy.shotCooldown = (enemy.hard ? rand(0.95, 1.35) : rand(1.2, 1.7)) / pace;
    } else {
      state.enemyBullets.push({
        id: `eb-${Date.now()}-${Math.random()}`,
        x: enemy.x - 8,
        y: enemy.y + enemy.h / 2 - 2,
        w: 12,
        h: 4,
        speed: rand(390, 470) * pace,
        damage: enemy.damage,
      });
      enemy.shotCooldown = rand(1.0, 1.9) / pace;
    }
  }

  const playerBox = { x: state.playerX, y: state.playerY, w: PLAYER_SIZE.w, h: PLAYER_SIZE.h };
  const shieldBox =
    state.shieldTimer > 0
      ? {
          x: state.playerX - 16,
          y: state.playerY - 37,
          w: PLAYER_SIZE.w + 32,
          h: PLAYER_SIZE.w + 32,
        }
      : null;

  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    const bullet = state.bullets[i];
    for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
      const enemy = state.enemies[j];
      if (intersects(bullet, enemy)) {
        enemy.hp -= 1;
        state.bullets.splice(i, 1);

        if (enemy.hp <= 0) {
          state.score += enemy.score;
          state.explosions.push(
            createExplosion(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, {
              radius: enemy.type === 'boss' ? 118 : enemy.hard ? 62 : 48,
              life: enemy.type === 'boss' ? 0.8 : enemy.hard ? 0.44 : 0.34,
              color:
                enemy.type === 'boss'
                  ? enemy.bossPalette?.glow || '#f59e0b'
                  : enemy.hard
                  ? '#fb923c'
                  : '#fb7185',
            })
          );
          sounds?.onExplosion?.();
          if (enemy.type === 'boss') {
            state.bossActive = false;
            state.level += 1;
            state.levelTimer = LEVEL_DURATION_SECONDS;
            state.playerHealth = MAX_HEALTH;
            state.spawnCooldown = 1;
            state.spawnQueue = [];
            state.enemyBullets = [];
          } else if (Math.random() > 0.58) {
            state.pickups.push(createDroppedPickup(enemy));
          }
          state.enemies.splice(j, 1);
        }
        break;
      }
    }
  }

  for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
    const bullet = state.enemyBullets[i];
    if (shieldBox && intersects(bullet, shieldBox)) {
      state.enemyBullets.splice(i, 1);
      sounds?.onShieldBlock?.();
      continue;
    }
    if (intersects(bullet, playerBox)) {
      if (state.shieldTimer > 0) {
        state.enemyBullets.splice(i, 1);
        sounds?.onShieldBlock?.();
        continue;
      }
      state.playerHealth -= bullet.damage || 10;
      state.enemyBullets.splice(i, 1);
      sounds?.onPlayerHit?.();
    }
  }

  for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
    const enemy = state.enemies[i];
    if (intersects(enemy, playerBox)) {
      if (enemy.type === 'boss') {
        state.playerHealth = 0;
      } else {
        state.playerHealth -= enemy.hard ? 34 : 22;
        state.enemies.splice(i, 1);
      }
      sounds?.onPlayerHit?.();
    } else if (enemy.x < -120) {
      state.enemies.splice(i, 1);
    }
  }

  for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
    const pack = state.pickups[i];
    if (intersects(pack, playerBox)) {
      if (pack.type === 'weapon') {
        state.weaponTimer = 5;
        sounds?.onWeaponPickup?.();
      } else if (pack.type === 'shield') {
        state.shieldTimer = 5;
        sounds?.onShieldPickup?.();
      } else if (pack.type === 'blast') {
        let gainedScore = 0;
        let destroyedCount = 0;
        for (const enemy of state.enemies) {
          if (enemy.type === 'boss') {
            continue;
          }
          destroyedCount += 1;
          gainedScore += enemy.score;
          state.explosions.push(
            createExplosion(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, {
              radius: enemy.hard ? 66 : 52,
              life: enemy.hard ? 0.48 : 0.36,
              color: enemy.hard ? '#fb923c' : '#fb7185',
            })
          );
        }
        if (destroyedCount > 0) {
          sounds?.onExplosion?.();
        }
        state.score += gainedScore;
        state.enemies = state.enemies.filter((enemy) => enemy.type === 'boss');
        state.enemyBullets = [];
        sounds?.onBlastPickup?.();
      } else {
        state.playerHealth = Math.min(MAX_HEALTH, state.playerHealth + pack.heal);
        sounds?.onHealthPickup?.();
      }
      state.pickups.splice(i, 1);
    }
  }

  if (playerHitsTerrain(playerBox, state.ceilingSegments, state.floorSegments)) {
    state.playerHealth = 0;
  }

  if (state.playerHealth <= 0) {
    state.playerHealth = 0;
    state.playerDead = true;
    state.gameOverDelay = 0.72;
    input.firing = false;
    input.touching = false;
    input.targetX = state.playerX;
    input.targetY = state.playerY;
    state.explosions.push(
      createExplosion(state.playerX + PLAYER_SIZE.w / 2, state.playerY + PLAYER_SIZE.h / 2, {
        radius: 92,
        life: 0.7,
        color: '#f97316',
      })
    );
    sounds?.onGameOver?.();
  }
}
