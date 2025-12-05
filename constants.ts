
import { CardDef, CardType, PlayerType, Tower } from './types';

export const FPS = 60;
export const TICK_RATE = 1000 / FPS;
export const GAME_WIDTH = 400;
export const GAME_HEIGHT = 700;
export const BRIDGE_Y = 350;
export const BRIDGE_LEFT_X = 100;
export const BRIDGE_RIGHT_X = 300;
export const ELIXIR_RATE = 0.5; // Per second
export const MAX_ELIXIR = 10;

export const CARDS: Record<CardType, CardDef> = {
  [CardType.KNIGHT]: {
    id: CardType.KNIGHT,
    name: "骑士",
    cost: 3,
    hp: 1400,
    damage: 160,
    range: 30, // Melee
    speed: 1.0,
    count: 1,
    icon: "⚔️",
    description: "坚韧的近战战士",
    color: "#3b82f6",
    targetBuilding: false,
    deployTime: 1,
    attackSpeed: 1.2,
    isFlying: false,
    targetsAir: false
  },
  [CardType.ARCHER]: {
    id: CardType.ARCHER,
    name: "弓箭手",
    cost: 3,
    hp: 250,
    damage: 90,
    range: 160, // Ranged
    speed: 1.0,
    count: 2,
    icon: "🏹",
    description: "远程对空对地",
    color: "#e879f9",
    targetBuilding: false,
    deployTime: 1,
    attackSpeed: 1.0,
    isFlying: false,
    targetsAir: true
  },
  [CardType.GIANT]: {
    id: CardType.GIANT,
    name: "巨人",
    cost: 5,
    hp: 3300,
    damage: 210,
    range: 30,
    speed: 0.7,
    count: 1,
    icon: "🗿",
    description: "只攻击建筑的肉盾",
    color: "#ea580c",
    targetBuilding: true,
    deployTime: 2,
    attackSpeed: 1.5,
    isFlying: false,
    targetsAir: false
  },
  [CardType.SKELETONS]: {
    id: CardType.SKELETONS,
    name: "骷髅兵",
    cost: 1,
    hp: 60,
    damage: 60,
    range: 20,
    speed: 1.8,
    count: 3,
    icon: "💀",
    description: "快速过牌",
    color: "#9ca3af",
    targetBuilding: false,
    deployTime: 0.5,
    attackSpeed: 1.0,
    isFlying: false,
    targetsAir: false
  },
  [CardType.FIREBALL]: {
    id: CardType.FIREBALL,
    name: "火球术",
    cost: 4,
    hp: 0,
    damage: 570,
    range: 100, // Explosion radius
    speed: 8, // Projectile speed
    count: 1,
    icon: "🔥",
    description: "造成区域伤害",
    color: "#ef4444",
    targetBuilding: false,
    deployTime: 0,
    attackSpeed: 0,
    isFlying: false,
    targetsAir: true,
    aoeRadius: 100
  },
  [CardType.MINIONS]: {
    id: CardType.MINIONS,
    name: "亡灵",
    cost: 3,
    hp: 190,
    damage: 84,
    range: 30, // Melee but visually looks like short range throw
    speed: 1.8,
    count: 3,
    icon: "🦇",
    description: "空中单位，移动迅速",
    color: "#60a5fa",
    targetBuilding: false,
    deployTime: 1,
    attackSpeed: 1.0,
    isFlying: true,
    targetsAir: true
  },
  [CardType.BOMBER]: {
    id: CardType.BOMBER,
    name: "炸弹兵",
    cost: 2,
    hp: 300,
    damage: 200,
    range: 140,
    speed: 1.0,
    count: 1,
    icon: "💣",
    description: "地面区域伤害",
    color: "#facc15",
    targetBuilding: false,
    deployTime: 1,
    attackSpeed: 1.8,
    isFlying: false,
    targetsAir: false,
    aoeRadius: 60
  },
  [CardType.MUSKETEER]: {
    id: CardType.MUSKETEER,
    name: "火枪手",
    cost: 4,
    hp: 600,
    damage: 180,
    range: 180,
    speed: 1.0,
    count: 1,
    icon: "🔫",
    description: "高伤害远程单位",
    color: "#d946ef",
    targetBuilding: false,
    deployTime: 1,
    attackSpeed: 1.1,
    isFlying: false,
    targetsAir: true
  },
  [CardType.BABY_DRAGON]: {
    id: CardType.BABY_DRAGON,
    name: "飞龙宝宝",
    cost: 4,
    hp: 1000,
    damage: 130,
    range: 120,
    speed: 1.5,
    count: 1,
    icon: "🐲",
    description: "空中范围伤害",
    color: "#22c55e",
    targetBuilding: false,
    deployTime: 1,
    attackSpeed: 1.5,
    isFlying: true,
    targetsAir: true,
    aoeRadius: 60
  },
  [CardType.PRINCE]: {
    id: CardType.PRINCE,
    name: "王子",
    cost: 5,
    hp: 1600,
    damage: 320,
    range: 30,
    speed: 1.5,
    count: 1,
    icon: "🤴",
    description: "高伤害冲锋",
    color: "#fcd34d",
    targetBuilding: false,
    deployTime: 1,
    attackSpeed: 1.4,
    isFlying: false,
    targetsAir: false
  },
  [CardType.SKELETON_ARMY]: {
    id: CardType.SKELETON_ARMY,
    name: "骷髅军团",
    cost: 3,
    hp: 60,
    damage: 60,
    range: 20,
    speed: 1.6,
    count: 15,
    icon: "☠️",
    description: "人海战术",
    color: "#d1d5db",
    targetBuilding: false,
    deployTime: 1,
    attackSpeed: 1.0,
    isFlying: false,
    targetsAir: false
  },
  [CardType.MINIPEKKA]: {
    id: CardType.MINIPEKKA,
    name: "迷你皮卡",
    cost: 4,
    hp: 1100,
    damage: 600,
    range: 30,
    speed: 1.8,
    count: 1,
    icon: "🤖",
    description: "坦克杀手",
    color: "#06b6d4",
    targetBuilding: false,
    deployTime: 1,
    attackSpeed: 1.6,
    isFlying: false,
    targetsAir: false
  },
  [CardType.HOG_RIDER]: {
    id: CardType.HOG_RIDER,
    name: "野猪骑士",
    cost: 4,
    hp: 1400,
    damage: 260,
    range: 30,
    speed: 2.0,
    count: 1,
    icon: "🔨",
    description: "快速攻击建筑",
    color: "#78350f",
    targetBuilding: true,
    deployTime: 1,
    attackSpeed: 1.5,
    isFlying: true, // Mechanically treated as Flying for river jump pathing simplification in this engine
    targetsAir: false
  }
};

