
import React, { useRef, useEffect, useState } from 'react';

// --- GAME CONFIGURATION ---
interface Platform { x: number, y: number, w: number, h: number, type?: 'normal' | 'bouncy' | 'moving' }
interface Enemy { id: number, x: number, y: number, w: number, h: number, patrolStart: number, patrolEnd: number, speed: number, direction: number }
interface Coin { id: number, x: number, y: number, collected: boolean }
interface LevelData {
    platforms: Platform[];
    enemies: Enemy[];
    coins: Coin[];
    goal: { x: number, y: number, w: number, h: number };
    spawn: { x: number, y: number };
}

const LEVEL_1: LevelData = {
    spawn: { x: 50, y: 300 },
    platforms: [
        { x: 0, y: 380, w: 1000, h: 40 }, // Ground
        { x: 300, y: 280, w: 150, h: 20 },
        { x: 550, y: 200, w: 100, h: 20 },
        { x: 100, y: 150, w: 100, h: 20 },
        { x: 750, y: 150, w: 200, h: 20 },
    ],
    enemies: [
        { id: 1, x: 350, y: 250, w: 30, h: 30, patrolStart: 300, patrolEnd: 450, speed: 2, direction: 1 },
    ],
    coins: [
        { id: 1, x: 375, y: 240, collected: false },
        { id: 2, x: 600, y: 160, collected: false },
        { id: 3, x: 150, y: 110, collected: false },
    ],
    goal: { x: 900, y: 320, w: 40, h: 60 }
};

