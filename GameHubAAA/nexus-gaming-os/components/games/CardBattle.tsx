
import React, { useRef, useEffect, useState } from 'react';

// --- TYPES & CONFIG ---
const ARENA_W = 540; // 18 tiles * 30
const ARENA_H = 960; // 32 tiles * 30
const TILE = 30;

type Rarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
type CardType = 'TROOP' | 'BUILDING' | 'SPELL';
type Target = 'GROUND' | 'AIR' | 'BOTH' | 'BUILDING';

interface CardDef {
    id: string;
    name: string;
    type: CardType;
    rarity: Rarity;
    elixir: number;
    icon: string;
    color: string;
    // Stats
    hp: number;
    dmg: number;
    hitSpeed: number; // seconds
    speed: 'SLOW' | 'MEDIUM' | 'FAST' | 'VERY_FAST';
    range: number; // tiles
    target: Target;
    count: number; // swarm
    radius?: number; // for spells
    deployTime: number;
}

const CARDS: Record<string, CardDef> = {
    KNIGHT: { id: 'knight', name: 'Knight', type: 'TROOP', rarity: 'COMMON', elixir: 3, icon: '⚔️', color: '#3b82f6', hp: 1400, dmg: 160, hitSpeed: 1.2, speed: 'MEDIUM', range: 0, target: 'GROUND', count: 1, deployTime: 1 },
    ARCHERS: { id: 'archers', name: 'Archers', type: 'TROOP', rarity: 'COMMON', elixir: 3, icon: '🏹', color: '#ec4899', hp: 250, dmg: 90, hitSpeed: 1.2, speed: 'MEDIUM', range: 5, target: 'BOTH', count: 2, deployTime: 1 },
    GIANT: { id: 'giant', name: 'Giant', type: 'TROOP', rarity: 'RARE', elixir: 5, icon: '🦍', color: '#f59e0b', hp: 3300, dmg: 210, hitSpeed: 1.5, speed: 'SLOW', range: 0, target: 'BUILDING', count: 1, deployTime: 2 },
    PEKKA: { id: 'pekka', name: 'Mini Robot', type: 'TROOP', rarity: 'RARE', elixir: 4, icon: '🤖', color: '#6366f1', hp: 1100, dmg: 600, hitSpeed: 1.8, speed: 'FAST', range: 0, target: 'GROUND', count: 1, deployTime: 1 },
    SKELETONS: { id: 'skeletons', name: 'Skele-Army', type: 'TROOP', rarity: 'EPIC', elixir: 3, icon: '💀', color: '#9ca3af', hp: 70, dmg: 70, hitSpeed: 1, speed: 'FAST', range: 0, target: 'GROUND', count: 15, deployTime: 1 },
    BABY_DRAGON: { id: 'baby_dragon', name: 'Dragon Pup', type: 'TROOP', rarity: 'EPIC', elixir: 4, icon: '🐲', color: '#10b981', hp: 1000, dmg: 130, hitSpeed: 1.5, speed: 'FAST', range: 3.5, target: 'BOTH', count: 1, deployTime: 1 },
    FIREBALL: { id: 'fireball', name: 'Fireball', type: 'SPELL', rarity: 'RARE', elixir: 4, icon: '🔥', color: '#ef4444', hp: 0, dmg: 570, hitSpeed: 0, speed: 'VERY_FAST', range: 0, target: 'BOTH', radius: 2.5, count: 1, deployTime: 0 },
    ZAP: { id: 'zap', name: 'Zap', type: 'SPELL', rarity: 'COMMON', elixir: 2, icon: '⚡', color: '#06b6d4', hp: 0, dmg: 160, hitSpeed: 0, speed: 'VERY_FAST', range: 0, target: 'BOTH', radius: 2.5, count: 1, deployTime: 0 },
};

// --- GAME STATE TYPES ---
interface UserCard {
    defId: string;
    level: number;
    cards: number; // duplicates
}

interface Chest {
    id: number;
    type: 'SILVER' | 'GOLD' | 'MAGICAL';
    unlockTime: number | null; // Timestamp when unlock finishes
    unlockDuration: number; // ms
}

interface Player {
    name: string;
    gold: number;
    gems: number;
    trophies: number;
    collection: UserCard[];
    deck: string[]; // IDs
    chests: (Chest | null)[];
}