export const INITIAL_TOWERS: Tower[] = [
  // Human Towers
  { id: 'h-king', owner: PlayerType.HUMAN, type: 'KING', x: 200, y: 650, hp: 4000, maxHp: 4000, range: 160, damage: 90, lastAttackTime: 0, attackSpeed: 1.0 },
  { id: 'h-left', owner: PlayerType.HUMAN, type: 'PRINCESS', x: 90, y: 560, hp: 2500, maxHp: 2500, range: 160, damage: 80, lastAttackTime: 0, attackSpeed: 0.8 },
  { id: 'h-right', owner: PlayerType.HUMAN, type: 'PRINCESS', x: 310, y: 560, hp: 2500, maxHp: 2500, range: 160, damage: 80, lastAttackTime: 0, attackSpeed: 0.8 },
  // AI Towers
  { id: 'a-king', owner: PlayerType.AI, type: 'KING', x: 200, y: 50, hp: 4000, maxHp: 4000, range: 160, damage: 90, lastAttackTime: 0, attackSpeed: 1.0 },
  { id: 'a-left', owner: PlayerType.AI, type: 'PRINCESS', x: 90, y: 140, hp: 2500, maxHp: 2500, range: 160, damage: 80, lastAttackTime: 0, attackSpeed: 0.8 },
  { id: 'a-right', owner: PlayerType.AI, type: 'PRINCESS', x: 310, y: 140, hp: 2500, maxHp: 2500, range: 160, damage: 80, lastAttackTime: 0, attackSpeed: 0.8 },
];
