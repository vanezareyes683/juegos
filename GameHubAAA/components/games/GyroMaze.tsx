
import React, { useRef, useEffect, useState } from 'react';

interface Ball {
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
}

interface Hole {
    x: number;
    y: number;
    radius: number;
    type: 'GOAL' | 'TRAP';
}

interface Wall {
    x: number;
    y: number;
    w: number;
    h: number;
}

const LEVEL_1_WALLS = [
    { x: 0, y: 0, w: 800, h: 20 }, // Top
    { x: 0, y: 580, w: 800, h: 20 }, // Bottom
    { x: 0, y: 0, w: 20, h: 600 }, // Left
    { x: 780, y: 0, w: 20, h: 600 }, // Right
    // Inner Walls (Simple Maze)
    { x: 100, y: 100, w: 20, h: 300 },
    { x: 200, y: 200, w: 400, h: 20 },
    { x: 400, y: 400, w: 300, h: 20 },
    { x: 600, y: 100, w: 20, h: 200 },
    { x: 300, y: 400, w: 20, h: 100 },
];

const LEVEL_1_HOLES: Hole[] = [
    { x: 750, y: 550, radius: 15, type: 'GOAL' },
    { x: 250, y: 150, radius: 15, type: 'TRAP' },
    { x: 500, y: 300, radius: 15, type: 'TRAP' },
    { x: 650, y: 500, radius: 15, type: 'TRAP' },
];

