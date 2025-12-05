
export enum PlayerType {
  HUMAN = 'HUMAN',
  AI = 'AI'
}

export enum GameMode {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER'
}

export enum CardType {
  KNIGHT = 'KNIGHT',
  ARCHER = 'ARCHER',
  GIANT = 'GIANT',
  SKELETONS = 'SKELETONS',
  FIREBALL = 'FIREBALL',
  MINIONS = 'MINIONS',
  BOMBER = 'BOMBER',
  MUSKETEER = 'MUSKETEER',
  BABY_DRAGON = 'BABY_DRAGON',
  PRINCE = 'PRINCE',
  SKELETON_ARMY = 'SKELETON_ARMY',
  MINIPEKKA = 'MINIPEKKA',
  HOG_RIDER = 'HOG_RIDER'
}

export interface CardDef {
  id: CardType;
  name: string;
  cost: number;
  hp: number;
  damage: number;
  range: number; // 0 for melee
  speed: number;
  count: number; // Units spawned
  icon: string;
  description: string;
  color: string;
  targetBuilding: boolean;
  deployTime: number; // seconds
  attackSpeed: number; // seconds per attack
  isFlying: boolean;
  targetsAir: boolean;
  aoeRadius?: number; // If set, deals splash damage
}

export interface Entity {
  id: string;
  type: CardType;
  owner: PlayerType;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  damage: number;
  range: number;
  speed: number;
  targetBuilding: boolean;
  lastAttackTime: number;
  attackSpeed: number;
  spawnTime: number; // For deploy animation
  state: 'SPAWN' | 'WALK' | 'ATTACK' | 'IDLE';
  facing: 'LEFT' | 'RIGHT';
  isFlying: boolean;
  targetsAir: boolean;
  aoeRadius?: number;
}

export interface Tower {
  id: string;
  owner: PlayerType;
  type: 'PRINCESS' | 'KING';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  range: number;
  damage: number;
  lastAttackTime: number;
  attackSpeed: number;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  targetId: string | null; // If null, it's a skillshot (fireball)
  targetX: number; // For skillshots or homing prediction
  targetY: number;
  speed: number;
  damage: number;
  owner: PlayerType;
  color: string;
  type: 'ARROW' | 'CANNONBALL' | 'FIREBALL' | 'MAGIC';
  aoeRadius?: number; // For Fireball
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export interface GameState {
  units: Entity[];
  towers: Tower[];
  particles: Particle[];
  projectiles: Projectile[];
  elixir: number;
  enemyElixir: number;
  hand: CardType[];
  deck: CardType[]; // The 8 cards the player brought
  nextCard: CardType;
  selectedCard: CardType | null;
  gameOver: boolean;
  winner: PlayerType | null;
  timeRemaining: number;
}
