export enum GamePhase {
  Menu = 'menu',
  Playing = 'playing',
  Paused = 'paused',
  GameOver = 'gameover',
}

export enum PowerUpType {
  Magnet = 'magnet',
  SuperJump = 'superJump',
  SpeedBoost = 'speedBoost',
  Shield = 'shield',
  Multiplier = 'multiplier',
}

export enum ObstacleKind {
  StationBarrier = 'stationBarrier',
  RailwayBarricade = 'railwayBarricade',
  WoodenBoxLow = 'woodenBoxLow',
  WoodenBoxTall = 'woodenBoxTall',
  TrafficObstacle = 'trafficObstacle',
  LowHanging = 'lowHanging',
  ParkedTrain = 'parkedTrain',
  MovingTrain = 'movingTrain',
  TrainRamp = 'trainRamp',
}

export type LaneIndex = -1 | 0 | 1;

export const GAME_CONFIG = {
  LANE_WIDTH: 3.15,
  TRACK_HALF_WIDTH: 5.5,
  BASE_SPEED: 20,
  MAX_SPEED: 46,
  SPEED_RAMP_PER_SEC: 0.42,
  BOOST_SPEED_BONUS: 14,

  GRAVITY: -42,
  JUMP_VELOCITY: 14.8,
  SUPER_JUMP_VELOCITY: 20.8,
  FAST_FALL_VELOCITY: -34,

  PLAYER_WIDTH: 0.72,
  PLAYER_STAND_HEIGHT: 1.85,
  PLAYER_SLIDE_HEIGHT: 0.82,
  PLAYER_DEPTH: 0.55,
  SLIDE_DURATION: 0.68,

  TRAIN_WIDTH: 2.55,
  TRAIN_HEIGHT: 3.25,
  TRAIN_LENGTH: 14.5,
  TRAIN_MOVING_SPEED: 16,
  RAMP_LENGTH: 6.2,

  SPAWN_DISTANCE: 145,
  DESPAWN_DISTANCE: 22,
  WORLD_SEGMENT_LENGTH: 36,
  WORLD_SEGMENT_COUNT: 7,
} as const;

export const POWERUP_DURATIONS: Record<PowerUpType, number> = {
  [PowerUpType.Magnet]: 9.5,
  [PowerUpType.SuperJump]: 10.0,
  [PowerUpType.SpeedBoost]: 5.8,
  [PowerUpType.Shield]: 14.0,
  [PowerUpType.Multiplier]: 12.0,
};

export const POWERUP_META: Record<
  PowerUpType,
  { label: string; color: string; short: string }
> = {
  [PowerUpType.Magnet]: {
    label: 'Coin Magnet',
    color: '#ef4444',
    short: 'Magnet',
  },
  [PowerUpType.SuperJump]: {
    label: 'Super Jump',
    color: '#00c4a7',
    short: 'Jump',
  },
  [PowerUpType.SpeedBoost]: {
    label: 'Speed Boost',
    color: '#ff5a36',
    short: 'Boost',
  },
  [PowerUpType.Shield]: {
    label: 'Shield',
    color: '#38bdf8',
    short: 'Shield',
  },
  [PowerUpType.Multiplier]: {
    label: '2x Score',
    color: '#ffb800',
    short: '2x',
  },
};

export interface ActivePowerUpHUD {
  type: PowerUpType;
  remaining: number;
  duration: number;
}

export interface HudEventFlash {
  id: number;
  text: string;
  color: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  highScore: number;
  isNewBest: boolean;
  coins: number;
  totalCoins: number;
  distance: number;
  bestDistance: number;
  speedKmh: number;
  topSpeedKmh: number;
  multiplier: number;
  activePowerUps: ActivePowerUpHUD[];
  muted: boolean;
  crashReason: string;
  flash: HudEventFlash | null;
}

export interface SavedStats {
  highScore: number;
  totalCoins: number;
  bestDistance: number;
  muted: boolean;
}
