
import React, { useRef, useEffect, useState } from 'react';

// Data Structures
interface Entity { x: number; y: number; w: number; h: number; vx: number; vy: number; type: 'PLAYER' | 'BARREL' | 'PRINCESS' | 'KONG' }
interface Platform { x: number; y: number; w: number; h: number; ladder?: boolean }

const LEVEL_PLATFORMS: Platform[] = [
    { x: 0, y: 550, w: 800, h: 50 }, // Ground
    { x: 0, y: 450, w: 700, h: 20 }, // 1st Floor (Slope L)
    { x: 100, y: 350, w: 700, h: 20 }, // 2nd Floor (Slope R)
    { x: 0, y: 250, w: 700, h: 20 }, // 3rd Floor
    { x: 300, y: 150, w: 200, h: 20 }, // Top
];
const LADDERS = [
    { x: 600, y: 450, h: 100 },
    { x: 200, y: 350, h: 100 },
    { x: 600, y: 250, h: 100 },
    { x: 350, y: 150, h: 100 },
];

export const BarrelKong: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'WIN' | 'LOSE'>('START');
    
    const player = useRef({ x: 50, y: 500, w: 20, h: 30, vx: 0, vy: 0, grounded: false, climbing: false, animFrame: 0 });
    const barrels = useRef<Entity[]>([]);
    const keys = useRef<Record<string, boolean>>({});
    const frame = useRef(0);

    useEffect(() => {
        const kd = (e: KeyboardEvent) => keys.current[e.key] = true;
        const ku = (e: KeyboardEvent) => keys.current[e.key] = false;
        window.addEventListener('keydown', kd);
        window.addEventListener('keyup', ku);
        requestAnimationFrame(loop);
        return () => {
            window.removeEventListener('keydown', kd);
            window.removeEventListener('keyup', ku);
        }
    }, [gameState]);

    const spawnBarrel = () => {
        barrels.current.push({ x: 100, y: 180, w: 20, h: 20, vx: 3, vy: 0, type: 'BARREL' });
    };

    const loop = () => {
        if (gameState !== 'PLAYING') {
            if (gameState !== 'START') requestAnimationFrame(loop); // Keep rendering static
            return;
        }

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const p = player.current;
        frame.current++;

        // --- LOGIC ---
        // Movement
        if (keys.current['ArrowLeft']) p.vx = -3;
        else if (keys.current['ArrowRight']) p.vx = 3;
        else p.vx = 0;

        // Jump
        if (keys.current[' '] && p.grounded && !p.climbing) {
            p.vy = -8;
            p.grounded = false;
        }

        // Climbing
        let onLadder = false;
        for (const lad of LADDERS) {
            if (p.x > lad.x - 10 && p.x < lad.x + 10 && p.y > lad.y - lad.h && p.y < lad.y + lad.h) {
                onLadder = true;
                if (keys.current['ArrowUp']) { p.y -= 2; p.climbing = true; }
                if (keys.current['ArrowDown']) { p.y += 2; p.climbing = true; }
            }
        }
        if (!onLadder) p.climbing = false;

        // Gravity
        if (!p.climbing) {
            p.vy += 0.4;
            p.y += p.vy;
            p.x += p.vx;
        }

        // Platforms Collision
        p.grounded = false;
        for (const plat of LEVEL_PLATFORMS) {
            if (p.x > plat.x && p.x < plat.x + plat.w && p.y + p.h > plat.y && p.y + p.h < plat.y + 20 && p.vy >= 0) {
                p.y = plat.y - p.h;
                p.vy = 0;
                p.grounded = true;
            }
        }

        // Barrels
        if (frame.current % 150 === 0) spawnBarrel();
        
        for (let i = barrels.current.length - 1; i >= 0; i--) {
            const b = barrels.current[i];
            b.x += b.vx;
            b.vy += 0.4;
            b.y += b.vy;

            // Barrel Platform Collision
            for (const plat of LEVEL_PLATFORMS) {
                 if (b.x > plat.x && b.x < plat.x + plat.w && b.y + b.h > plat.y && b.y + b.h < plat.y + 20 && b.vy >= 0) {
                    b.y = plat.y - b.h;
                    b.vy = 0;
                    // Reverse at edges
                    // Simplified: reverse if hitting screen bounds
                }
            }
            if (b.x < 0 || b.x > canvas.width) b.vx *= -1;
            if (b.y > 600) barrels.current.splice(i, 1);

            // Player Hit
            const dx = p.x - b.x;
            const dy = p.y - b.y;
            if (Math.hypot(dx, dy) < 20) setGameState('LOSE');
        }

        // Win Condition
        if (p.y < 160 && p.x > 350) setGameState('WIN');

        // --- RENDER ---
        ctx.fillStyle = '#000';
        ctx.fillRect(0,0,canvas.width, canvas.height);

        // Platforms
        ctx.fillStyle = '#b91c1c';
        LEVEL_PLATFORMS.forEach(plat => ctx.fillRect(plat.x, plat.y, plat.w, plat.h));

        // Ladders
        ctx.fillStyle = '#0ea5e9';
        LADDERS.forEach(lad => {
            ctx.fillRect(lad.x, lad.y, 20, 10); // Base
            for(let y=lad.y; y>lad.y-lad.h; y-=20) ctx.fillRect(lad.x, y, 20, 4);
            ctx.fillRect(lad.x, lad.y - lad.h, 4, lad.h);
            ctx.fillRect(lad.x + 16, lad.y - lad.h, 4, lad.h);
        });

        // Kong
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(50, 120, 60, 60);
        
        // Princess
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(400, 120, 20, 30);

        // Barrels
        ctx.fillStyle = '#ca8a04';
        barrels.current.forEach(b => {
            ctx.beginPath(); ctx.arc(b.x + 10, b.y + 10, 10, 0, Math.PI*2); ctx.fill();
        });

        // Player
        ctx.fillStyle = '#fff';
        ctx.fillRect(p.x, p.y, p.w, p.h);

        requestAnimationFrame(loop);
    };

    return (
        <div className="relative w-full h-full flex items-center justify-center bg-black">
            <canvas ref={canvasRef} width={800} height={600} className="max-w-full max-h-full border-4 border-red-900 rounded-xl" />
            {gameState === 'START' && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center">
                    <h1 className="text-6xl font-black text-red-500 mb-4">BARREL KONG</h1>
                    <button onClick={() => { setGameState('PLAYING'); player.current.y = 500; barrels.current = []; }} className="px-8 py-3 bg-red-600 text-white font-bold rounded">INSERT COIN</button>
                </div>
            )}
             {gameState === 'WIN' && <div className="absolute inset-0 flex items-center justify-center bg-green-900/80 text-white text-4xl font-black">YOU SAVED HER!</div>}
             {gameState === 'LOSE' && <div className="absolute inset-0 flex items-center justify-center bg-red-900/80 text-white text-4xl font-black"><button onClick={() => setGameState('START')}>TRY AGAIN</button></div>}
        </div>
    );
};
