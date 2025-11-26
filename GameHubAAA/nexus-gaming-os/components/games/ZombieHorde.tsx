
import React, { useRef, useEffect, useState } from 'react';

// Interfaces
interface Entity { id: number; x: number; y: number; vy: number; grounded: boolean; }
interface Gate { x: number; y: number; w: number; h: number; type: 'MULT' | 'ADD'; value: number; color: string; hp: number; }
interface Obstacle { x: number; y: number; type: 'MINE' | 'BARRIER' | 'ENEMY'; hp?: number; width: number; height: number; }

export const ZombieHorde: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'GAMEOVER' | 'WIN'>('START');
    const [squadSize, setSquadSize] = useState(1);

    // Game State
    const player = useRef({ x: 400, y: 500, speed: 6 });
    const squad = useRef<Entity[]>([{id: 1, x: 400, y: 500, vy: 0, grounded: true}]);
    const gates = useRef<Gate[]>([]);
    const obstacles = useRef<Obstacle[]>([]);
    const worldY = useRef(0);
    const keys = useRef<Record<string, boolean>>({});
    
    // Projectiles
    const projectiles = useRef<{x: number, y: number, vy: number}[]>([]);
    const frame = useRef(0);

    const generateLevel = () => {
        gates.current = [];
        obstacles.current = [];
        projectiles.current = [];
        worldY.current = 0;
        squad.current = [{id: Date.now(), x: 400, y: 500, vy: 0, grounded: true}];
        setSquadSize(1);

        // Procedural Generation
        for (let i = 1; i < 40; i++) {
            const y = -i * 800;
            
            // Gates
            gates.current.push({
                x: Math.random() > 0.5 ? 200 : 600,
                y: y,
                w: 200, h: 20,
                type: Math.random() > 0.6 ? 'MULT' : 'ADD',
                value: Math.random() > 0.6 ? Math.floor(Math.random()*2)+2 : Math.floor(Math.random()*20)+10,
                color: '#3b82f6',
                hp: 5 
            });

            // Mines (Jump over)
            if (Math.random() > 0.4) {
                obstacles.current.push({ x: 150 + Math.random() * 500, y: y + 350, type: 'MINE', width: 40, height: 20 });
            }
            
            // Barriers (Shoot to destroy)
            if (Math.random() > 0.6) {
                 obstacles.current.push({ x: 100 + Math.random()*400, y: y + 150, type: 'BARRIER', hp: 5, width: 100, height: 40 });
            }
        }
        // Boss
        obstacles.current.push({ x: 400, y: -32000, type: 'ENEMY', hp: 500, width: 200, height: 200 });
    };

    const update = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        frame.current++;

        // --- INPUT ---
        if (keys.current['ArrowLeft']) player.current.x -= 8;
        if (keys.current['ArrowRight']) player.current.x += 8;
        player.current.x = Math.max(100, Math.min(700, player.current.x));

        // Jump
        if ((keys.current['ArrowUp'] || keys.current[' '])) {
            squad.current.forEach(m => {
                if (m.grounded) { m.vy = -12; m.grounded = false; }
            });
        }

        // Shoot
        if (keys.current['Shift'] || keys.current['b']) { // 'b' from mobile controls
             if (frame.current % 5 === 0) { // Fire rate
                 projectiles.current.push({ x: player.current.x, y: 480, vy: -15 });
             }
        }

        // World Scroll
        worldY.current += player.current.speed;

        // --- LOGIC ---
        
        // Projectiles
        for (let i = projectiles.current.length - 1; i >= 0; i--) {
            const p = projectiles.current[i];
            p.y += p.vy;
            
            // Collision with Obstacles
            let hit = false;
            for (let j = obstacles.current.length - 1; j >= 0; j--) {
                const o = obstacles.current[j];
                const screenY = o.y + worldY.current;
                if (screenY > -100 && screenY < 600) {
                    if (Math.abs(p.x - o.x) < o.width && Math.abs(p.y - screenY) < o.height) {
                        if (o.hp) o.hp--;
                        if (o.hp && o.hp <= 0 && o.type !== 'MINE') obstacles.current.splice(j, 1);
                        hit = true;
                        break;
                    }
                }
            }
            // Collision with Gates (Increase value)
            if (!hit) {
                 for(let k=0; k<gates.current.length; k++) {
                     const g = gates.current[k];
                     const sy = g.y + worldY.current;
                     if (sy > 0 && sy < 600 && Math.abs(p.x - g.x) < g.w/2 && Math.abs(p.y - sy) < 20) {
                         if (g.hp > 0) { g.hp--; g.value += g.type === 'MULT' ? 1 : 5; }
                         hit = true; break;
                     }
                 }
            }
            
            if (hit || p.y < 0) projectiles.current.splice(i, 1);
        }

        // Squad Physics (Gravity + Swarm)
        squad.current.forEach((m, i) => {
            // Gravity
            if (!m.grounded) {
                m.vy += 0.8;
                // Floor
                if (m.y + m.vy >= 500) {
                    m.y = 500;
                    m.vy = 0;
                    m.grounded = true;
                }
            }
            m.y += m.vy;

            // Swarm X
            const targetX = player.current.x + (Math.sin(i + Date.now()/100) * (5 + Math.sqrt(squad.current.length)*2));
            m.x += (targetX - m.x) * 0.1;
        });

        // Collisions (Player vs World)
        // Gates
        for (let i = gates.current.length - 1; i >= 0; i--) {
            const g = gates.current[i];
            const screenY = g.y + worldY.current;
            
            if (screenY > 480 && screenY < 520) {
                const hit = squad.current.some(m => Math.abs(m.x - g.x) < g.w/2 && Math.abs(m.y - 500) < 20);
                if (hit) {
                    applyGate(g);
                    gates.current.splice(i, 1);
                }
            }
        }

        // Obstacles
        for (let i = obstacles.current.length - 1; i >= 0; i--) {
            const o = obstacles.current[i];
            const screenY = o.y + worldY.current;
            if (screenY > 450 && screenY < 550) {
                if (o.type === 'MINE') {
                    for (let k = squad.current.length - 1; k >= 0; k--) {
                        const m = squad.current[k];
                        if (m.grounded && Math.abs(m.x - o.x) < 30) {
                            squad.current.splice(k, 1); // Boom
                        }
                    }
                } else if (o.type === 'BARRIER' || o.type === 'ENEMY') {
                     // Crash logic
                     const crashers = squad.current.filter(m => Math.abs(m.x - o.x) < o.width/2 && Math.abs(m.y - 500) < 20);
                     if (crashers.length > 0) {
                         // Remove crashers
                         squad.current = squad.current.filter(m => !crashers.includes(m));
                         o.hp = (o.hp || 0) - crashers.length;
                         if (o.hp <= 0) { 
                             if(o.type === 'ENEMY') setGameState('WIN');
                             else obstacles.current.splice(i, 1);
                         }
                     }
                }
            }
        }

        // Cleanup
        if (squad.current.length <= 0) setGameState('GAMEOVER');
        setSquadSize(squad.current.length);

        // --- RENDER ---
        ctx.fillStyle = '#111827';
        ctx.fillRect(0,0,canvas.width, canvas.height);
        
        // Grid Floor effect
        ctx.strokeStyle = '#374151';
        const offset = worldY.current % 100;
        for(let y=offset; y<600; y+=100) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(800,y); ctx.stroke(); }
        for(let x=100; x<700; x+=100) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,600); ctx.stroke(); }

        // Projectiles
        ctx.fillStyle = '#facc15';
        projectiles.current.forEach(p => ctx.fillRect(p.x-2, p.y, 4, 10));

        // Draw World Objects
        // Gates
        gates.current.forEach(g => {
            const sy = g.y + worldY.current;
            if (sy > -100 && sy < 700) {
                ctx.fillStyle = g.type === 'MULT' ? 'rgba(59, 130, 246, 0.6)' : 'rgba(34, 197, 94, 0.6)';
                ctx.fillRect(g.x - g.w/2, sy, g.w, 40); // Gate Body
                ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(g.x-g.w/2, sy, g.w, 40);
                
                ctx.fillStyle = '#fff';
                ctx.font = '900 30px Arial';
                ctx.textAlign = 'center';
                ctx.fillText(g.type === 'MULT' ? `x${g.value}` : `+${g.value}`, g.x, sy + 30);
            }
        });

        // Obstacles
        obstacles.current.forEach(o => {
            const sy = o.y + worldY.current;
            if (sy > -100 && sy < 700) {
                if (o.type === 'MINE') {
                    ctx.fillStyle = '#ef4444';
                    ctx.beginPath(); ctx.arc(o.x, sy, 15, 0, Math.PI*2); ctx.fill();
                    ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
                    ctx.beginPath(); ctx.arc(o.x, sy, 30 + Math.sin(frame.current*0.1)*5, 0, Math.PI*2); ctx.fill();
                } else if (o.type === 'BARRIER') {
                    ctx.fillStyle = '#d97706';
                    ctx.fillRect(o.x - o.width/2, sy - o.height, o.width, o.height);
                    ctx.fillStyle = '#fff';
                    ctx.fillText(`${o.hp}`, o.x, sy - 10);
                } else if (o.type === 'ENEMY') {
                    // Boss
                    ctx.fillStyle = '#7f1d1d';
                    ctx.fillRect(o.x - o.width/2, sy - o.height, o.width, o.height);
                    // Eyes
                    ctx.fillStyle = '#facc15';
                    ctx.fillRect(o.x - 40, sy - 150, 20, 20);
                    ctx.fillRect(o.x + 20, sy - 150, 20, 20);
                    ctx.fillStyle = '#fff';
                    ctx.fillText(`BOSS HP: ${o.hp}`, o.x, sy - 220);
                }
            }
        });

        // Squad
        squad.current.forEach(m => {
            ctx.fillStyle = '#3b82f6';
            const bob = Math.abs(Math.sin(frame.current * 0.2)) * 5;
            
            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.beginPath(); ctx.ellipse(m.x, 500 + 10, 8, 3, 0, 0, Math.PI*2); ctx.fill();
            
            // Body
            ctx.fillStyle = '#3b82f6';
            ctx.fillRect(m.x - 6, m.y - 10 - bob, 12, 12); // Torso
            ctx.fillStyle = '#fff'; // Head
            ctx.fillRect(m.x - 4, m.y - 20 - bob, 8, 8);
            
            // Gun
            ctx.fillStyle = '#000';
            ctx.fillRect(m.x + 4, m.y - 12 - bob, 8, 4);
        });

        // HUD
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`${squadSize} UNITS`, player.current.x, player.current.y - 50);
        
        requestAnimationFrame(update);
    };

    const applyGate = (g: Gate) => {
        let count = squad.current.length;
        let target = count;
        if (g.type === 'MULT') target = count * g.value;
        if (g.type === 'ADD') target = count + g.value;
        if (target > 500) target = 500; // Cap

        for(let i=count; i<target; i++) {
            squad.current.push({
                id: Math.random(),
                x: player.current.x + (Math.random()-0.5)*20,
                y: 500,
                vy: -5 - Math.random()*5, // Pop up effect
                grounded: false
            });
        }
    };

    useEffect(() => {
        const kd = (e: KeyboardEvent) => keys.current[e.key] = true;
        const ku = (e: KeyboardEvent) => keys.current[e.key] = false;
        window.addEventListener('keydown', kd);
        window.addEventListener('keyup', ku);
        if (gameState === 'PLAYING') requestAnimationFrame(update);
        return () => {
            window.removeEventListener('keydown', kd);
            window.removeEventListener('keyup', ku);
        }
    }, [gameState]);

    return (
        <div className="relative w-full h-full bg-black flex flex-col items-center justify-center">
            <canvas ref={canvasRef} width={800} height={600} className="bg-gray-900 border-4 border-blue-500/30 rounded-xl max-w-full max-h-full" />
            {gameState === 'START' && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-10 animate-in zoom-in">
                    <h1 className="text-7xl font-black text-blue-500 mb-4 italic">ZOMBIE HORDE</h1>
                    <p className="text-gray-300 mb-8 font-mono text-xl">MULTIPLY • JUMP • CONQUER</p>
                    <button onClick={() => { generateLevel(); setGameState('PLAYING'); }} className="px-10 py-4 bg-blue-600 text-white font-black rounded-xl text-2xl hover:scale-105 transition-transform shadow-[0_0_30px_#2563eb]">START RUN</button>
                </div>
            )}
            {gameState === 'GAMEOVER' && (
                <div className="absolute inset-0 bg-red-900/90 flex flex-col items-center justify-center z-10 animate-in fade-in">
                    <h1 className="text-6xl font-black text-white mb-4">SQUAD WIPED</h1>
                    <button onClick={() => setGameState('START')} className="px-8 py-3 bg-white text-red-900 font-bold rounded hover:scale-105">RETRY</button>
                </div>
            )}
            {gameState === 'WIN' && (
                <div className="absolute inset-0 bg-green-900/90 flex flex-col items-center justify-center z-10 animate-in fade-in">
                    <h1 className="text-6xl font-black text-white mb-4">BASE DESTROYED!</h1>
                    <p className="text-xl text-green-200 mb-8">Survivors: {squadSize}</p>
                    <button onClick={() => setGameState('START')} className="px-8 py-3 bg-white text-green-900 font-bold rounded hover:scale-105">PLAY AGAIN</button>
                </div>
            )}
        </div>
    );
};
