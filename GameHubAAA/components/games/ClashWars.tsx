
import React, { useState, useEffect, useRef } from 'react';

// --- DATA & CONFIG ---
const GRID_SIZE = 20;
const CELL_SIZE = 40;

type BuildingType = 'TOWNHALL' | 'GOLD_MINE' | 'ELIXIR_PUMP' | 'BARRACKS' | 'CANNON' | 'WALL' | 'STORAGE';
type UnitType = 'BARBARIAN' | 'ARCHER' | 'GIANT';

interface Building {
    id: string;
    type: BuildingType;
    x: number;
    y: number;
    w: number; // width in cells
    h: number;
    level: number;
    hp: number;
    maxHp: number;
    constructionTime?: number; // ms remaining
    lastHarvest?: number;
}

interface Unit {
    id: number;
    type: UnitType;
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    dmg: number;
    targetId: string | null; // Building ID
    state: 'MOVE' | 'ATTACK' | 'IDLE';
    speed: number;
    range: number;
}

const BUILDING_STATS: Record<BuildingType, {name: string, costGold: number, costElixir: number, w: number, h: number, hp: number, buildTime: number}> = {
    TOWNHALL: { name: 'Town Hall', costGold: 1000, costElixir: 0, w: 3, h: 3, hp: 2000, buildTime: 0 },
    GOLD_MINE: { name: 'Gold Mine', costGold: 0, costElixir: 150, w: 2, h: 2, hp: 400, buildTime: 5000 },
    ELIXIR_PUMP: { name: 'Elixir Pump', costGold: 150, costElixir: 0, w: 2, h: 2, hp: 400, buildTime: 5000 },
    BARRACKS: { name: 'Barracks', costGold: 200, costElixir: 0, w: 3, h: 3, hp: 600, buildTime: 10000 },
    CANNON: { name: 'Cannon', costGold: 500, costElixir: 0, w: 2, h: 2, hp: 800, buildTime: 15000 },
    WALL: { name: 'Wall', costGold: 50, costElixir: 0, w: 1, h: 1, hp: 300, buildTime: 0 },
    STORAGE: { name: 'Storage', costGold: 500, costElixir: 500, w: 2, h: 2, hp: 1000, buildTime: 8000 }
};

const UNIT_STATS: Record<UnitType, {hp: number, dmg: number, speed: number, range: number, costElixir: number, space: number}> = {
    BARBARIAN: { hp: 100, dmg: 15, speed: 2, range: 20, costElixir: 25, space: 1 },
    ARCHER: { hp: 60, dmg: 12, speed: 2.5, range: 100, costElixir: 50, space: 1 },
    GIANT: { hp: 400, dmg: 25, speed: 1.5, range: 20, costElixir: 200, space: 5 }
};