export const GyroMaze: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'WIN' | 'LOSE'>('START');
    const [tilt, setTilt] = useState({ x: 0, y: 0 });
    
    const ball = useRef<Ball>({ x: 50, y: 50, vx: 0, vy: 0, radius: 12 });
    const keys = useRef<Record<string, boolean>>({});
    const reqRef = useRef(0);

    const initGame = () => {
        ball.current = { x: 60, y: 60, vx: 0, vy: 0, radius: 12 };
        setTilt({ x: 0, y: 0 });
        setGameState('PLAYING');
    };

    const update = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Physics
        const b = ball.current;
        
        // Tilt Control
        if (keys.current['ArrowUp']) b.vy -= 0.5;
        if (keys.current['ArrowDown']) b.vy += 0.5;
        if (keys.current['ArrowLeft']) b.vx -= 0.5;
        if (keys.current['ArrowRight']) b.vx += 0.5;
        
        // Friction
        b.vx *= 0.95;
        b.vy *= 0.95;

        // Clamp speed
        const maxSpeed = 8;
        b.vx = Math.max(-maxSpeed, Math.min(maxSpeed, b.vx));
        b.vy = Math.max(-maxSpeed, Math.min(maxSpeed, b.vy));

        // Apply velocity
        // Check Collisions carefully by steps
        const steps = 4;
        for(let i=0; i<steps; i++) {
            b.x += b.vx / steps;
            checkWallCollision(b, 'X');
            b.y += b.vy / steps;
            checkWallCollision(b, 'Y');
        }

        // Hole Detection
        for(const hole of LEVEL_1_HOLES) {
            const dist = Math.hypot(b.x - hole.x, b.y - hole.y);
            if (dist < hole.radius) {
                // Fall in
                if (dist < 5) { // Centered enough
                    if (hole.type === 'GOAL') setGameState('WIN');
                    else setGameState('LOSE');
                } else {
                    // Gravitate towards center of hole
                    b.vx += (hole.x - b.x) * 0.1;
                    b.vy += (hole.y - b.y) * 0.1;
                }
            }
        }

        // Set Tilt Visuals
        setTilt({ x: b.vx, y: b.vy });

        // Render
        draw(ctx, b);
        reqRef.current = requestAnimationFrame(update);
    };

    const checkWallCollision = (b: Ball, axis: 'X' | 'Y') => {
        for (const w of LEVEL_1_WALLS) {
            // Circle vs Rect
            const closestX = Math.max(w.x, Math.min(b.x, w.x + w.w));
            const closestY = Math.max(w.y, Math.min(b.y, w.y + w.h));
            
            const dx = b.x - closestX;
            const dy = b.y - closestY;
            const distSq = dx*dx + dy*dy;

            if (distSq < b.radius * b.radius) {
                // Collision
                // Simple resolution: revert position and bounce
                if (axis === 'X') {
                    b.x -= b.vx / 4; // Backtrack
                    b.vx *= -0.5; // Bounce
                } else {
                    b.y -= b.vy / 4;
                    b.vy *= -0.5;
                }
            }
        }
    };

    const draw = (ctx: CanvasRenderingContext2D, b: Ball) => {
        // Board
        ctx.fillStyle = '#d6d3d1'; // Wood/Stone color
        ctx.fillRect(0, 0, 800, 600);
        
        // Grid/Floor Texture
        ctx.strokeStyle = 'rgba(0,0,0,0.05)';
        ctx.lineWidth = 2;
        for(let i=0; i<800; i+=40) {
            ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,600); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(800,i); ctx.stroke();
        }

        // Walls
        ctx.fillStyle = '#57534e';
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 10;
        LEVEL_1_WALLS.forEach(w => {
            ctx.fillRect(w.x, w.y, w.w, w.h);
            // Top Highlight
            ctx.fillStyle = '#78716c';
            ctx.fillRect(w.x+2, w.y+2, w.w-4, w.h-4);
            ctx.fillStyle = '#57534e';
        });
        ctx.shadowBlur = 0;

        // Holes
        LEVEL_1_HOLES.forEach(h => {
            ctx.fillStyle = '#000';
            ctx.beginPath(); ctx.arc(h.x, h.y, h.radius + 2, 0, Math.PI*2); ctx.fill();
            // Rim
            ctx.strokeStyle = h.type === 'GOAL' ? '#22c55e' : '#ef4444';
            ctx.lineWidth = 3;
            ctx.stroke();
        });

        // Ball
        ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.shadowOffsetX = 5; ctx.shadowOffsetY = 5; ctx.shadowBlur = 5;
        
        const grad = ctx.createRadialGradient(b.x - 3, b.y - 3, 2, b.x, b.y, b.radius);
        grad.addColorStop(0, '#fff');
        grad.addColorStop(1, '#1e40af'); // Metallic Blue
        
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI*2); ctx.fill();
        
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
    };

    useEffect(() => {
        const kd = (e: KeyboardEvent) => keys.current[e.key] = true;
        const ku = (e: KeyboardEvent) => keys.current[e.key] = false;
        window.addEventListener('keydown', kd);
        window.addEventListener('keyup', ku);
        if (gameState === 'PLAYING') reqRef.current = requestAnimationFrame(update);
        return () => {
            window.removeEventListener('keydown', kd);
            window.removeEventListener('keyup', ku);
            cancelAnimationFrame(reqRef.current);
        }
    }, [gameState]);

    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-stone-900 relative">
            <canvas ref={canvasRef} width={800} height={600} className="rounded-xl shadow-2xl border-8 border-stone-700 max-w-full max-h-full" />
            
            {gameState === 'START' && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-10 backdrop-blur-sm">
                    <h1 className="text-6xl font-black text-stone-300 mb-4">GYRO MAZE</h1>
                    <p className="text-gray-400 mb-8">USE ARROW KEYS TO TILT THE BOARD</p>
                    <button onClick={initGame} className="px-10 py-4 bg-stone-200 text-stone-900 font-black text-xl rounded shadow-lg hover:scale-105 transition-transform">START</button>
                </div>
            )}

            {gameState === 'WIN' && (
                <div className="absolute inset-0 bg-green-900/90 flex flex-col items-center justify-center z-10">
                    <h1 className="text-6xl font-black text-white mb-4">ESCAPED!</h1>
                    <button onClick={initGame} className="px-8 py-3 bg-white text-green-900 font-bold rounded">PLAY AGAIN</button>
                </div>
            )}

            {gameState === 'LOSE' && (
                <div className="absolute inset-0 bg-red-900/90 flex flex-col items-center justify-center z-10">
                    <h1 className="text-6xl font-black text-white mb-4">FELL IN A HOLE</h1>
                    <button onClick={initGame} className="px-8 py-3 bg-white text-red-900 font-bold rounded">RETRY</button>
                </div>
            )}

            {/* Tilt Indicator */}
            <div className="absolute bottom-4 right-4 w-20 h-20 rounded-full border-2 border-white/20 bg-black/50 flex items-center justify-center">
                <div 
                    className="w-4 h-4 bg-blue-500 rounded-full transition-transform duration-75"
                    style={{ transform: `translate(${tilt.x * 3}px, ${tilt.y * 3}px)` }}
                ></div>
            </div>
        </div>
    );
};