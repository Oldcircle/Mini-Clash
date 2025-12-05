
import React, { useEffect, useRef, useState } from 'react';
import { INITIAL_TOWERS, CARDS, BRIDGE_LEFT_X, BRIDGE_RIGHT_X, BRIDGE_Y, GAME_HEIGHT, GAME_WIDTH, MAX_ELIXIR, ELIXIR_RATE } from './constants';
import { GameState, Entity, PlayerType, CardType, Tower, Projectile, GameMode } from './types';
import { CardHand } from './components/CardHand';
import { getTacticalAdvice, StrategicAdvice } from './services/geminiService';
import { Loader2, Sparkles, BrainCircuit, Play, ArrowLeft } from 'lucide-react';

const DECK_SIZE = 8;
const INITIAL_HAND_SIZE = 4;

function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

const getDist = (a: {x: number, y: number}, b: {x: number, y: number}) => {
  return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
};

export default function App() {
  // Game State
  const [gameMode, setGameMode] = useState<GameMode>(GameMode.MENU);
  const [userDeck, setUserDeck] = useState<CardType[]>([
      CardType.KNIGHT, CardType.ARCHER, CardType.GIANT, CardType.FIREBALL,
      CardType.MINIONS, CardType.MUSKETEER, CardType.SKELETON_ARMY, CardType.BABY_DRAGON
  ]);

  const gameStateRef = useRef<GameState>({
    units: [],
    towers: [],
    particles: [],
    projectiles: [],
    elixir: 5,
    enemyElixir: 5,
    hand: [],
    deck: [],
    nextCard: CardType.KNIGHT,
    selectedCard: null,
    gameOver: false,
    winner: null,
    timeRemaining: 180,
  });

  const [uiState, setUiState] = useState({
    elixir: 5,
    hand: [] as CardType[],
    selectedCard: null as CardType | null,
    nextCard: CardType.KNIGHT,
    timeRemaining: 180,
    gameOver: false,
    winner: null as PlayerType | null,
  });

  const [advice, setAdvice] = useState<StrategicAdvice | null>(null);
  const [loadingAdvice, setLoadingAdvice] = useState(false);
  
  const lastTimeRef = useRef<number>(0);
  const requestRef = useRef<number>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const uiUpdateTimerRef = useRef<number>(0);
  const riverOffsetRef = useRef<number>(0);

  // --- Deck Builder ---
  const toggleCardInDeck = (card: CardType) => {
      if (userDeck.includes(card)) {
          if (userDeck.length > 1) {
              setUserDeck(prev => prev.filter(c => c !== card));
          }
      } else {
          if (userDeck.length < DECK_SIZE) {
              setUserDeck(prev => [...prev, card]);
          }
      }
  };

  const startGame = () => {
      if (userDeck.length !== DECK_SIZE) return; // Should visually disable button
      
      // Shuffle Deck
      const shuffled = [...userDeck].sort(() => Math.random() - 0.5);
      const hand = shuffled.slice(0, 4);
      const next = shuffled[4]; // In a real cycle we'd need a queue, but simplified here

      // Setup State
      gameStateRef.current = {
        units: [],
        towers: JSON.parse(JSON.stringify(INITIAL_TOWERS)),
        particles: [],
        projectiles: [],
        elixir: 5,
        enemyElixir: 5,
        hand: hand,
        deck: shuffled,
        nextCard: next,
        selectedCard: null,
        gameOver: false,
        winner: null,
        timeRemaining: 180,
      };

      setUiState({
        elixir: 5,
        hand: hand,
        selectedCard: null,
        nextCard: next,
        timeRemaining: 180,
        gameOver: false,
        winner: null,
      });

      setGameMode(GameMode.PLAYING);
      lastTimeRef.current = 0;
  };

  // --- Game Logic ---

  const spawnUnit = (type: CardType, owner: PlayerType, x: number, y: number) => {
    const def = CARDS[type];
    
    // Fireball Logic
    if (type === CardType.FIREBALL) {
        gameStateRef.current.projectiles.push({
            id: generateId(),
            x: owner === PlayerType.HUMAN ? 200 : 200, 
            y: owner === PlayerType.HUMAN ? 650 : 50,
            targetId: null,
            targetX: x,
            targetY: y,
            speed: def.speed,
            damage: def.damage,
            owner,
            color: '#ef4444',
            type: 'FIREBALL',
            aoeRadius: def.aoeRadius
        });
        return;
    }

    // Troop Logic
    const newUnits: Entity[] = [];
    for (let i = 0; i < def.count; i++) {
      const offsetX = (Math.random() - 0.5) * 40 * (def.count > 1 ? 1 : 0);
      const offsetY = (Math.random() - 0.5) * 40 * (def.count > 1 ? 1 : 0);
      newUnits.push({
        id: generateId(),
        type,
        owner,
        x: Math.max(20, Math.min(GAME_WIDTH - 20, x + offsetX)),
        y: Math.max(20, Math.min(GAME_HEIGHT - 20, y + offsetY)),
        hp: def.hp,
        maxHp: def.hp,
        damage: def.damage,
        range: def.range,
        speed: def.speed,
        targetBuilding: def.targetBuilding,
        lastAttackTime: 0,
        attackSpeed: def.attackSpeed,
        spawnTime: def.deployTime,
        state: 'SPAWN',
        facing: owner === PlayerType.HUMAN ? 'LEFT' : 'RIGHT',
        isFlying: def.isFlying,
        targetsAir: def.targetsAir,
        aoeRadius: def.aoeRadius
      });
    }
    gameStateRef.current.units.push(...newUnits);
  };

  const createParticles = (x: number, y: number, count: number, color: string, size: number = 3) => {
    for(let i=0; i<count; i++) {
        gameStateRef.current.particles.push({
            id: generateId(),
            x, y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            life: 1.0,
            color,
            size: Math.random() * size + 1
        });
    }
  };

  const updateGame = (dt: number) => {
    const state = gameStateRef.current;
    if (state.gameOver) return;

    // 1. Resources
    if (state.elixir < MAX_ELIXIR) state.elixir += ELIXIR_RATE * dt;
    if (state.enemyElixir < MAX_ELIXIR) state.enemyElixir += ELIXIR_RATE * dt;
    state.timeRemaining -= dt;

    if (state.timeRemaining <= 0) {
        state.gameOver = true;
        const humanTowers = state.towers.filter(t => t.owner === PlayerType.HUMAN).length;
        const aiTowers = state.towers.filter(t => t.owner === PlayerType.AI).length;
        if (humanTowers > aiTowers) state.winner = PlayerType.HUMAN;
        else if (aiTowers > humanTowers) state.winner = PlayerType.AI;
        else state.winner = null;
    }

    // 2. AI Logic (Simple random for now, but uses all available cards)
    if (state.enemyElixir > 6 && Math.random() < 0.02) {
        const allCards = Object.values(CARDS);
        const aiCardDef = allCards[Math.floor(Math.random() * allCards.length)];
        const cost = aiCardDef.cost;
        if (state.enemyElixir >= cost) {
            state.enemyElixir -= cost;
            // AI plays defensive if threat exists
            const threat = state.units.find(u => u.owner === PlayerType.HUMAN && u.y < 350);
            const x = threat ? threat.x : (Math.random() > 0.5 ? BRIDGE_LEFT_X : BRIDGE_RIGHT_X);
            const y = threat ? 200 : 150; 
            spawnUnit(aiCardDef.id, PlayerType.AI, x, y);
        }
    }

    // 3. Units Logic
    state.units.forEach(unit => {
      // Spawn delay
      if (unit.spawnTime > 0) {
        unit.spawnTime -= dt;
        return;
      }

      let target: Entity | Tower | null = null;
      let minDist = Infinity;

      // Filter Targets based on air/ground capability
      const enemies = unit.owner === PlayerType.HUMAN 
        ? state.units.filter(u => u.owner === PlayerType.AI && u.spawnTime <= 0)
        : state.units.filter(u => u.owner === PlayerType.HUMAN && u.spawnTime <= 0);
      
      const enemyTowers = state.towers.filter(t => t.owner !== unit.owner);
      
      const potentialTargets = unit.targetBuilding ? enemyTowers : [...enemies, ...enemyTowers];

      potentialTargets.forEach(t => {
          // Skip air targets if unit can't hit air
          const isTargetFlying = (t as any).isFlying === true; // Towers are not flying
          if (isTargetFlying && !unit.targetsAir) return;

          const d = getDist(unit, t);
          if (d < minDist) {
              minDist = d;
              target = t;
          }
      });
      unit.targetId = target ? (target as any).id : null;

      if (target && minDist <= unit.range) {
        // Attack
        unit.state = 'ATTACK';
        const now = Date.now();
        if (now - unit.lastAttackTime > unit.attackSpeed * 1000) {
            unit.lastAttackTime = now;
            
            if (unit.range > 50 || unit.aoeRadius) { // Ranged or Melee Splash
                // Ranged Projectile or Instant Splash
                state.projectiles.push({
                    id: generateId(),
                    x: unit.x,
                    y: unit.y,
                    targetId: (target as any).id,
                    targetX: target.x,
                    targetY: target.y,
                    speed: unit.type === CardType.BOMBER ? 6 : 5, // Bomber throws slower
                    damage: unit.damage,
                    owner: unit.owner,
                    color: unit.owner === PlayerType.HUMAN ? '#60a5fa' : '#f87171',
                    type: unit.type === CardType.BOMBER ? 'FIREBALL' : 'ARROW',
                    aoeRadius: unit.aoeRadius
                });
            } else { 
                 // Single Target Melee
                 target.hp -= unit.damage;
                 createParticles(target.x, target.y, 3, '#ffffff');
            }
        }
      } else {
        // Movement
        unit.state = 'WALK';
        
        let moveTargetX = unit.x;
        let moveTargetY = unit.y;

        if (target) {
            // Pathfinding Logic
            const isCrossingRiver = (unit.owner === PlayerType.HUMAN && unit.y > BRIDGE_Y + 10 && target.y < BRIDGE_Y) ||
                                    (unit.owner === PlayerType.AI && unit.y < BRIDGE_Y - 10 && target.y > BRIDGE_Y);

            if (isCrossingRiver && !unit.isFlying) {
                // Ground units must use bridge
                const distLeft = getDist(unit, {x: BRIDGE_LEFT_X, y: BRIDGE_Y});
                const distRight = getDist(unit, {x: BRIDGE_RIGHT_X, y: BRIDGE_Y});
                if (distLeft < distRight) {
                    moveTargetX = BRIDGE_LEFT_X;
                    moveTargetY = BRIDGE_Y;
                } else {
                    moveTargetX = BRIDGE_RIGHT_X;
                    moveTargetY = BRIDGE_Y;
                }
            } else {
                // Flying units or already crossed
                moveTargetX = target.x;
                moveTargetY = target.y;
            }
        } else {
            // No target: Move to end zone
            moveTargetX = unit.owner === PlayerType.HUMAN ? (unit.x < 200 ? BRIDGE_LEFT_X : BRIDGE_RIGHT_X) : (unit.x < 200 ? BRIDGE_LEFT_X : BRIDGE_RIGHT_X);
            moveTargetY = unit.owner === PlayerType.HUMAN ? 0 : GAME_HEIGHT;
        }

        const angle = Math.atan2(moveTargetY - unit.y, moveTargetX - unit.x);
        unit.x += Math.cos(angle) * unit.speed;
        unit.y += Math.sin(angle) * unit.speed;
        
        // Facing
        if (Math.cos(angle) > 0.1) unit.facing = 'RIGHT';
        else if (Math.cos(angle) < -0.1) unit.facing = 'LEFT';
      }
    });

    // 4. Towers Logic
    state.towers.forEach(tower => {
         const enemies = state.units.filter(u => u.owner !== tower.owner && u.spawnTime <= 0);
         let target: Entity | null = null;
         let minDist = tower.range;
         enemies.forEach(u => {
             const d = getDist(tower, u);
             if (d < minDist) {
                 minDist = d;
                 target = u;
             }
         });
         
         if (target) {
             const now = Date.now();
             if (now - tower.lastAttackTime > tower.attackSpeed * 1000) {
                tower.lastAttackTime = now;
                // Tower shoots projectile
                state.projectiles.push({
                    id: generateId(),
                    x: tower.x,
                    y: tower.y - 20, 
                    targetId: target.id,
                    targetX: target.x,
                    targetY: target.y,
                    speed: 7,
                    damage: tower.damage,
                    owner: tower.owner,
                    color: tower.owner === PlayerType.HUMAN ? '#fbbf24' : '#f87171',
                    type: 'CANNONBALL'
                });
             }
         }
    });

    // 5. Projectiles Logic
    const survivingProjectiles: Projectile[] = [];
    state.projectiles.forEach(p => {
        let tx = p.targetX;
        let ty = p.targetY;
        let hit = false;

        // Homing
        if (p.targetId) {
            const targetUnit = state.units.find(u => u.id === p.targetId);
            const targetTower = state.towers.find(t => t.id === p.targetId);
            
            if (targetUnit) {
                tx = targetUnit.x;
                ty = targetUnit.y;
                if (getDist(p, targetUnit) < 15) {
                    if (p.aoeRadius) {
                        // Area Damage Unit (Bomber/Baby Dragon)
                         state.units.forEach(u => {
                             if (u.owner !== p.owner && getDist(u, {x: tx, y: ty}) < p.aoeRadius!) {
                                 u.hp -= p.damage;
                             }
                         });
                    } else {
                        targetUnit.hp -= p.damage;
                    }
                    hit = true;
                    createParticles(tx, ty, 3, '#fff');
                }
            } else if (targetTower) {
                tx = targetTower.x;
                ty = targetTower.y;
                if (getDist(p, targetTower) < 20) {
                    if (p.aoeRadius) {
                        targetTower.hp -= p.damage; // Simplified: usually splash hits tower + units
                    } else {
                        targetTower.hp -= p.damage;
                    }
                    hit = true;
                    createParticles(tx, ty, 5, '#cbd5e1');
                }
            } else {
                 if (getDist(p, {x: tx, y: ty}) < 10) hit = true;
            }
        } else {
            // Skillshot (Fireball)
            if (getDist(p, {x: tx, y: ty}) < 10) {
                hit = true;
                if (p.aoeRadius) {
                     state.units.forEach(u => {
                        if (getDist(u, {x: tx, y: ty}) < p.aoeRadius!) {
                            u.hp -= p.damage;
                        }
                     });
                     state.towers.forEach(t => {
                        if (getDist(t, {x: tx, y: ty}) < p.aoeRadius!) {
                            t.hp -= p.damage;
                        }
                     });
                     createParticles(tx, ty, 15, '#f97316', 5);
                }
            }
        }

        if (!hit) {
            const angle = Math.atan2(ty - p.y, tx - p.x);
            p.x += Math.cos(angle) * p.speed;
            p.y += Math.sin(angle) * p.speed;
            survivingProjectiles.push(p);
        }
    });
    state.projectiles = survivingProjectiles;

    // 6. Cleanup
    state.units = state.units.filter(u => u.hp > 0);
    state.towers = state.towers.filter(t => {
        if (t.hp <= 0) {
            createParticles(t.x, t.y, 40, '#9ca3af', 6);
            if (t.type === 'KING') state.gameOver = true;
        }
        return t.hp > 0;
    });

    state.particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.05;
    });
    state.particles = state.particles.filter(p => p.life > 0);
  };

  // --- Rendering ---

  const drawGame = (ctx: CanvasRenderingContext2D, dt: number) => {
      const state = gameStateRef.current;
      riverOffsetRef.current = (riverOffsetRef.current + dt * 20) % 20;

      // 1. Background
      ctx.fillStyle = '#4ade80'; 
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
      
      ctx.fillStyle = '#22c55e'; 
      const tileSize = 40;
      for(let r=0; r<GAME_HEIGHT/tileSize; r++) {
          for(let c=0; c<GAME_WIDTH/tileSize; c++) {
              if ((r+c)%2 === 0) ctx.fillRect(c*tileSize, r*tileSize, tileSize, tileSize);
          }
      }

      // 2. Paths
      ctx.strokeStyle = '#d97706'; 
      ctx.lineWidth = 26;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      
      ctx.moveTo(BRIDGE_LEFT_X, BRIDGE_Y);
      ctx.lineTo(90, 140); 
      ctx.lineTo(200, 50); 
      ctx.lineTo(310, 140);
      ctx.lineTo(BRIDGE_RIGHT_X, BRIDGE_Y);
      
      ctx.moveTo(BRIDGE_LEFT_X, BRIDGE_Y);
      ctx.lineTo(90, 560);
      ctx.lineTo(200, 650);
      ctx.lineTo(310, 560);
      ctx.lineTo(BRIDGE_RIGHT_X, BRIDGE_Y);
      ctx.stroke();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 18;
      ctx.stroke();

      // 3. River
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(0, BRIDGE_Y - 20, GAME_WIDTH, 40);
      
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = -20; i < GAME_WIDTH; i+=40) {
          const x = i + riverOffsetRef.current;
          ctx.moveTo(x, BRIDGE_Y - 15);
          ctx.lineTo(x + 10, BRIDGE_Y - 5);
          ctx.moveTo(x + 15, BRIDGE_Y + 5);
          ctx.lineTo(x + 25, BRIDGE_Y + 15);
      }
      ctx.stroke();

      const drawBridge = (bx: number) => {
        ctx.fillStyle = '#78350f'; 
        ctx.fillRect(bx - 30, BRIDGE_Y - 24, 60, 48);
        ctx.fillStyle = '#d97706'; 
        for(let i=0; i<6; i++) {
            ctx.fillRect(bx - 25, BRIDGE_Y - 22 + i*8, 50, 6);
        }
      };
      drawBridge(BRIDGE_LEFT_X);
      drawBridge(BRIDGE_RIGHT_X);

      // 4. Towers
      state.towers.forEach(t => {
          const isHuman = t.owner === PlayerType.HUMAN;
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          ctx.beginPath();
          ctx.ellipse(t.x, t.y + 5, 28, 15, 0, 0, Math.PI*2);
          ctx.fill();

          ctx.fillStyle = isHuman ? '#1e40af' : '#991b1b';
          ctx.fillRect(t.x - 20, t.y - 20, 40, 40);
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 2;
          ctx.strokeRect(t.x - 20, t.y - 20, 40, 40);

          ctx.fillStyle = isHuman ? '#60a5fa' : '#f87171';
          ctx.beginPath();
          ctx.arc(t.x, t.y - 10, 18, 0, Math.PI*2);
          ctx.fill();
          ctx.stroke();

          const hpPct = t.hp / t.maxHp;
          ctx.fillStyle = '#374151';
          ctx.fillRect(t.x - 25, t.y - 50, 50, 8);
          ctx.fillStyle = isHuman ? '#60a5fa' : '#ef4444';
          ctx.fillRect(t.x - 25, t.y - 50, 50 * hpPct, 8);
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 1;
          ctx.strokeRect(t.x - 25, t.y - 50, 50, 8);
          
          ctx.font = '20px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(t.type === 'KING' ? '👑' : '🛡️', t.x, t.y - 15);
      });

      // 5. Units
      // Sort units by Y so they overlay correctly (z-index)
      const sortedUnits = [...state.units].sort((a, b) => a.y - b.y);
      sortedUnits.forEach(u => {
          const def = CARDS[u.type];
          
          if (u.state === 'SPAWN') {
              ctx.strokeStyle = '#fff';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(u.x, u.y, 10, 0, Math.PI * 2 * (u.spawnTime / def.deployTime));
              ctx.stroke();
              return;
          }

          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.beginPath();
          // Air units have shadow offset lower
          const shadowY = u.isFlying ? u.y + 25 : u.y + 5;
          ctx.ellipse(u.x, shadowY, 10, 5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Body
          ctx.fillStyle = def.color;
          ctx.beginPath();
          // Air units bounce up and down slightly
          const floatY = u.isFlying ? u.y + Math.sin(Date.now()/200)*3 : u.y;
          ctx.arc(u.x, floatY, 14, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.lineWidth = 2;
          ctx.strokeStyle = u.owner === PlayerType.HUMAN ? '#fff' : '#000';
          ctx.stroke();

          ctx.font = '16px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(def.icon, u.x, floatY + 1);

          // HP Bar
          const hpPct = u.hp / u.maxHp;
          ctx.fillStyle = '#1f2937';
          ctx.fillRect(u.x - 12, floatY - 22, 24, 5);
          ctx.fillStyle = u.owner === PlayerType.HUMAN ? '#4ade80' : '#f87171';
          ctx.fillRect(u.x - 12, floatY - 22, 24 * hpPct, 5);
      });

      // 6. Projectiles
      state.projectiles.forEach(p => {
          if (p.type === 'FIREBALL') {
              ctx.fillStyle = '#f97316';
              ctx.beginPath();
              ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#fbbf24';
              ctx.beginPath();
              ctx.arc(p.x - 2, p.y - 2, 8, 0, Math.PI * 2);
              ctx.fill();
          } else {
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
              ctx.fill();
          }
      });

      // 7. Particles
      state.particles.forEach(p => {
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1.0;
      });
  };

  // --- Loop ---
  const loop = (time: number) => {
    if (gameMode !== GameMode.PLAYING) {
        requestRef.current = requestAnimationFrame(loop);
        return;
    }

    if (lastTimeRef.current !== 0) {
      const dt = Math.min((time - lastTimeRef.current) / 1000, 0.1);
      updateGame(dt);
      
      if (canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) drawGame(ctx, dt);
      }

      if (time - uiUpdateTimerRef.current > 100) {
          const s = gameStateRef.current;
          setUiState({
              elixir: s.elixir,
              hand: [...s.hand],
              selectedCard: s.selectedCard,
              nextCard: s.nextCard,
              timeRemaining: s.timeRemaining,
              gameOver: s.gameOver,
              winner: s.winner,
          });
          uiUpdateTimerRef.current = time;
      }
    }
    lastTimeRef.current = time;
    requestRef.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [gameMode]);

  // --- Interaction ---

  const handleCardSelect = (card: CardType) => {
    gameStateRef.current.selectedCard = gameStateRef.current.selectedCard === card ? null : card;
    setUiState(prev => ({ ...prev, selectedCard: gameStateRef.current.selectedCard }));
  };

  const handleBoardClick = (e: React.MouseEvent) => {
    const state = gameStateRef.current;
    if (!state.selectedCard || state.gameOver) return;
    if (!canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (state.selectedCard !== CardType.FIREBALL && y < BRIDGE_Y) {
        return; 
    }

    const cost = CARDS[state.selectedCard].cost;
    if (state.elixir >= cost) {
        state.elixir -= cost;
        spawnUnit(state.selectedCard, PlayerType.HUMAN, x, y);
        
        // Remove from hand and draw next
        const handIndex = state.hand.indexOf(state.selectedCard);
        if (handIndex > -1) {
            // Simple queue logic for deck cycling
            // 1. Remove played card
            // 2. Add next card to hand
            // 3. Find a card from deck that isn't in hand and isn't next card to be the new next card
            state.hand[handIndex] = state.nextCard;
            
            // Find a new next card from the deck that is NOT in the hand and NOT the current next card
            const available = state.deck.filter(c => !state.hand.includes(c) && c !== state.nextCard);
            // In a real game this is a fixed order queue, here we random for simplicity
            state.nextCard = available.length > 0 ? available[Math.floor(Math.random() * available.length)] : state.deck[0];
        }
        
        state.selectedCard = null;
        setUiState(prev => ({ 
            ...prev, 
            elixir: state.elixir,
            hand: [...state.hand],
            nextCard: state.nextCard,
            selectedCard: null 
        }));
    }
  };

  const handleGetAdvice = async () => {
    if (loadingAdvice || gameStateRef.current.gameOver) return;
    setLoadingAdvice(true);
    const advice = await getTacticalAdvice(gameStateRef.current);
    setAdvice(advice);
    setLoadingAdvice(false);
    setTimeout(() => setAdvice(null), 6000);
  };

  const formatTime = (seconds: number) => {
      const m = Math.floor(seconds / 60);
      const s = Math.floor(seconds % 60);
      return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // --- Views ---

  if (gameMode === GameMode.MENU) {
      return (
          <div className="flex flex-col items-center justify-start h-screen w-full bg-slate-900 text-white overflow-y-auto p-4">
              <h1 className="text-3xl font-black text-yellow-500 mb-2 mt-8 tracking-tighter drop-shadow-md">CLASH DECK BUILDER</h1>
              <p className="text-gray-400 mb-8 text-sm">Select 8 cards for your battle deck</p>

              {/* Selected Deck Strip */}
              <div className="flex gap-2 mb-8 bg-black/40 p-3 rounded-xl border border-yellow-600/30 flex-wrap justify-center min-h-[90px]">
                  {userDeck.map(cardType => (
                      <div key={cardType} onClick={() => toggleCardInDeck(cardType)} className="relative group cursor-pointer">
                           <div className="w-16 h-20 bg-slate-800 border-2 border-yellow-500 rounded flex flex-col items-center justify-center shadow-lg hover:bg-red-900 transition-colors">
                               <div className="text-2xl">{CARDS[cardType].icon}</div>
                               <div className="text-[9px] text-center w-full px-1 truncate mt-1">{CARDS[cardType].name}</div>
                               <div className="absolute -top-2 -right-2 bg-purple-600 w-5 h-5 rounded-full text-xs flex items-center justify-center font-bold border border-white">{CARDS[cardType].cost}</div>
                           </div>
                      </div>
                  ))}
                  {Array.from({length: DECK_SIZE - userDeck.length}).map((_, i) => (
                       <div key={i} className="w-16 h-20 bg-slate-800/50 border-2 border-dashed border-gray-600 rounded flex items-center justify-center">
                           <span className="text-gray-600 text-xs">Empty</span>
                       </div>
                  ))}
              </div>

              {/* Card Pool */}
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 mb-24 max-w-2xl">
                  {Object.values(CARDS).map((def) => {
                      const isSelected = userDeck.includes(def.id);
                      return (
                          <div 
                            key={def.id} 
                            onClick={() => toggleCardInDeck(def.id)}
                            className={`
                                relative w-16 h-20 sm:w-20 sm:h-24 rounded cursor-pointer transition-all duration-150 border-2 flex flex-col items-center justify-center
                                ${isSelected ? 'opacity-40 grayscale border-gray-700' : 'bg-slate-700 hover:bg-slate-600 border-gray-500 hover:border-white shadow-md'}
                            `}
                          >
                              <div className="text-3xl mb-1">{def.icon}</div>
                              <div className="text-[10px] text-center leading-none px-1 font-bold">{def.name}</div>
                              <div className="absolute top-1 right-1 text-[10px] text-purple-300 font-bold">{def.cost}</div>
                          </div>
                      );
                  })}
              </div>

              {/* Start Button */}
              <div className="fixed bottom-0 left-0 w-full p-4 bg-slate-900/90 border-t border-slate-700 backdrop-blur flex justify-center z-50">
                  <button 
                    onClick={startGame}
                    disabled={userDeck.length !== DECK_SIZE}
                    className={`
                        flex items-center gap-2 px-12 py-4 rounded-full font-black text-xl shadow-lg transition-transform active:scale-95
                        ${userDeck.length === DECK_SIZE 
                            ? 'bg-yellow-500 text-yellow-900 hover:bg-yellow-400 shadow-yellow-900/50' 
                            : 'bg-gray-700 text-gray-500 cursor-not-allowed'}
                    `}
                  >
                      <Play size={24} fill="currentColor" /> BATTLE!
                  </button>
              </div>
          </div>
      );
  }

  // GAME VIEW
  return (
    <div className="flex flex-col items-center justify-center h-screen w-full bg-black select-none touch-none overflow-hidden font-sans">
      
      {/* Game Container */}
      <div 
        className="relative shadow-2xl overflow-hidden border-x-4 border-gray-800"
        style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}
      >
        <canvas
            ref={canvasRef}
            width={GAME_WIDTH}
            height={GAME_HEIGHT}
            onClick={handleBoardClick}
            className="block bg-green-500 cursor-crosshair"
        />

        {/* Top HUD */}
        <div className="absolute top-0 left-0 w-full p-2 flex justify-between items-start pointer-events-none z-10">
            <button 
                onClick={() => setGameMode(GameMode.MENU)}
                className="pointer-events-auto p-2 bg-slate-800 text-white rounded-full hover:bg-slate-700 border border-slate-600"
            >
                <ArrowLeft size={16} />
            </button>

            <div className={`font-mono text-xl font-black px-4 py-2 rounded-b-lg bg-black/50 text-white border-x border-b border-gray-600 backdrop-blur-sm ${uiState.timeRemaining < 30 ? 'text-red-400 animate-pulse' : ''}`}>
                {formatTime(uiState.timeRemaining)}
            </div>
        </div>

        {/* Selected Card Tooltip */}
        {uiState.selectedCard && (
             <div className="absolute top-24 left-1/2 -translate-x-1/2 text-white bg-black/80 px-6 py-2 rounded-full pointer-events-none text-sm z-50 border border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.5)] animate-pulse font-bold">
                Deploy: {CARDS[uiState.selectedCard].name}
             </div>
        )}

        {/* Gemini Advice */}
        {advice && (
            <div className="absolute top-32 left-1/2 -translate-x-1/2 w-3/4 bg-blue-950/95 border border-blue-400 text-white p-4 rounded-xl shadow-2xl z-40 animate-bounce-in ring-2 ring-blue-500/50">
                <div className="flex items-center gap-2 mb-2 text-blue-300 border-b border-blue-800 pb-1">
                    <BrainCircuit size={18} />
                    <span className="text-xs font-bold uppercase tracking-wider">AI Strategist</span>
                </div>
                <div className="text-sm font-bold mb-1">
                    Play <span className="text-yellow-400">{advice.recommendedCard}</span> at <span className="text-yellow-400">{advice.placement}</span>
                </div>
                <div className="text-xs text-blue-200 italic leading-relaxed">
                    "{advice.reasoning}"
                </div>
            </div>
        )}

        {/* Game Over */}
        {uiState.gameOver && (
            <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center animate-fade-in backdrop-blur-sm">
                <div className="text-6xl font-black text-white mb-2 drop-shadow-[0_0_25px_rgba(255,255,255,0.6)] tracking-tighter transform -rotate-3">
                    {uiState.winner === PlayerType.HUMAN ? <span className="text-blue-500">VICTORY!</span> : uiState.winner === PlayerType.AI ? <span className="text-red-500">DEFEAT!</span> : "DRAW!"}
                </div>
                <div className="text-gray-400 mb-8 font-mono">
                    {uiState.winner === PlayerType.HUMAN ? "Well played!" : "Good game!"}
                </div>
                <button 
                    onClick={() => setGameMode(GameMode.MENU)}
                    className="px-8 py-3 bg-yellow-500 hover:bg-yellow-400 text-yellow-900 font-black text-lg rounded shadow-[0_4px_0_rgb(161,98,7)] active:shadow-none active:translate-y-1 transition-all"
                >
                    BACK TO MENU
                </button>
            </div>
        )}
      </div>

      {/* Control Panel */}
      <div className="w-full max-w-[400px] bg-slate-800 flex flex-col border-t-4 border-slate-900 shadow-2xl relative z-20">
        
        {/* Elixir Bar */}
        <div className="w-full h-10 bg-slate-900 relative border-b border-slate-700 px-1 py-1">
            <div 
                className="h-full rounded-sm bg-gradient-to-t from-purple-700 to-purple-500 transition-all duration-200 ease-linear shadow-[0_0_15px_rgba(168,85,247,0.4)] relative overflow-hidden"
                style={{ width: `${(uiState.elixir / MAX_ELIXIR) * 100}%` }}
            >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent w-full -skew-x-12 animate-shimmer" />
            </div>
            <div className="absolute inset-0 flex items-center justify-center text-sm font-black text-white drop-shadow-md tracking-wider">
                <span className="text-purple-300 mr-2 drop-shadow-sm">ELIXIR</span> {Math.floor(uiState.elixir)}
            </div>
        </div>

        {/* Hand */}
        <CardHand 
            hand={uiState.hand} 
            selectedCard={uiState.selectedCard} 
            elixir={uiState.elixir} 
            onSelect={handleCardSelect}
            nextCard={uiState.nextCard}
        />

        {/* Gemini Button */}
        <div className="absolute -top-12 right-2">
            <button
                onClick={handleGetAdvice}
                disabled={loadingAdvice || uiState.gameOver}
                className={`
                    flex items-center justify-center w-10 h-10 rounded-full shadow-lg border-2 border-white/20
                    ${loadingAdvice ? 'bg-indigo-900 animate-pulse' : 'bg-gradient-to-br from-indigo-500 to-purple-600 hover:scale-110'}
                    transition-all text-white
                `}
                title="Ask AI Strategist"
            >
                {loadingAdvice ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} />}
            </button>
        </div>
      </div>
    </div>
  );
}