export const ClashWars: React.FC = () => {
    // --- STATE ---
    const [view, setView] = useState<'BASE' | 'ATTACK' | 'SHOP'>('BASE');
    const [resources, setResources] = useState({ gold: 1000, elixir: 1000, gems: 50 });
    const [buildings, setBuildings] = useState<Building[]>([
        { id: 'th1', type: 'TOWNHALL', x: 9, y: 9, w: 3, h: 3, level: 1, hp: 2000, maxHp: 2000 },
        { id: 'gm1', type: 'GOLD_MINE', x: 6, y: 8, w: 2, h: 2, level: 1, hp: 400, maxHp: 400, lastHarvest: Date.now() },
        { id: 'ep1', type: 'ELIXIR_PUMP', x: 13, y: 8, w: 2, h: 2, level: 1, hp: 400, maxHp: 400, lastHarvest: Date.now() },
        { id: 'cn1', type: 'CANNON', x: 8, y: 13, w: 2, h: 2, level: 1, hp: 800, maxHp: 800 }
    ]);
    const [army, setArmy] = useState<UnitType[]>(['BARBARIAN', 'BARBARIAN', 'ARCHER', 'ARCHER', 'GIANT']); // Trained units
    
    // Build Mode
    const [selectedBuild, setSelectedBuild] = useState<BuildingType | null>(null);
    const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
    
    // Attack Mode State
    const [enemyBase, setEnemyBase] = useState<Building[]>([]);
    const [deployedUnits, setDeployedUnits] = useState<Unit[]>([]);
    const [battleResult, setBattleResult] = useState<'NONE' | 'VICTORY' | 'DEFEAT'>('NONE');
    const [loot, setLoot] = useState({ gold: 0, elixir: 0 });
    const [battleTimer, setBattleTimer] = useState(180); // 3 mins

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const loopRef = useRef(0);

    // --- GAME LOOPS ---

    // 1. Resource Generation (Tick every 1s)
    useEffect(() => {
        const interval = setInterval(() => {
            if (view === 'BASE') {
                setBuildings(prev => prev.map(b => {
                    if (b.constructionTime && b.constructionTime > 0) {
                        return { ...b, constructionTime: Math.max(0, b.constructionTime - 1000) };
                    }
                    if (b.type === 'GOLD_MINE' && (!b.constructionTime || b.constructionTime <= 0)) {
                        setResources(r => ({ ...r, gold: Math.min(r.gold + 5, 10000) })); // Cap logic needed
                    }
                    if (b.type === 'ELIXIR_PUMP' && (!b.constructionTime || b.constructionTime <= 0)) {
                        setResources(r => ({ ...r, elixir: Math.min(r.elixir + 5, 10000) }));
                    }
                    return b;
                }));
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [view]);

    // 2. Attack Loop (60 FPS)
    useEffect(() => {
        if (view !== 'ATTACK' || battleResult !== 'NONE') {
            cancelAnimationFrame(loopRef.current);
            return;
        }
        
        let lastTime = Date.now();
        
        const updateBattle = () => {
            const now = Date.now();
            const dt = (now - lastTime) / 16; // Normalize to ~1 frame
            lastTime = now;

            setDeployedUnits(prevUnits => {
                // Move and Attack Logic
                return prevUnits.map(u => {
                    if (u.hp <= 0) return u; // Dead

                    // 1. Find Target if none or dead
                    const targetB = enemyBase.find(b => b.id === u.targetId);
                    if (!u.targetId || !targetB || targetB.hp <= 0) {
                        // Find nearest
                        let nearest: Building | null = null;
                        let minD = Infinity;
                        
                        // Giants prioritize defenses
                        const candidates = u.type === 'GIANT' 
                            ? enemyBase.filter(b => b.type === 'CANNON' && b.hp > 0) 
                            : enemyBase.filter(b => b.hp > 0);
                        
                        // If Giants clear all defenses, target anything
                        const finalCandidates = (candidates.length === 0 && u.type === 'GIANT') 
                            ? enemyBase.filter(b => b.hp > 0) 
                            : candidates;

                        finalCandidates.forEach(b => {
                            // Center of building
                            const bx = b.x * CELL_SIZE + (b.w * CELL_SIZE)/2;
                            const by = b.y * CELL_SIZE + (b.h * CELL_SIZE)/2;
                            const dist = Math.hypot(bx - u.x, by - u.y);
                            if (dist < minD) { minD = dist; nearest = b; }
                        });
                        
                        if (nearest) {
                            // @ts-ignore
                            u.targetId = nearest.id;
                            u.state = 'MOVE';
                        } else {
                            u.state = 'IDLE'; // Victory?
                        }
                    }

                    // 2. Action
                    const target = enemyBase.find(b => b.id === u.targetId);
                    if (target && target.hp > 0) {
                        const tx = target.x * CELL_SIZE + (target.w * CELL_SIZE)/2;
                        const ty = target.y * CELL_SIZE + (target.h * CELL_SIZE)/2;
                        const dist = Math.hypot(tx - u.x, ty - u.y);
                        
                        if (dist <= u.range + (target.w * CELL_SIZE)/2) {
                            u.state = 'ATTACK';
                            // Damage building (Mutate building state via setEnemyBase wrapper later)
                            // We will batch damage updates
                        } else {
                            u.state = 'MOVE';
                            const angle = Math.atan2(ty - u.y, tx - u.x);
                            u.x += Math.cos(angle) * u.speed * dt;
                            u.y += Math.sin(angle) * u.speed * dt;
                        }
                    }
                    return u;
                });
            });

            // Apply Damage to Buildings
            setEnemyBase(prevBase => prevBase.map(b => {
                if (b.hp <= 0) return b;
                let damage = 0;
                deployedUnits.forEach(u => {
                     if (u.targetId === b.id && u.state === 'ATTACK' && u.hp > 0) {
                         damage += u.dmg * 0.05; // Dmg per tick
                     }
                });
                if (damage > 0) {
                    const newHp = Math.max(0, b.hp - damage);
                    if (newHp === 0 && b.hp > 0) {
                        // Destroyed!
                        if (b.type === 'GOLD_MINE' || b.type === 'STORAGE' || b.type === 'TOWNHALL') {
                            setLoot(l => ({ ...l, gold: l.gold + 1000, elixir: l.elixir + 1000 }));
                        }
                    }
                    return { ...b, hp: newHp };
                }
                return b;
            }));
            
            // Defenses firing back
            // Simple logic: Cannons target nearest unit
            const cannons = enemyBase.filter(b => b.type === 'CANNON' && b.hp > 0);
            cannons.forEach(c => {
                // Find target
                const cx = c.x * CELL_SIZE + (c.w*CELL_SIZE)/2;
                const cy = c.y * CELL_SIZE + (c.h*CELL_SIZE)/2;
                
                // Find unit in range (200px)
                setDeployedUnits(prevUnits => {
                    // This is tricky in functional state, assume simplified tick damage
                    // We select a target for the cannon locally?
                    // Let's just map units and hurt the closest one
                    let target: Unit | null = null;
                    let minDist = 250;
                    
                    const nextUnits = [...prevUnits];
                    let hitIdx = -1;

                    nextUnits.forEach((u, i) => {
                        if (u.hp > 0) {
                            const d = Math.hypot(u.x - cx, u.y - cy);
                            if (d < minDist) { minDist = d; target = u; hitIdx = i; }
                        }
                    });

                    if (target && hitIdx !== -1) {
                        // Fire!
                         nextUnits[hitIdx].hp -= 2; // Dmg per tick
                    }
                    return nextUnits;
                });
            });

            // Check Win/Loss
            const allBuildingsDestroyed = enemyBase.every(b => b.hp <= 0);
            if (allBuildingsDestroyed) setBattleResult('VICTORY');
            else {
                const allUnitsDead = deployedUnits.length > 0 && deployedUnits.every(u => u.hp <= 0) && army.length === 0; // wait until all deployed
                if (allUnitsDead) setBattleResult('DEFEAT');
            }

            drawBattle();
            loopRef.current = requestAnimationFrame(updateBattle);
        };

        loopRef.current = requestAnimationFrame(updateBattle);
        return () => cancelAnimationFrame(loopRef.current);
    }, [view, battleResult, enemyBase, deployedUnits]); // Dependencies need to be careful

    // --- HELPERS ---

    const generateEnemyBase = () => {
        const base: Building[] = [];
        // Center TH
        base.push({ id: 'e_th', type: 'TOWNHALL', x: 9, y: 9, w: 3, h: 3, level: 1, hp: 2000, maxHp: 2000 });
        // Defenses
        base.push({ id: 'e_c1', type: 'CANNON', x: 7, y: 9, w: 2, h: 2, level: 1, hp: 800, maxHp: 800 });
        base.push({ id: 'e_c2', type: 'CANNON', x: 13, y: 9, w: 2, h: 2, level: 1, hp: 800, maxHp: 800 });
        // Resources
        base.push({ id: 'e_g1', type: 'GOLD_MINE', x: 9, y: 6, w: 2, h: 2, level: 1, hp: 400, maxHp: 400 });
        base.push({ id: 'e_e1', type: 'ELIXIR_PUMP', x: 9, y: 13, w: 2, h: 2, level: 1, hp: 400, maxHp: 400 });
        
        // Walls around TH
        for(let x=6; x<=14; x++) { base.push({id: `w_${x}_5`, type: 'WALL', x, y: 5, w:1, h:1, hp:300, maxHp:300, level:1}); }
        for(let x=6; x<=14; x++) { base.push({id: `w_${x}_15`, type: 'WALL', x, y: 15, w:1, h:1, hp:300, maxHp:300, level:1}); }
        for(let y=6; y<=14; y++) { base.push({id: `w_5_${y}`, type: 'WALL', x: 5, y, w:1, h:1, hp:300, maxHp:300, level:1}); }
        for(let y=6; y<=14; y++) { base.push({id: `w_15_${y}`, type: 'WALL', x: 15, y, w:1, h:1, hp:300, maxHp:300, level:1}); }

        setEnemyBase(base);
        setDeployedUnits([]);
        setBattleResult('NONE');
        setLoot({ gold: 0, elixir: 0 });
        setBattleTimer(180);
    };

    const deployUnit = (type: UnitType, e: React.MouseEvent) => {
        if (battleResult !== 'NONE') return;
        
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // Check valid spawn zone (Outside red zone - center 14x14 grid roughly)
        // Center is 10,10. Avoid 3-17 range
        const gx = x / CELL_SIZE;
        const gy = y / CELL_SIZE;
        
        if (gx > 3 && gx < 17 && gy > 3 && gy < 17) {
            // Show "Cannot deploy here" visual feedback
            return;
        }

        // Remove from army
        const idx = army.indexOf(type);
        if (idx > -1) {
            const newArmy = [...army];
            newArmy.splice(idx, 1);
            setArmy(newArmy);
            
            // Add to field
            const stats = UNIT_STATS[type];
            setDeployedUnits(prev => [...prev, {
                id: Date.now(),
                type,
                x, y,
                hp: stats.hp, maxHp: stats.hp,
                dmg: stats.dmg,
                speed: stats.speed,
                range: stats.range,
                targetId: null,
                state: 'MOVE'
            }]);
        }
    };

    const handleBuild = (x: number, y: number) => {
        if (!selectedBuild) return;
        const stats = BUILDING_STATS[selectedBuild];
        
        if (resources.gold >= stats.costGold && resources.elixir >= stats.costElixir) {
            // Check overlap
            const overlap = buildings.some(b => 
                x < b.x + b.w && x + stats.w > b.x && y < b.y + b.h && y + stats.h > b.y
            );
            
            if (!overlap && x + stats.w <= GRID_SIZE && y + stats.h <= GRID_SIZE) {
                setResources(r => ({ ...r, gold: r.gold - stats.costGold, elixir: r.elixir - stats.costElixir }));
                setBuildings(prev => [...prev, {
                    id: `b_${Date.now()}`,
                    type: selectedBuild,
                    x, y, w: stats.w, h: stats.h,
                    level: 1,
                    hp: stats.hp, maxHp: stats.hp,
                    constructionTime: stats.buildTime
                }]);
                setSelectedBuild(null);
            }
        } else {
            alert("Not enough resources! Buy Gems?");
        }
    };

    const speedUp = (bId: string) => {
        const cost = 10; // Gems
        if (resources.gems >= cost) {
            setResources(r => ({ ...r, gems: r.gems - cost }));
            setBuildings(prev => prev.map(b => b.id === bId ? { ...b, constructionTime: 0 } : b));
        }
    };

    // --- RENDERING ---
    const drawBattle = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Grass
        ctx.fillStyle = '#3f6212';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Grid (Spawn Zone Red tint)
        ctx.fillStyle = 'rgba(255, 0, 0, 0.1)';
        ctx.fillRect(3 * CELL_SIZE, 3 * CELL_SIZE, 14 * CELL_SIZE, 14 * CELL_SIZE);

        // Buildings
        enemyBase.forEach(b => drawBuilding(ctx, b));

        // Units
        deployedUnits.forEach(u => {
            if (u.hp <= 0) return;
            ctx.fillStyle = u.type === 'BARBARIAN' ? 'yellow' : u.type === 'ARCHER' ? '#f472b6' : '#fdba74';
            ctx.beginPath(); ctx.arc(u.x, u.y, 6, 0, Math.PI*2); ctx.fill();
            // HP Bar
            ctx.fillStyle = 'red'; ctx.fillRect(u.x - 8, u.y - 12, 16, 3);
            ctx.fillStyle = 'green'; ctx.fillRect(u.x - 8, u.y - 12, 16 * (u.hp/u.maxHp), 3);
        });

        // Projectiles (Visual only for now)
        deployedUnits.forEach(u => {
            if (u.type === 'ARCHER' && u.state === 'ATTACK') {
                const t = enemyBase.find(b => b.id === u.targetId);
                if (t) {
                    ctx.strokeStyle = 'white'; ctx.beginPath(); 
                    ctx.moveTo(u.x, u.y); 
                    ctx.lineTo(t.x*CELL_SIZE + t.w*CELL_SIZE/2, t.y*CELL_SIZE + t.h*CELL_SIZE/2); 
                    ctx.stroke();
                }
            }
        });
    };

    const drawBuilding = (ctx: CanvasRenderingContext2D, b: Building) => {
        if (b.hp <= 0) return; // Ruin visual later
        
        const x = b.x * CELL_SIZE;
        const y = b.y * CELL_SIZE;
        const w = b.w * CELL_SIZE;
        const h = b.h * CELL_SIZE;

        // Base
        ctx.fillStyle = b.type === 'TOWNHALL' ? '#1e40af' : b.type === 'GOLD_MINE' ? '#eab308' : b.type === 'ELIXIR_PUMP' ? '#a855f7' : b.type === 'WALL' ? '#cbd5e1' : '#9ca3af';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#000'; ctx.strokeRect(x, y, w, h);
        
        // Details
        if (b.type === 'TOWNHALL') { ctx.fillStyle = '#fbbf24'; ctx.fillRect(x+w/4, y+h/4, w/2, h/2); }
        if (b.type === 'CANNON') { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x+w/2, y+h/2, w/3, 0, Math.PI*2); ctx.fill(); }

        // HP Bar
        ctx.fillStyle = '#000'; ctx.fillRect(x, y-6, w, 4);
        ctx.fillStyle = '#22c55e'; ctx.fillRect(x, y-6, w * (b.hp/b.maxHp), 4);
    };

    return (
        <div className="w-full h-full bg-slate-950 flex flex-col relative font-sans select-none">
            {/* TOP HUD */}
            <div className="flex justify-between items-center p-2 bg-slate-900 border-b border-white/10 z-20">
                <div className="flex gap-4">
                    <div className="flex flex-col bg-slate-800 px-3 py-1 rounded border border-yellow-600">
                        <span className="text-xs text-yellow-500 font-bold">GOLD</span>
                        <span className="text-white font-mono">{resources.gold}</span>
                    </div>
                    <div className="flex flex-col bg-slate-800 px-3 py-1 rounded border border-purple-600">
                        <span className="text-xs text-purple-400 font-bold">ELIXIR</span>
                        <span className="text-white font-mono">{resources.elixir}</span>
                    </div>
                    <div className="flex flex-col bg-slate-800 px-3 py-1 rounded border border-green-600 cursor-pointer hover:bg-slate-700" onClick={() => setView('SHOP')}>
                        <span className="text-xs text-green-400 font-bold">GEMS +</span>
                        <span className="text-white font-mono">{resources.gems}</span>
                    </div>
                </div>
                <div className="text-white font-black italic text-xl drop-shadow-lg">CLASH WARS</div>
            </div>

            {/* MAIN VIEW */}
            <div className="flex-1 relative overflow-hidden bg-[#3f6212]">
                {view === 'BASE' && (
                    <div className="relative w-full h-full overflow-auto flex items-center justify-center">
                        <div 
                            className="relative grid bg-green-700 border-4 border-green-900 shadow-2xl"
                            style={{ 
                                width: GRID_SIZE * CELL_SIZE, 
                                height: GRID_SIZE * CELL_SIZE,
                                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`
                            }}
                        >
                            {/* Grid Lines */}
                            <div className="absolute inset-0 pointer-events-none opacity-20" 
                                style={{ backgroundImage: `linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)`, backgroundSize: `${CELL_SIZE}px ${CELL_SIZE}px` }} 
                            />

                            {/* Buildings */}
                            {buildings.map(b => (
                                <div 
                                    key={b.id}
                                    onClick={() => setSelectedBuildingId(b.id)}
                                    className={`absolute flex items-center justify-center transition-all cursor-pointer
                                        ${b.type === 'WALL' ? 'bg-slate-300' : b.type === 'TOWNHALL' ? 'bg-blue-800' : 'bg-slate-700'}
                                        ${selectedBuildingId === b.id ? 'ring-4 ring-white z-10' : 'z-0'}
                                    `}
                                    style={{
                                        left: b.x * CELL_SIZE, top: b.y * CELL_SIZE,
                                        width: b.w * CELL_SIZE, height: b.h * CELL_SIZE,
                                    }}
                                >
                                    {b.constructionTime && b.constructionTime > 0 ? (
                                        <div className="text-white text-xs font-bold text-center">
                                            <div className="animate-spin mb-1">🔨</div>
                                            {(b.constructionTime/1000).toFixed(0)}s
                                        </div>
                                    ) : (
                                        <div className="text-center">
                                            <div className="text-2xl">
                                                {b.type === 'TOWNHALL' && '🏰'}
                                                {b.type === 'GOLD_MINE' && '💰'}
                                                {b.type === 'ELIXIR_PUMP' && '🧪'}
                                                {b.type === 'CANNON' && '💣'}
                                                {b.type === 'BARRACKS' && '⚔️'}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}

                            {/* Ghost Building for Placement */}
                            {selectedBuild && (
                                <div className="absolute inset-0 z-20" onClick={(e) => {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const x = Math.floor((e.clientX - rect.left) / CELL_SIZE);
                                    const y = Math.floor((e.clientY - rect.top) / CELL_SIZE);
                                    handleBuild(x, y);
                                }}>
                                    {/* Mouse follower handled by simple hover effect or grid click for now */}
                                    <div className="w-full h-full cursor-crosshair bg-black/10"></div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {view === 'ATTACK' && (
                    <canvas 
                        ref={canvasRef}
                        width={GRID_SIZE * CELL_SIZE}
                        height={GRID_SIZE * CELL_SIZE}
                        onClick={(e) => {
                            const armyList = [...new Set(army)]; // Unique types available
                            // For simplicity, deploy first available type or currently selected. 
                            // Let's just deploy first available unit in list for now to keep UI simple
                            if (army.length > 0) deployUnit(army[0], e);
                        }}
                        className="mx-auto my-auto shadow-2xl border-4 border-red-900"
                    />
                )}
            </div>

            {/* BOTTOM UI */}
            <div className="h-32 bg-slate-900 border-t border-white/10 p-2 flex gap-2 overflow-x-auto">
                {view === 'BASE' && !selectedBuild && !selectedBuildingId && (
                    <>
                        <button onClick={() => { generateEnemyBase(); setView('ATTACK'); }} className="w-24 h-full bg-orange-600 rounded-xl flex flex-col items-center justify-center hover:scale-105 transition-transform">
                            <span className="text-4xl">⚔️</span>
                            <span className="font-black text-white">ATTACK</span>
                        </button>
                        <div className="w-px bg-white/10 mx-2"></div>
                        {Object.entries(BUILDING_STATS).map(([type, stats]) => (
                            <button 
                                key={type} 
                                onClick={() => setSelectedBuild(type as BuildingType)}
                                disabled={resources.gold < stats.costGold || resources.elixir < stats.costElixir}
                                className="min-w-[80px] h-full bg-slate-800 rounded-lg border border-white/5 flex flex-col items-center justify-center hover:bg-slate-700 disabled:opacity-50"
                            >
                                <span className="text-2xl mb-1">
                                    {type === 'WALL' ? '🧱' : type === 'TOWNHALL' ? '🏰' : type === 'CANNON' ? '💣' : '🏠'}
                                </span>
                                <span className="text-[10px] font-bold text-white">{stats.name}</span>
                                <span className="text-[10px] text-yellow-500">{stats.costGold > 0 ? `🟡${stats.costGold}` : `🟣${stats.costElixir}`}</span>
                            </button>
                        ))}
                    </>
                )}

                {selectedBuildingId && view === 'BASE' && (
                    <div className="flex items-center gap-4 w-full px-4">
                        <div className="text-white">
                            <h3 className="font-bold text-xl">{buildings.find(b => b.id === selectedBuildingId)?.type}</h3>
                            <p className="text-xs text-gray-400">Level {buildings.find(b => b.id === selectedBuildingId)?.level}</p>
                        </div>
                        
                        {/* Speed Up Button */}
                        {buildings.find(b => b.id === selectedBuildingId)?.constructionTime ? (
                             <button onClick={() => speedUp(selectedBuildingId)} className="px-6 py-3 bg-green-600 text-white font-bold rounded animate-pulse">
                                 FINISH NOW (10 💎)
                             </button>
                        ) : (
                             <button className="px-6 py-3 bg-blue-600 text-white font-bold rounded">
                                 UPGRADE
                             </button>
                        )}

                        <button onClick={() => setSelectedBuildingId(null)} className="ml-auto px-4 py-2 border border-white/20 text-white rounded">CLOSE</button>
                    </div>
                )}

                {view === 'ATTACK' && (
                    <div className="flex gap-2 w-full items-center">
                        {['BARBARIAN', 'ARCHER', 'GIANT'].map(type => {
                            const count = army.filter(u => u === type).length;
                            return (
                                <div key={type} className={`relative w-20 h-full bg-slate-800 rounded border-2 ${count > 0 ? 'border-white cursor-pointer' : 'border-slate-700 opacity-50'}`}>
                                    <div className="absolute top-1 right-1 bg-blue-600 text-white text-xs font-bold px-1 rounded">{count}</div>
                                    <div className="flex items-center justify-center h-full text-3xl">
                                        {type === 'BARBARIAN' ? '🗡️' : type === 'ARCHER' ? '🏹' : '🦍'}
                                    </div>
                                </div>
                            );
                        })}
                        
                        {/* Battle Status */}
                        <div className="ml-auto text-white text-center">
                            <div className="text-2xl font-black">{battleResult === 'NONE' ? 'FIGHT!' : battleResult}</div>
                            {battleResult !== 'NONE' && (
                                <button onClick={() => setView('BASE')} className="mt-1 bg-white text-black font-bold px-4 py-1 rounded">RETURN HOME</button>
                            )}
                            {battleResult === 'VICTORY' && (
                                <div className="text-xs text-yellow-400 mt-1">LOOT: {loot.gold} Gold, {loot.elixir} Elixir</div>
                            )}
                        </div>
                    </div>
                )}

                {view === 'SHOP' && (
                    <div className="absolute inset-0 bg-slate-900 z-50 flex flex-col">
                        <div className="p-4 border-b border-white/10 flex justify-between">
                            <h2 className="text-2xl font-black text-green-400">GEM STORE</h2>
                            <button onClick={() => setView('BASE')} className="text-white font-bold">CLOSE</button>
                        </div>
                        <div className="flex-1 p-8 grid grid-cols-3 gap-4">
                            {[100, 500, 1200, 2500, 6500, 14000].map((amt, i) => (
                                <button key={i} onClick={() => setResources(r => ({ ...r, gems: r.gems + amt }))} className="bg-slate-800 p-4 rounded-xl border border-green-500/30 hover:bg-slate-700 flex flex-col items-center">
                                    <div className="text-4xl mb-2">💎</div>
                                    <div className="text-xl font-bold text-white">{amt} GEMS</div>
                                    <div className="text-green-400 font-mono">${(amt/100).toFixed(2)}</div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