interface BattleEntity {
    id: number;
    defId: string;
    team: 0 | 1; // 0: Player (Bottom), 1: Enemy (Top)
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    state: 'IDLE' | 'MOVE' | 'ATTACK';
    targetId: number | null;
    attackTimer: number;
    lane: 'LEFT' | 'RIGHT';
    visualX: number;
    visualY: number;
}

interface Projectile {
    id: number;
    x: number; y: number;
    tx: number; ty: number;
    speed: number;
    damage: number;
    radius: number; // AOE
    team: 0 | 1;
    visualZ: number; // Height for parabola
    maxDist: number;
    startDist: number;
    type: 'ARROW' | 'FIREBALL' | 'ZAP';
}

const INITIAL_PLAYER: Player = {
    name: "King",
    gold: 500,
    gems: 100,
    trophies: 0,
    collection: Object.keys(CARDS).map(k => ({ defId: CARDS[k].id, level: 1, cards: 0 })),
    deck: ['knight', 'archers', 'giant', 'fireball', 'pekka', 'skeletons', 'baby_dragon', 'zap'],
    chests: [null, null, null, null]
};

export const CardBattle: React.FC = () => {
    const [view, setView] = useState<'MENU' | 'DECK' | 'SHOP' | 'BATTLE'>('MENU');
    const [player, setPlayer] = useState<Player>(INITIAL_PLAYER);
    
    // Battle State
    const [elixir, setElixir] = useState(5);
    const [enemyElixir, setEnemyElixir] = useState(5);
    const [hand, setHand] = useState<string[]>([]); // 4 cards
    const [nextCard, setNextCard] = useState<string>('');
    const [selectedCardIdx, setSelectedCardIdx] = useState<number | null>(null);
    const [battleTime, setBattleTime] = useState(180); // 3 min
    const [battleResult, setBattleResult] = useState<'NONE' | 'WIN' | 'LOSS'>('NONE');

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const entities = useRef<BattleEntity[]>([]);
    const projectiles = useRef<Projectile[]>([]);
    const loopRef = useRef(0);
    const towers = useRef<BattleEntity[]>([]); // Keep towers separate ref to easily rebuild

    // --- MENU LOGIC ---
    const upgradeCard = (defId: string) => {
        const idx = player.collection.findIndex(c => c.defId === defId);
        const card = player.collection[idx];
        const cost = card.level * 50;
        const reqCards = card.level * 10;
        
        if (player.gold >= cost && card.cards >= reqCards) {
            const newCol = [...player.collection];
            newCol[idx] = { ...card, level: card.level + 1, cards: card.cards - reqCards };
            setPlayer(p => ({ ...p, gold: p.gold - cost, collection: newCol }));
        }
    };

    const unlockChest = (slotIdx: number) => {
        setPlayer(p => {
            const newChests = [...p.chests];
            const chest = newChests[slotIdx];
            if (chest && !chest.unlockTime) {
                chest.unlockTime = Date.now() + chest.unlockDuration;
            }
            return { ...p, chests: newChests };
        });
    };

    const openChest = (slotIdx: number) => {
        const chest = player.chests[slotIdx];
        if (chest && chest.unlockTime && Date.now() >= chest.unlockTime) {
            // Grant Rewards
            const gold = 50 + Math.floor(Math.random() * 100);
            const gems = Math.floor(Math.random() * 5);
            const newCards = Math.floor(Math.random() * 10) + 5;
            
            // Distribute cards
            const newCol = [...player.collection];
            for(let i=0; i<newCards; i++) {
                const randIdx = Math.floor(Math.random() * newCol.length);
                newCol[randIdx].cards++;
            }

            setPlayer(p => {
                const newChests = [...p.chests];
                newChests[slotIdx] = null;
                return { ...p, gold: p.gold + gold, gems: p.gems + gems, collection: newCol, chests: newChests };
            });
        }
    };

    // --- BATTLE LOGIC ---
    const startBattle = () => {
        setElixir(5);
        setEnemyElixir(5);
        setBattleTime(180);
        setBattleResult('NONE');
        entities.current = [];
        projectiles.current = [];
        
        // Init Hand
        const shuffled = [...player.deck].sort(() => Math.random() - 0.5);
        setHand(shuffled.slice(0, 4));
        setNextCard(shuffled[4]);
        
        // Spawn Towers
        const createTower = (team: 0 | 1, type: 'KING' | 'PRINCESS', x: number, y: number): BattleEntity => ({
            id: Math.random(),
            defId: type,
            team,
            x: x * TILE,
            y: y * TILE,
            hp: type === 'KING' ? 4000 : 2500,
            maxHp: type === 'KING' ? 4000 : 2500,
            state: 'IDLE',
            targetId: null,
            attackTimer: 0,
            lane: x < 9 ? 'LEFT' : 'RIGHT',
            visualX: x * TILE,
            visualY: y * TILE
        });

        // Team 0 (Player - Bottom)
        const pKing = createTower(0, 'KING', 9, 28);
        const pLeft = createTower(0, 'PRINCESS', 3.5, 25);
        const pRight = createTower(0, 'PRINCESS', 14.5, 25);
        
        // Team 1 (Enemy - Top)
        const eKing = createTower(1, 'KING', 9, 3);
        const eLeft = createTower(1, 'PRINCESS', 3.5, 6);
        const eRight = createTower(1, 'PRINCESS', 14.5, 6);

        entities.current = [pKing, pLeft, pRight, eKing, eLeft, eRight];
        towers.current = [...entities.current];
        
        setView('BATTLE');
    };

    useEffect(() => {
        if (view !== 'BATTLE') {
            cancelAnimationFrame(loopRef.current);
            return;
        }

        let lastTime = Date.now();
        const loop = () => {
            const now = Date.now();
            const dt = (now - lastTime) / 1000;
            lastTime = now;
            updateBattle(dt);
            drawBattle();
            if (view === 'BATTLE') loopRef.current = requestAnimationFrame(loop);
        };
        loopRef.current = requestAnimationFrame(loop);

        const timer = setInterval(() => {
            setBattleTime(t => {
                if (t <= 1) {
                    setBattleResult('LOSS'); // Tie breaker logic skipped for brevity
                    return 0;
                }
                return t - 1;
            });
            setElixir(e => Math.min(10, e + 0.35)); // 2.8s for 1 elixir
            setEnemyElixir(e => Math.min(10, e + 0.35));
        }, 1000);

        return () => clearInterval(timer);
    }, [view]);

    const spawnUnit = (defId: string, team: 0 | 1, x: number, y: number) => {
        const def = CARDS[Object.keys(CARDS).find(k => CARDS[k].id === defId) || 'KNIGHT'];
        
        if (def.type === 'SPELL') {
            projectiles.current.push({
                id: Math.random(),
                x: team === 0 ? 9 * TILE : 9 * TILE, // From King tower approx
                y: team === 0 ? 28 * TILE : 3 * TILE,
                tx: x, ty: y,
                speed: 15, // Very fast
                damage: def.dmg,
                radius: (def.radius || 2) * TILE,
                team,
                visualZ: 0,
                maxDist: 1000, // Calc later
                startDist: 0,
                type: defId === 'zap' ? 'ZAP' : 'FIREBALL'
            });
            return;
        }

        // Troop Spawn
        for(let i=0; i<def.count; i++) {
            const offsetX = (Math.random() - 0.5) * TILE;
            const offsetY = (Math.random() - 0.5) * TILE;
            
            entities.current.push({
                id: Math.random(),
                defId,
                team,
                x: x + offsetX,
                y: y + offsetY,
                hp: def.hp,
                maxHp: def.hp,
                state: 'MOVE',
                targetId: null,
                attackTimer: def.deployTime * 60, // frames delay
                lane: x < ARENA_W/2 ? 'LEFT' : 'RIGHT',
                visualX: x + offsetX,
                visualY: y + offsetY
            });
        }
    };

    const updateBattle = (dt: number) => {
        // AI Spawning
        if (Math.random() < 0.01 * (enemyElixir/2)) {
            const deck = Object.keys(CARDS);
            const randCard = CARDS[deck[Math.floor(Math.random() * deck.length)]];
            if (enemyElixir >= randCard.elixir) {
                setEnemyElixir(e => e - randCard.elixir);
                // Spawn Logic
                const laneX = Math.random() > 0.5 ? 3.5 * TILE : 14.5 * TILE;
                spawnUnit(randCard.id, 1, laneX, 10 * TILE);
            }
        }

        // Entity Logic
        entities.current.forEach(ent => {
            if (ent.hp <= 0) return;
            
            // Initial Deploy Delay
            if (ent.attackTimer > 0 && ent.state === 'IDLE') {
                ent.attackTimer--; // Not used accurately with dt, but roughly frame based
                return; 
            }

            const isTower = ent.defId === 'KING' || ent.defId === 'PRINCESS';
            const def = isTower 
                ? { speed: 'SLOW', range: isTower ? 7 : 7.5, hitSpeed: 0.8, dmg: 100, target: 'BOTH' } 
                : Object.values(CARDS).find(c => c.id === ent.defId)!;
            
            // 1. Find Target
            let target = entities.current.find(e => e.id === ent.targetId);
            if (!target || target.hp <= 0 || distance(ent, target) > (def.range * TILE) + 100) { // +100 to stick to target
                // Scan for new target
                let minDist = Infinity;
                let newTarget = null;
                
                entities.current.forEach(other => {
                    if (other.team !== ent.team && other.hp > 0) {
                        // Check target type validity
                        if (def.target === 'BUILDING' && !['KING','PRINCESS'].includes(other.defId)) return;
                        // Add Air check logic here if needed (simplified: all ground hit ground)

                        const d = distance(ent, other);
                        // Aggro range
                        const aggroRange = def.target === 'BUILDING' ? 2000 : 200; // Infinite for building targeters
                        if (d < aggroRange && d < minDist) {
                            minDist = d;
                            newTarget = other;
                        }
                    }
                });
                
                // If no troop/building in range, move to tower
                if (!newTarget && !isTower) {
                    // Default pathfinding target
                    const laneX = ent.lane === 'LEFT' ? 3.5 * TILE : 14.5 * TILE;
                    const targetY = ent.team === 0 ? 4 * TILE : 28 * TILE; // Enemy King/Princess line
                    // Simplified: assume towers exist in entities list
                }
                
                if (newTarget) ent.targetId = (newTarget as BattleEntity).id;
                else ent.targetId = null;
            }

            // 2. State Machine
            target = entities.current.find(e => e.id === ent.targetId);
            
            if (target && target.hp > 0) {
                const dist = distance(ent, target);
                if (dist <= (def.range * TILE)) {
                    ent.state = 'ATTACK';
                    ent.attackTimer -= dt;
                    if (ent.attackTimer <= 0) {
                        ent.attackTimer = def.hitSpeed;
                        // Spawn Projectile or Instant Damage
                        if (def.range > 2) {
                             // Ranged
                             const projType = ent.defId === 'baby_dragon' ? 'FIREBALL' : 'ARROW';
                             projectiles.current.push({
                                 id: Math.random(), x: ent.x, y: ent.y, tx: target.x, ty: target.y,
                                 speed: 12, damage: def.dmg, radius: 0, team: ent.team,
                                 visualZ: 0, maxDist: dist, startDist: dist, type: projType
                             });
                        } else {
                             // Melee
                             target.hp -= def.dmg;
                        }
                    }
                } else if (!isTower) {
                    ent.state = 'MOVE';
                    const angle = Math.atan2(target.y - ent.y, target.x - ent.x);
                    // Speed factor
                    const spd = def.speed === 'SLOW' ? 30 : def.speed === 'MEDIUM' ? 45 : 60;
                    ent.x += Math.cos(angle) * spd * dt;
                    ent.y += Math.sin(angle) * spd * dt;
                }
            } else if (!isTower) {
                // Move towards enemy side
                ent.state = 'MOVE';
                // Determine next waypoint (Bridge or Tower)
                const bridgeY = ARENA_H / 2;
                const laneX = ent.lane === 'LEFT' ? 3.5 * TILE : 14.5 * TILE;
                
                let destX = laneX;
                let destY = ent.team === 0 ? 0 : ARENA_H; // Default end

                // If not crossed bridge, go to bridge
                const crossed = ent.team === 0 ? ent.y < bridgeY : ent.y > bridgeY;
                if (!crossed) {
                    destX = laneX;
                    destY = bridgeY + (ent.team===0 ? -20 : 20);
                } else {
                    // Go to King/Princess
                    // Check if Princess tower alive in lane
                    const pTower = entities.current.find(e => e.team !== ent.team && e.defId === 'PRINCESS' && e.lane === ent.lane && e.hp > 0);
                    if (pTower) {
                        destX = pTower.x; destY = pTower.y;
                    } else {
                        // Go to King
                        const kTower = entities.current.find(e => e.team !== ent.team && e.defId === 'KING');
                        if (kTower) { destX = kTower.x; destY = kTower.y; }
                    }
                }

                const angle = Math.atan2(destY - ent.y, destX - ent.x);
                const spd = def.speed === 'SLOW' ? 30 : def.speed === 'MEDIUM' ? 45 : 60;
                ent.x += Math.cos(angle) * spd * dt;
                ent.y += Math.sin(angle) * spd * dt;
            } else {
                ent.state = 'IDLE';
            }
        });

        // Projectiles
        for(let i=projectiles.current.length-1; i>=0; i--) {
            const p = projectiles.current[i];
            
            if (p.type === 'ZAP') {
                // Instant hit
                entities.current.forEach(e => {
                    if (e.team !== p.team && distance({x:p.tx, y:p.ty} as any, e) < p.radius) {
                        e.hp -= p.damage;
                    }
                });
                projectiles.current.splice(i, 1);
                continue;
            }

            const angle = Math.atan2(p.ty - p.y, p.tx - p.x);
            const move = p.speed * 60 * dt;
            p.x += Math.cos(angle) * move;
            p.y += Math.sin(angle) * move;
            
            const dist = Math.hypot(p.tx - p.x, p.ty - p.y);
            // Parabola height
            const totalDist = p.maxDist;
            const currentDist = p.startDist - dist; // travelled
            // p.visualZ = Math.sin((currentDist / totalDist) * Math.PI) * 100; 

            if (dist < 10) {
                // Hit
                if (p.radius > 0) {
                    // AOE
                    entities.current.forEach(e => {
                        if (e.team !== p.team && distance({x:p.x, y:p.y} as any, e) < p.radius) {
                            e.hp -= p.damage;
                        }
                    });
                } else {
                    // Single target search
                    const target = entities.current.find(e => e.team !== p.team && distance({x:p.x, y:p.y} as any, e) < 20);
                    if (target) target.hp -= p.damage;
                }
                projectiles.current.splice(i, 1);
            }
        }

        // Cleanup Dead
        entities.current = entities.current.filter(e => e.hp > 0);

        // Win Cond
        const pKing = entities.current.find(e => e.team === 0 && e.defId === 'KING');
        const eKing = entities.current.find(e => e.team === 1 && e.defId === 'KING');
        if (!pKing) setBattleResult('LOSS');
        if (!eKing) setBattleResult('WIN');
    };

    const distance = (a: {x:number, y:number}, b: {x:number, y:number}) => Math.hypot(a.x - b.x, a.y - b.y);

    const drawBattle = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // BG
        ctx.fillStyle = '#4ade80'; // Grass
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // River
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(0, ARENA_H/2 - 20, ARENA_W, 40);
        
        // Bridges
        ctx.fillStyle = '#78350f'; // Wood
        ctx.fillRect(3 * TILE, ARENA_H/2 - 25, 3 * TILE, 50); // Left
        ctx.fillRect(12 * TILE, ARENA_H/2 - 25, 3 * TILE, 50); // Right

        // Grid for debug (optional)
        // ctx.strokeStyle = 'rgba(0,0,0,0.1)';
        // for(let x=0; x<ARENA_W; x+=TILE) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x, ARENA_H); ctx.stroke(); }

        // Entities
        // Sort by Y for depth
        const sorted = [...entities.current].sort((a,b) => a.y - b.y);
        sorted.forEach(e => {
            const isTower = e.defId === 'KING' || e.defId === 'PRINCESS';
            const size = isTower ? TILE * 2.5 : TILE * 0.8;
            
            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath(); ctx.ellipse(e.x, e.y, size/2, size/4, 0, 0, Math.PI*2); ctx.fill();

            // Body
            ctx.fillStyle = e.team === 0 ? '#3b82f6' : '#ef4444';
            if (e.defId === 'KING') ctx.fillRect(e.x - size/2, e.y - size, size, size);
            else if (e.defId === 'PRINCESS') ctx.fillRect(e.x - size/3, e.y - size, size/1.5, size);
            else {
                // Unit
                const card = Object.values(CARDS).find(c => c.id === e.defId);
                if (card) {
                     ctx.fillStyle = e.team === 0 ? card.color : '#ef4444';
                     ctx.beginPath(); ctx.arc(e.x, e.y - size/2, size/2, 0, Math.PI*2); ctx.fill();
                     ctx.font = '20px Arial'; ctx.textAlign = 'center';
                     ctx.fillText(card.icon, e.x, e.y - size/2 + 5);
                }
            }

            // HP Bar
            const hpPerc = e.hp / e.maxHp;
            ctx.fillStyle = '#111';
            ctx.fillRect(e.x - 15, e.y - size - 10, 30, 6);
            ctx.fillStyle = e.team === 0 ? '#4ade80' : '#ef4444';
            ctx.fillRect(e.x - 15, e.y - size - 10, 30 * hpPerc, 6);
        });

        // Projectiles
        projectiles.current.forEach(p => {
            ctx.fillStyle = p.team === 0 ? '#60a5fa' : '#f87171';
            ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI*2); ctx.fill();
        });
    };

    const handleFieldClick = (e: React.MouseEvent) => {
        if (selectedCardIdx === null || battleResult !== 'NONE') return;
        
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        const x = (e.clientX - rect.left) * (ARENA_W / rect.width);
        const y = (e.clientY - rect.top) * (ARENA_H / rect.height);

        // Valid Placement? 
        // Player can only place on their side (y > river) unless towers down
        // Simple: y > 480 for player 0
        if (y < ARENA_H/2) return; // Restricted area

        const cardId = hand[selectedCardIdx];
        const card = Object.values(CARDS).find(c => c.id === cardId);
        
        if (card && elixir >= card.elixir) {
            setElixir(e => e - card.elixir);
            spawnUnit(cardId, 0, x, y);
            
            // Cycle Card
            const newHand = [...hand];
            newHand[selectedCardIdx] = nextCard;
            setHand(newHand);
            
            // Pick new next card from deck (randomly excluding current hand)
            const available = player.deck.filter(c => !newHand.includes(c));
            setNextCard(available[Math.floor(Math.random() * available.length)]);
            
            setSelectedCardIdx(null);
        }
    };

    return (
        <div className="w-full h-full bg-slate-900 text-white font-sans overflow-hidden flex flex-col">
            {view === 'MENU' && (
                <div className="flex-1 flex flex-col p-4 bg-[url('https://www.transparenttextures.com/patterns/diagmonds-light.png')] bg-blue-900">
                    {/* Header */}
                    <div className="flex justify-between items-center bg-black/40 p-2 rounded-xl border border-white/10">
                        <div className="flex gap-4">
                            <div className="flex flex-col">
                                <span className="text-xs text-yellow-400 font-bold">GOLD</span>
                                <span className="font-mono">{player.gold}</span>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-xs text-green-400 font-bold">GEMS</span>
                                <span className="font-mono">{player.gems}</span>
                            </div>
                        </div>
                        <div className="font-black text-xl italic">ROYAL CLASH</div>
                        <div className="flex items-center gap-1">
                            <span>🏆</span> {player.trophies}
                        </div>
                    </div>

                    {/* Chest Slots */}
                    <div className="grid grid-cols-4 gap-2 mt-4 h-32">
                        {player.chests.map((chest, i) => (
                            <div key={i} className="bg-slate-800 rounded-xl border-2 border-slate-600 flex flex-col items-center justify-center relative">
                                {chest ? (
                                    <>
                                        <div className="text-4xl mb-1">📦</div>
                                        {chest.unlockTime ? (
                                            Date.now() >= chest.unlockTime ? (
                                                <button onClick={() => openChest(i)} className="bg-yellow-500 text-black text-xs font-bold px-2 py-1 rounded animate-bounce">OPEN</button>
                                            ) : (
                                                <span className="text-xs text-gray-400">Unlocking...</span>
                                            )
                                        ) : (
                                            <button onClick={() => unlockChest(i)} className="bg-blue-600 text-xs px-2 py-1 rounded">UNLOCK</button>
                                        )}
                                    </>
                                ) : (
                                    <span className="text-slate-600 text-xs">EMPTY</span>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Main Action */}
                    <div className="flex-1 flex items-center justify-center">
                        <button onClick={startBattle} className="w-48 h-48 rounded-full bg-yellow-500 border-8 border-yellow-600 shadow-[0_10px_0_#a16207] active:translate-y-2 active:shadow-none flex flex-col items-center justify-center transition-all hover:scale-105">
                            <span className="text-4xl font-black text-white drop-shadow-md">BATTLE</span>
                            <span className="text-xs font-bold text-yellow-900">1v1 RANKED</span>
                        </button>
                    </div>

                    {/* Nav */}
                    <div className="flex justify-around bg-slate-800 p-4 rounded-t-2xl border-t border-white/10">
                        <button onClick={() => setView('SHOP')} className="text-2xl grayscale opacity-50 hover:grayscale-0 hover:opacity-100 transition-all">🛒</button>
                        <button onClick={() => setView('DECK')} className="text-2xl grayscale opacity-50 hover:grayscale-0 hover:opacity-100 transition-all">🃏</button>
                        <button className="text-2xl text-blue-400">⚔️</button>
                        <button className="text-2xl grayscale opacity-50 hover:grayscale-0 hover:opacity-100 transition-all">🛡️</button>
                    </div>
                </div>
            )}

            {view === 'DECK' && (
                <div className="flex-1 flex flex-col p-4 bg-slate-900 overflow-y-auto">
                    <div className="flex justify-between mb-4">
                        <h2 className="text-2xl font-black">BATTLE DECK</h2>
                        <button onClick={() => setView('MENU')} className="text-gray-400">Back</button>
                    </div>
                    
                    {/* Current Deck Grid */}
                    <div className="grid grid-cols-4 gap-2 mb-8">
                        {player.deck.map((id, i) => {
                            const def = Object.values(CARDS).find(c => c.id === id)!;
                            return (
                                <div key={i} className="aspect-[3/4] bg-slate-800 rounded-lg border border-slate-600 flex flex-col items-center justify-center relative">
                                    <div className="text-2xl">{def.icon}</div>
                                    <div className="text-[10px] text-center font-bold mt-1 leading-tight">{def.name}</div>
                                    <div className="absolute top-1 left-1 w-4 h-4 rounded-full bg-purple-600 text-[8px] flex items-center justify-center">{def.elixir}</div>
                                </div>
                            );
                        })}
                    </div>

                    <h3 className="font-bold text-gray-500 mb-2 uppercase">Collection</h3>
                    <div className="grid grid-cols-4 gap-2">
                        {player.collection.map((card, i) => {
                            const def = Object.values(CARDS).find(c => c.id === card.defId)!;
                            const canUpgrade = player.gold >= card.level * 50 && card.cards >= card.level * 10;
                            
                            return (
                                <div key={i} className={`aspect-[3/4] bg-slate-800 rounded-lg border-2 relative ${canUpgrade ? 'border-green-500' : 'border-slate-700'}`}>
                                    <div className="absolute -top-2 -right-2 bg-blue-600 text-[10px] px-1 rounded text-white">Lvl {card.level}</div>
                                    <div className="flex flex-col items-center justify-center h-full" onClick={() => canUpgrade && upgradeCard(card.defId)}>
                                        <div className="text-3xl">{def.icon}</div>
                                        {canUpgrade ? (
                                            <div className="bg-green-500 text-black text-[8px] px-2 py-1 rounded font-bold mt-2 animate-pulse">UPGRADE</div>
                                        ) : (
                                            <div className="w-full bg-black/50 h-1 mt-2 mx-2">
                                                <div className="bg-blue-500 h-full" style={{ width: `${Math.min(100, (card.cards / (card.level*10))*100)}%` }}></div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {view === 'BATTLE' && (
                <div className="flex-1 flex flex-col relative bg-[#4ade80]">
                    {/* Enemy HUD */}
                    <div className="absolute top-2 right-4 flex items-center gap-2 bg-black/30 px-3 py-1 rounded-full z-10">
                        <span className="text-purple-300 font-bold text-sm">{Math.floor(enemyElixir)}</span>
                        <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                    </div>
                    <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-white/20 px-4 py-1 rounded text-white font-mono font-bold z-10">
                        {Math.floor(battleTime/60)}:{String(battleTime%60).padStart(2,'0')}
                    </div>

                    <canvas 
                        ref={canvasRef} 
                        width={ARENA_W} 
                        height={ARENA_H} 
                        onClick={handleFieldClick}
                        className="w-full h-full object-contain"
                    />

                    {/* Player HUD */}
                    <div className="h-48 bg-slate-800 border-t-4 border-slate-900 flex flex-col p-2 z-20">
                        <div className="flex items-center gap-2 mb-2">
                            <div className="text-xl font-black text-purple-400">{Math.floor(elixir)}</div>
                            <div className="flex-1 h-4 bg-black rounded-full overflow-hidden border border-white/10">
                                <div className="h-full bg-purple-600 transition-all duration-200" style={{ width: `${(elixir/10)*100}%` }}></div>
                            </div>
                        </div>

                        <div className="flex gap-2 justify-center h-full pb-2">
                            {/* Next Card */}
                            <div className="w-16 h-20 bg-black/50 rounded-lg flex flex-col items-center justify-center opacity-50 scale-75">
                                <span className="text-[8px] text-white uppercase mb-1">Next</span>
                                <div className="text-2xl">
                                    {Object.values(CARDS).find(c => c.id === nextCard)?.icon}
                                </div>
                            </div>

                            {/* Hand */}
                            {hand.map((id, i) => {
                                const def = Object.values(CARDS).find(c => c.id === id)!;
                                const affordable = elixir >= def.elixir;
                                return (
                                    <div 
                                        key={i}
                                        onClick={() => affordable && setSelectedCardIdx(i)}
                                        className={`
                                            flex-1 max-w-[80px] bg-white rounded-lg border-b-4 border-r-2 active:translate-y-2 active:border-b-0 transition-all relative cursor-pointer
                                            ${selectedCardIdx === i ? 'ring-4 ring-yellow-400 translate-y-[-10px]' : ''}
                                            ${!affordable ? 'grayscale opacity-50' : 'border-slate-400'}
                                        `}
                                    >
                                        <div className="absolute top-1 left-1 w-5 h-5 rounded-full bg-purple-600 border border-white text-white flex items-center justify-center font-bold text-xs shadow-md">
                                            {def.elixir}
                                        </div>
                                        <div className="w-full h-full flex flex-col items-center justify-center p-1">
                                            <div className="text-4xl drop-shadow-lg">{def.icon}</div>
                                            <div className="text-[10px] font-black text-slate-800 uppercase mt-1 leading-none text-center">{def.name}</div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    
                    {/* Results Overlay */}
                    {battleResult !== 'NONE' && (
                        <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-50 animate-in zoom-in">
                            <h1 className={`text-6xl font-black italic mb-4 ${battleResult === 'WIN' ? 'text-yellow-400' : 'text-red-500'}`}>
                                {battleResult === 'WIN' ? 'VICTORY!' : 'DEFEAT'}
                            </h1>
                            <div className="flex gap-4 mb-8">
                                <div className="bg-slate-800 p-4 rounded text-center">
                                    <div className="text-yellow-500 font-bold">GOLD</div>
                                    <div>{battleResult === 'WIN' ? '+45' : '+5'}</div>
                                </div>
                                <div className="bg-slate-800 p-4 rounded text-center">
                                    <div className="text-blue-400 font-bold">TROPHIES</div>
                                    <div>{battleResult === 'WIN' ? '+30' : '-15'}</div>
                                </div>
                            </div>
                            <button onClick={() => setView('MENU')} className="px-10 py-4 bg-blue-600 text-white font-black rounded-xl text-xl">CONTINUE</button>
                        </div>
                    )}
                </div>
            )}

            {view === 'SHOP' && (
                <div className="flex-1 bg-slate-900 p-6">
                    <div className="flex justify-between mb-8">
                        <h2 className="text-3xl font-black text-green-400">SHOP</h2>
                        <button onClick={() => setView('MENU')} className="text-white">Close</button>
                    </div>
                    
                    <h3 className="text-gray-500 font-bold mb-4">DAILY DEALS</h3>
                    <div className="grid grid-cols-3 gap-4 mb-8">
                         {['knight', 'fireball', 'giant'].map((id, i) => {
                             const def = Object.values(CARDS).find(c => c.id === id)!;
                             return (
                                 <div key={i} className="bg-slate-800 p-4 rounded-xl border border-slate-600 flex flex-col items-center">
                                     <div className="text-4xl mb-2">{def.icon}</div>
                                     <div className="text-xs font-bold text-white mb-2">x5 {def.name}</div>
                                     <button className="bg-orange-500 text-white px-4 py-1 rounded font-bold text-sm">200 💰</button>
                                 </div>
                             );
                         })}
                    </div>

                    <h3 className="text-gray-500 font-bold mb-4">TREASURE</h3>
                    <div className="grid grid-cols-2 gap-4">
                         <div className="bg-purple-900/50 p-4 rounded-xl border border-purple-500 flex items-center gap-4">
                             <div className="text-4xl">💎</div>
                             <div>
                                 <div className="font-bold text-white">Pouch of Gems</div>
                                 <div className="text-green-400">$0.99</div>
                             </div>
                         </div>
                         <div className="bg-yellow-900/50 p-4 rounded-xl border border-yellow-500 flex items-center gap-4">
                             <div className="text-4xl">💰</div>
                             <div>
                                 <div className="font-bold text-white">Bucket of Gold</div>
                                 <div className="text-green-400">60 💎</div>
                             </div>
                         </div>
                    </div>
                </div>
            )}
        </div>
    );
};
