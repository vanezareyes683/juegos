
import React, { useRef, useEffect, useState } from 'react';

const GRID_W = 60;
const GRID_H = 40;

export const NeonCutter: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [percent, setPercent] = useState(0);
    const [gameState, setGameState] = useState<'PLAYING' | 'WIN' | 'LOSE'>('PLAYING');
    
    const grid = useRef<number[][]>([]); // 0: empty, 1: border, 2: filled
    const player = useRef({ x: 0, y: 0, active: false, trail: [] as {x:number, y:number}[] });
    const enemies = useRef<{x:number, y:number, vx:number, vy:number}[]>([]);
    
    const reqRef = useRef(0);
    const keys = useRef<Record<string, boolean>>({});

    useEffect(() => {
        initGame();
        return () => cancelAnimationFrame(reqRef.current);
    }, []);

    const initGame = () => {
        const g = Array(GRID_H).fill(0).map(() => Array(GRID_W).fill(0));
        // Borders
        for(let x=0; x<GRID_W; x++) { g[0][x] = 1; g[GRID_H-1][x] = 1; }
        for(let y=0; y<GRID_H; y++) { g[y][0] = 1; g[y][GRID_W-1] = 1; }
        
        grid.current = g;
        player.current = { x: 0, y: 0, active: false, trail: [] };
        enemies.current = [
            {x: 30, y: 20, vx: 0.2, vy: 0.2},
            {x: 10, y: 10, vx: -0.3, vy: 0.2},
        ];
        setPercent(0);
        setGameState('PLAYING');
        reqRef.current = requestAnimationFrame(update);
    };

    const update = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const p = player.current;
        
        // Move
        let dx = 0, dy = 0;
        if (keys.current['ArrowUp']) dy = -0.3;
        else if (keys.current['ArrowDown']) dy = 0.3;
        else if (keys.current['ArrowLeft']) dx = -0.3;
        else if (keys.current['ArrowRight']) dx = 0.3;

        const nextX = p.x + dx;
        const nextY = p.y + dy;

        // Bounds Check & Movement
        if (nextX >= 0 && nextX < GRID_W && nextY >= 0 && nextY < GRID_H) {
            const gx = Math.max(0, Math.min(GRID_W - 1, Math.round(nextX)));
            const gy = Math.max(0, Math.min(GRID_H - 1, Math.round(nextY)));
            const tile = grid.current[gy]?.[gx];
            
            if (tile === 1 || tile === 2) {
                // On safe ground
                if (p.active) {
                    // Just finished a cut
                    fillArea();
                    p.active = false;
                    p.trail = [];
                }
                p.x = nextX; p.y = nextY;
            } else {
                // In void
                p.active = true;
                p.x = nextX; p.y = nextY;
                // Add to trail
                if (p.trail.length === 0 || Math.hypot(p.trail[p.trail.length-1].x - p.x, p.trail[p.trail.length-1].y - p.y) > 0.5) {
                    p.trail.push({x: p.x, y: p.y});
                }
            }
        }

        // Enemies
        enemies.current.forEach(e => {
            e.x += e.vx; e.y += e.vy;
            // Bounce off walls/filled
            const gx = Math.max(0, Math.min(GRID_W - 1, Math.round(e.x)));
            const gy = Math.max(0, Math.min(GRID_H - 1, Math.round(e.y)));
            
            if (grid.current[gy]?.[gx] !== 0) {
                e.vx *= -1; e.vy *= -1; // Simple bounce
                e.x += e.vx; e.y += e.vy;
            }
            
            // Hit trail?
            if (p.active) {
                p.trail.forEach(t => {
                    if (Math.hypot(e.x - t.x, e.y - t.y) < 1.5) setGameState('LOSE');
                });
            }
            
            // Hit Player?
            if (Math.hypot(e.x - p.x, e.y - p.y) < 1.5) setGameState('LOSE');
        });

        draw(ctx, canvas);
        reqRef.current = requestAnimationFrame(update);
    };

    const fillArea = () => {
        // Mark trail as border (1)
        player.current.trail.forEach(t => {
            const ry = Math.max(0, Math.min(GRID_H - 1, Math.round(t.y)));
            const rx = Math.max(0, Math.min(GRID_W - 1, Math.round(t.x)));
            if (grid.current[ry]) grid.current[ry][rx] = 1;
        });

        // Advanced Logic: Flood Fill from Enemies to find "Empty Space". 
        // Everything else is captured.
        const tempGrid = grid.current.map(row => [...row]);
        
        // Mark enemy territory as 3
        enemies.current.forEach(e => {
            floodFill(tempGrid, Math.round(e.x), Math.round(e.y), 3);
        });

        // Convert everything that is NOT 3 and NOT 1/2 to 2 (Captured)
        let filled = 0;
        for(let y=0; y<GRID_H; y++) {
            for(let x=0; x<GRID_W; x++) {
                if (tempGrid[y][x] === 0) {
                    grid.current[y][x] = 2; // Capture!
                }
                if (grid.current[y][x] !== 0) filled++;
            }
        }
        
        const perc = (filled / (GRID_W * GRID_H)) * 100;
        setPercent(perc);
        if (perc > 80) setGameState('WIN');
    };

    const floodFill = (g: number[][], x: number, y: number, val: number) => {
        const stack = [{x, y}];
        while(stack.length) {
            const p = stack.pop()!;
            if (p.x < 0 || p.x >= GRID_W || p.y < 0 || p.y >= GRID_H) continue;
            if (g[p.y][p.x] !== 0) continue; // Hit wall or already filled
            
            g[p.y][p.x] = val;
            stack.push({x: p.x+1, y: p.y});
            stack.push({x: p.x-1, y: p.y});
            stack.push({x: p.x, y: p.y+1});
            stack.push({x: p.x, y: p.y-1});
        }
    };
    
    const draw = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        const CW = canvas.width / GRID_W;
        const CH = canvas.height / GRID_H;

        // Grid
        for(let y=0; y<GRID_H; y++) {
            for(let x=0; x<GRID_W; x++) {
                const val = grid.current[y][x];
                if (val !== 0) {
                    ctx.fillStyle = val === 1 ? '#3b82f6' : '#06b6d4';
                    ctx.fillRect(x*CW, y*CH, CW + 0.5, CH + 0.5);
                }
            }
        }

        // Trail
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        player.current.trail.forEach((t, i) => {
            if (i===0) ctx.moveTo(t.x*CW, t.y*CH);
            else ctx.lineTo(t.x*CW, t.y*CH);
        });
        ctx.lineTo(player.current.x*CW, player.current.y*CH);
        ctx.stroke();

        // Player
        ctx.fillStyle = '#fff';
        ctx.fillRect(player.current.x*CW - 2, player.current.y*CH - 2, 4, 4);

        // Enemies
        ctx.fillStyle = '#ef4444';
        enemies.current.forEach(e => {
            ctx.beginPath(); ctx.arc(e.x*CW, e.y*CH, 5, 0, Math.PI*2); ctx.fill();
        });
    };

    useEffect(() => {
        const kd = (e: KeyboardEvent) => keys.current[e.key] = true;
        const ku = (e: KeyboardEvent) => keys.current[e.key] = false;
        window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
        return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); }
    }, []);

    return (
        <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center">
             <div className="mb-4 text-2xl text-cyan-400 font-bold">AREA CLAIMED: {percent.toFixed(1)}%</div>
             <canvas ref={canvasRef} width={800} height={600} className="border-4 border-blue-900 bg-black" />
             {gameState !== 'PLAYING' && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-10">
                     <div className="text-6xl font-black text-white mb-4">{gameState}</div>
                     <button onClick={initGame} className="px-8 py-3 bg-blue-600 text-white font-bold rounded">REPLAY</button>
                 </div>
             )}
        </div>
    );
};
