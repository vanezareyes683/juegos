
import React, { useRef, useEffect, useState } from 'react';

interface Entity { 
    id: number, x: number, y: number, w: number, h: number, 
    type: 'BLOCK' | 'GOOMBA' | 'COIN' | 'FLAG' | 'MUSHROOM' | 'FLOWER' | 'FIREBALL', 
    dead?: boolean,
    vx?: number, vy?: number 
}

const LEVEL_MAP = [
    "                                                                                                   ",
    "                                                                                                   ",
    "       3 3 3                                     3                        3 3                      ",
    "      1111111                                  111                       11111                     ",
    "                  2            4              2         5                                          ",
    "               11111         11111         111111     111       111               9                ",
    "                          1111  1111                              1               11               ",
    "                     2                                                      2    111               ",
    "111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111",
];

export const SuperPlumber: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<'PLAYING' | 'WIN' | 'LOSE'>('PLAYING');
    const [score, setScore] = useState(0);
    const [powerup, setPowerup] = useState<'SMALL' | 'BIG' | 'FIRE'>('SMALL');
    
    const player = useRef({ x: 50, y: 100, w: 30, h: 30, vx: 0, vy: 0, grounded: false, facing: 1 });
    const entities = useRef<Entity[]>([]);
    const camera = useRef(0);
    const keys = useRef<Record<string, boolean>>({});
    const reqRef = useRef(0);

    useEffect(() => {
        // Parse Level
        const ents: Entity[] = [];
        LEVEL_MAP.forEach((row, r) => {
            for(let c=0; c<row.length; c++) {
                const char = row[c];
                const x = c * 40;
                const y = r * 40;
                if (char === '1') ents.push({ id: Math.random(), x, y, w: 40, h: 40, type: 'BLOCK' });
                if (char === '2') ents.push({ id: Math.random(), x, y, w: 30, h: 30, type: 'GOOMBA', vx: -1 });
                if (char === '3') ents.push({ id: Math.random(), x, y, w: 20, h: 20, type: 'COIN' });
                if (char === '4') ents.push({ id: Math.random(), x, y, w: 30, h: 30, type: 'MUSHROOM', vx: 1, vy: 0 });
                if (char === '5') ents.push({ id: Math.random(), x, y, w: 30, h: 30, type: 'FLOWER' });
                if (char === '9') ents.push({ id: Math.random(), x, y, w: 10, h: 120, type: 'FLAG' });
            }
        });
        entities.current = ents;
        
        const kd = (e: KeyboardEvent) => {
            keys.current[e.key] = true;
            if (e.key === 'Shift' || e.key === 'b') shootFireball();
        };
        const ku = (e: KeyboardEvent) => keys.current[e.key] = false;
        
        window.addEventListener('keydown', kd);
        window.addEventListener('keyup', ku);
        reqRef.current = requestAnimationFrame(update);
        
        return () => { 
            window.removeEventListener('keydown', kd); 
            window.removeEventListener('keyup', ku);
            cancelAnimationFrame(reqRef.current);
        }
    }, [powerup]); // Re-bind if powerup changes to allow shooting?

    const shootFireball = () => {
        if (powerup === 'FIRE') {
            const p = player.current;
            entities.current.push({
                id: Date.now(),
                x: p.x + (p.facing * 20),
                y: p.y,
                w: 15, h: 15,
                type: 'FIREBALL',
                vx: p.facing * 8,
                vy: 3
            });
        }
    };

    const update = () => {
        if (gameState !== 'PLAYING') return;
        const p = player.current;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // 1. Player Physics
        if (keys.current['ArrowRight']) { p.vx = 5; p.facing = 1; }
        else if (keys.current['ArrowLeft']) { p.vx = -5; p.facing = -1; }
        else p.vx = 0;

        if (keys.current[' '] && p.grounded) { p.vy = -14; p.grounded = false; }

        p.vy += 0.7; // Gravity
        p.x += p.vx;
        
        // Collisions X
        entities.current.filter(e => e.type === 'BLOCK').forEach(b => {
             if (rectIntersect(p, b)) {
                 if (p.vx > 0) p.x = b.x - p.w;
                 else if (p.vx < 0) p.x = b.x + b.w;
             }
        });

        p.y += p.vy;
        p.grounded = false;
        
        // Collisions Y
        entities.current.filter(e => e.type === 'BLOCK').forEach(b => {
             if (rectIntersect(p, b)) {
                 if (p.vy > 0) { p.y = b.y - p.h; p.grounded = true; p.vy = 0; }
                 else if (p.vy < 0) { p.y = b.y + b.h; p.vy = 0; }
             }
        });

        if (p.y > 600) setGameState('LOSE');

        // 2. Entity Logic
        entities.current.forEach(e => {
            if (e.dead) return;
            
            // Goomba AI
            if (e.type === 'GOOMBA') {
                e.x += (e.vx || -1);
                // Simple Turn on Block logic not implemented for perf, just pass thru
                
                if (rectIntersect(p, e)) {
                    // Stomp
                    if (p.vy > 0 && p.y + p.h < e.y + e.h/2) { 
                        e.dead = true; 
                        p.vy = -6; 
                        setScore(s => s+100); 
                    } else {
                        // Hurt Player
                        if (powerup === 'FIRE') setPowerup('BIG');
                        else if (powerup === 'BIG') setPowerup('SMALL');
                        else setGameState('LOSE');
                        
                        // Knockback to prevent instant multi-hit
                        p.vy = -5;
                        p.x -= p.facing * 50;
                    }
                }
            }

            // Items
            if (e.type === 'COIN' && rectIntersect(p, e)) { e.dead = true; setScore(s => s+50); }
            if (e.type === 'MUSHROOM' && rectIntersect(p, e)) { 
                e.dead = true; 
                setPowerup('BIG'); 
                player.current.h = 50; // Grow
                player.current.y -= 20; 
            }
            if (e.type === 'FLOWER' && rectIntersect(p, e)) { 
                e.dead = true; 
                setPowerup('FIRE'); 
                player.current.h = 50;
            }
            if (e.type === 'FLAG' && rectIntersect(p, e)) setGameState('WIN');

            // Fireball Physics
            if (e.type === 'FIREBALL') {
                e.x += (e.vx || 0);
                e.y += (e.vy || 0);
                
                // Bounce
                let touchedGround = false;
                entities.current.filter(b => b.type === 'BLOCK').forEach(b => {
                    if (rectIntersect(e, b)) {
                        if ((e.vy || 0) > 0) { e.y = b.y - e.h; e.vy = -8; touchedGround = true; } // Bounce
                        else e.dead = true; // Wall hit
                    }
                });
                if (!touchedGround) e.vy = (e.vy || 0) + 0.5; // Gravity

                // Kill Goombas
                entities.current.filter(g => g.type === 'GOOMBA' && !g.dead).forEach(g => {
                    if (rectIntersect(e, g)) {
                        g.dead = true;
                        e.dead = true;
                        setScore(s => s+100);
                    }
                });

                if (e.y > 600) e.dead = true;
            }
        });

        // Camera
        if (p.x > 400) camera.current = p.x - 400;

        // Draw
        ctx.fillStyle = '#60a5fa'; // Sky
        ctx.fillRect(0,0,canvas.width, canvas.height);
        
        ctx.save();
        ctx.translate(-camera.current, 0);

        // Draw Entities
        entities.current.forEach(e => {
            if (e.dead) return;
            if (e.type === 'BLOCK') { ctx.fillStyle = '#b45309'; ctx.fillRect(e.x, e.y, e.w, e.h); ctx.strokeStyle='#78350f'; ctx.strokeRect(e.x,e.y,e.w,e.h); }
            if (e.type === 'GOOMBA') { ctx.fillStyle = '#7f1d1d'; ctx.fillRect(e.x, e.y, e.w, e.h); }
            if (e.type === 'COIN') { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(e.x+10, e.y+10, 8, 0, Math.PI*2); ctx.fill(); }
            if (e.type === 'FLAG') { ctx.fillStyle = '#fff'; ctx.fillRect(e.x, e.y, e.w, e.h); ctx.fillStyle='green'; ctx.fillRect(e.x, e.y, 40, 30); }
            if (e.type === 'MUSHROOM') { ctx.fillStyle = 'red'; ctx.beginPath(); ctx.arc(e.x+15, e.y+15, 15, 0, Math.PI*2); ctx.fill(); }
            if (e.type === 'FLOWER') { ctx.fillStyle = 'orange'; ctx.fillRect(e.x, e.y, e.w, e.h); }
            if (e.type === 'FIREBALL') { ctx.fillStyle = 'orange'; ctx.beginPath(); ctx.arc(e.x+7, e.y+7, 7, 0, Math.PI*2); ctx.fill(); }
        });

        // Draw Player
        ctx.fillStyle = powerup === 'FIRE' ? '#fff' : '#dc2626';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        // Overalls
        ctx.fillStyle = 'blue';
        ctx.fillRect(p.x, p.y + p.h - 10, p.w, 10);
        // Eyes
        ctx.fillStyle = 'black';
        ctx.fillRect(p.x + (p.facing === 1 ? 20 : 5), p.y + 5, 4, 4);

        ctx.restore();
        
        // UI
        ctx.fillStyle = 'white';
        ctx.font = '20px Arial';
        ctx.fillText(`SCORE: ${score}`, 20, 30);
        
        reqRef.current = requestAnimationFrame(update);
    };

    const rectIntersect = (r1: any, r2: any) => !(r2.x > r1.x + r1.w || r2.x + r2.w < r1.x || r2.y > r1.y + r1.h || r2.y + r2.h < r1.y);

    return (
        <div className="relative w-full h-full bg-black flex items-center justify-center">
            <canvas ref={canvasRef} width={800} height={400} className="border-4 border-blue-400 rounded-xl" />
            {gameState !== 'PLAYING' && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white">
                     <h1 className="text-4xl font-black mb-4">{gameState === 'WIN' ? 'COURSE CLEAR!' : 'GAME OVER'}</h1>
                     <button onClick={() => window.location.reload()} className="px-6 py-2 bg-red-500 rounded">RESTART</button>
                 </div>
            )}
        </div>
    );
};