export const JumpQuest: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [score, setScore] = useState(0);
    const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'GAMEOVER' | 'WIN'>('START');
    const [level, setLevel] = useState(1);

    // Physics State
    const player = useRef({ 
        x: 50, y: 300, w: 30, h: 30, 
        vx: 0, vy: 0, 
        grounded: false, 
        doubleJump: true,
        facing: 1 
    });
    const levelState = useRef<LevelData>(JSON.parse(JSON.stringify(LEVEL_1)));
    const keys = useRef<Record<string, boolean>>({});
    const particles = useRef<{x:number, y:number, vx:number, vy:number, life:number, color:string}[]>([]);

    const reqRef = useRef<number>(0);

    // Constants
    const GRAVITY = 0.5;
    const JUMP_FORCE = -10;
    const SPEED = 5;
    const FRICTION = 0.8;

    const initGame = () => {
        player.current = { x: LEVEL_1.spawn.x, y: LEVEL_1.spawn.y, w: 30, h: 30, vx: 0, vy: 0, grounded: false, doubleJump: true, facing: 1 };
        levelState.current = JSON.parse(JSON.stringify(LEVEL_1)); // Deep reset
        particles.current = [];
        setScore(0);
        setGameState('PLAYING');
    };

    const spawnParticles = (x: number, y: number, color: string, count: number) => {
        for(let i=0; i<count; i++) {
            particles.current.push({
                x, y,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10,
                life: 1.0,
                color
            });
        }
    };

    const update = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const p = player.current;
        const l = levelState.current;

        // --- PHYSICS ---
        // Input
        if (keys.current['ArrowLeft']) { p.vx = -SPEED; p.facing = -1; }
        if (keys.current['ArrowRight']) { p.vx = SPEED; p.facing = 1; }
        
        // Friction / Inertia (simplified)
        if (!keys.current['ArrowLeft'] && !keys.current['ArrowRight']) {
            p.vx *= FRICTION;
            if (Math.abs(p.vx) < 0.1) p.vx = 0;
        }

        p.vy += GRAVITY;

        // Apply Velocity
        p.x += p.vx;
        // X Collision
        checkWallCollision(p, l.platforms);

        p.y += p.vy;
        // Y Collision
        p.grounded = false;
        checkFloorCollision(p, l.platforms);

        // Death pit
        if (p.y > canvas.height) setGameState('GAMEOVER');

        // --- ENTITIES ---
        // Enemies
        l.enemies.forEach(e => {
            // Patrol Logic
            e.x += e.speed * e.direction;
            if (e.x > e.patrolEnd) e.direction = -1;
            if (e.x < e.patrolStart) e.direction = 1;

            // Collision with Player
            if (rectIntersect(p, e)) {
                // Mario stomp logic
                if (p.vy > 0 && p.y + p.h - 10 < e.y + e.h / 2) {
                    // Kill enemy
                    e.x = -999; // Hacky remove
                    p.vy = JUMP_FORCE * 0.7; // Bounce
                    spawnParticles(e.x + e.w/2, e.y + e.h/2, '#ef4444', 10);
                    setScore(s => s + 200);
                } else {
                    // Kill Player
                    spawnParticles(p.x, p.y, '#ffffff', 20);
                    setGameState('GAMEOVER');
                }
            }
        });

        // Coins
        l.coins.forEach(c => {
            if (!c.collected) {
                // Circle collision approx
                const dist = Math.hypot((p.x + p.w/2) - (c.x + 10), (p.y + p.h/2) - (c.y + 10));
                if (dist < 25) {
                    c.collected = true;
                    setScore(s => s + 100);
                    spawnParticles(c.x, c.y, '#facc15', 5);
                }
            }
        });

        // Goal
        if (rectIntersect(p, l.goal)) {
            setGameState('WIN');
        }

        // --- RENDER ---
        // Sky
        const grd = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grd.addColorStop(0, "#38bdf8");
        grd.addColorStop(1, "#bae6fd");
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Platforms
        ctx.fillStyle = '#65a30d';
        l.platforms.forEach(plat => {
            ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
            // Detail
            ctx.fillStyle = '#4d7c0f';
            ctx.fillRect(plat.x, plat.y + plat.h - 5, plat.w, 5); // Shadow
            ctx.fillStyle = '#84cc16';
            ctx.fillRect(plat.x, plat.y, plat.w, 5); // Highlight
            ctx.fillStyle = '#65a30d'; // Reset
        });

        // Enemies
        l.enemies.forEach(e => {
            if (e.x > -100) {
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(e.x, e.y, e.w, e.h);
                // Eyes
                ctx.fillStyle = '#fff';
                ctx.fillRect(e.x + (e.direction === 1 ? 18 : 4), e.y + 5, 8, 8);
                ctx.fillStyle = '#000';
                ctx.fillRect(e.x + (e.direction === 1 ? 22 : 6), e.y + 7, 2, 2);
            }
        });

        // Coins
        l.coins.forEach(c => {
            if (!c.collected) {
                const bob = Math.sin(Date.now() / 200) * 3;
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                ctx.arc(c.x + 10, c.y + 10 + bob, 8, 0, Math.PI*2);
                ctx.fill();
                ctx.lineWidth = 2;
                ctx.strokeStyle = '#ca8a04';
                ctx.stroke();
            }
        });

        // Goal
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(l.goal.x, l.goal.y, l.goal.w, l.goal.h);
        ctx.fillStyle = '#fff'; // Portal swirl
        ctx.beginPath();
        ctx.arc(l.goal.x + l.goal.w/2, l.goal.y + l.goal.h/2, 10 + Math.sin(Date.now()/100)*2, 0, Math.PI*2);
        ctx.fill();

        // Player
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        // Eyes
        ctx.fillStyle = '#fff';
        ctx.fillRect(p.x + (p.facing === 1 ? 18 : 4), p.y + 6, 8, 8);

        // Particles
        for (let i = particles.current.length - 1; i >= 0; i--) {
            const part = particles.current[i];
            part.x += part.vx;
            part.y += part.vy;
            part.life -= 0.05;
            ctx.globalAlpha = Math.max(0, part.life);
            ctx.fillStyle = part.color;
            ctx.fillRect(part.x, part.y, 4, 4);
            ctx.globalAlpha = 1;
            if (part.life <= 0) particles.current.splice(i, 1);
        }

        reqRef.current = requestAnimationFrame(update);
    };

    // --- PHYSICS HELPERS ---
    const checkWallCollision = (p: any, platforms: Platform[]) => {
        for(const plat of platforms) {
            if (rectIntersect(p, plat)) {
                if (p.vx > 0) p.x = plat.x - p.w; // Hit Left side
                else if (p.vx < 0) p.x = plat.x + plat.w; // Hit Right side
                p.vx = 0;
            }
        }
    };

    const checkFloorCollision = (p: any, platforms: Platform[]) => {
        for(const plat of platforms) {
            if (rectIntersect(p, plat)) {
                if (p.vy > 0) { // Falling
                    p.y = plat.y - p.h;
                    p.grounded = true;
                    p.doubleJump = true;
                    p.vy = 0;
                } else if (p.vy < 0) { // Hitting head
                    p.y = plat.y + plat.h;
                    p.vy = 0;
                }
            }
        }
    };

    const rectIntersect = (r1: any, r2: any) => {
        return !(r2.x > r1.x + r1.w || 
                 r2.x + r2.w < r1.x || 
                 r2.y > r1.y + r1.h || 
                 r2.y + r2.h < r1.y);
    };

    const jump = () => {
        const p = player.current;
        if (p.grounded) {
            p.vy = JUMP_FORCE;
            p.grounded = false;
            spawnParticles(p.x + p.w/2, p.y + p.h, '#fff', 5);
        } else if (p.doubleJump) {
            p.vy = JUMP_FORCE * 0.8;
            p.doubleJump = false;
            spawnParticles(p.x + p.w/2, p.y + p.h, '#22d3ee', 5);
        }
    };

    useEffect(() => {
        const handleDown = (e: KeyboardEvent) => { 
            if (['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(e.key)) e.preventDefault();
            keys.current[e.key] = true; 
            if (e.key === 'ArrowUp' || e.key === ' ') jump();
        };
        const handleUp = (e: KeyboardEvent) => { keys.current[e.key] = false; };
        window.addEventListener('keydown', handleDown);
        window.addEventListener('keyup', handleUp);
        reqRef.current = requestAnimationFrame(update);
        return () => {
            window.removeEventListener('keydown', handleDown);
            window.removeEventListener('keyup', handleUp);
            cancelAnimationFrame(reqRef.current);
        };
    }, [gameState]);

    return (
        <div className="w-full h-full flex items-center justify-center bg-nexus-900">
            <div className="relative">
                <canvas ref={canvasRef} width={800} height={450} className="bg-black rounded-xl border-4 border-white/20 shadow-2xl" />
                
                <div className="absolute top-4 left-4 bg-black/50 px-4 py-2 rounded-full border border-white/10 flex gap-4">
                    <span className="text-yellow-400 font-bold">SCORE: {score}</span>
                    <span className="text-white font-bold">LEVEL: {level}</span>
                </div>

                {gameState === 'START' && (
                    <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center backdrop-blur-sm rounded-xl">
                        <h1 className="text-5xl font-black text-white mb-2 italic transform -skew-x-6">CRYSTAL JUMP</h1>
                        <h2 className="text-xl text-cyan-400 mb-8 tracking-widest">LEGEND OF THE VOYAGER</h2>
                        <button onClick={initGame} className="px-8 py-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-black rounded-xl text-xl hover:scale-105 transition-transform shadow-[0_0_30px_rgba(6,182,212,0.5)]">START ADVENTURE</button>
                    </div>
                )}

                {gameState === 'GAMEOVER' && (
                    <div className="absolute inset-0 bg-red-900/80 flex flex-col items-center justify-center backdrop-blur-sm rounded-xl">
                        <h2 className="text-6xl font-black text-white mb-4 drop-shadow-lg">YOU DIED</h2>
                        <button onClick={initGame} className="px-8 py-3 bg-white text-red-900 font-bold rounded hover:bg-gray-200">TRY AGAIN</button>
                    </div>
                )}

                {gameState === 'WIN' && (
                    <div className="absolute inset-0 bg-green-900/80 flex flex-col items-center justify-center backdrop-blur-sm rounded-xl">
                        <h2 className="text-6xl font-black text-white mb-4 drop-shadow-lg">LEVEL CLEARED!</h2>
                        <p className="text-xl text-green-200 mb-8">Score: {score}</p>
                        <button onClick={initGame} className="px-8 py-3 bg-white text-green-900 font-bold rounded hover:bg-gray-200">NEXT LEVEL</button>
                    </div>
                )}
            </div>
        </div>
    );
};
