import { Dimensions } from 'react-native';

const initialWindow = Dimensions.get('window');

export const SCREEN_WIDTH = Math.max(initialWindow.width, initialWindow.height);
export const SCREEN_HEIGHT = Math.min(initialWindow.width, initialWindow.height);

export const PLAYER_SIZE = { w: 84, h: 42 };
export const ENEMY_SIZE = { w: 62, h: 30 };
export const ENEMY_VARIANTS = [
  {
    id: 'scout',
    size: { w: 44, h: 20 },
    hp: 1,
    speed: [300, 380],
    score: 80,
    damage: 8,
    hardChance: 0.16,
  },
  {
    id: 'fighter',
    size: { w: 62, h: 30 },
    hp: 2,
    speed: [220, 320],
    score: 110,
    damage: 10,
    hardChance: 0.28,
  },
  {
    id: 'bomber',
    size: { w: 82, h: 38 },
    hp: 4,
    speed: [165, 245],
    score: 190,
    damage: 15,
    hardChance: 0.42,
  },
];
export const MAX_ENEMY_HEIGHT = Math.max(...ENEMY_VARIANTS.map((v) => v.size.h));
export const PICKUP_SIZE = 28;
export const TERRAIN_MIN_DEPTH = 22;
export const TERRAIN_MAX_DEPTH = 138;
export const MIN_TUNNEL_GAP = PLAYER_SIZE.h + 34;
export const PLAYER_MIN_X = SCREEN_WIDTH * 0.08;
export const PLAYER_START_X = SCREEN_WIDTH * 0.14;
export const PLAYER_MAX_X = SCREEN_WIDTH * 0.34;
export const BASE_TERRAIN_SCROLL_SPEED = 185;
export const MAX_HEALTH = 100;
export const HIGH_SCORE_KEY = 'shoot_em_down_high_score';
export const SPLASH_VOLUME = 0.62;
export const TURRET_BARREL_LENGTH = 18;
