
import React, { useRef, useEffect, useState } from 'react';

const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7'];
const RADIUS = 15;
const COLS = 15;
const ROWS = 12;

interface Bubble { 
    x: number; 
    y: number; 
    color: string; 
    active: boolean; 
    gridPos?: {r:number, c:number};
    vx: number;
    vy: number;
    radius: number;
}

export const BubbleShooter: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [score, setScore] = useState(0);
    const [gameState, setGameState] = useState<'PLAYING'|'GAMEOVER'>('PLAYING');
    
    const grid = useRef<(Bubble|null)[][]>([]);
    const bullet = useRef<Bubble>({ x: 400, y: 550, color: COLORS[0], active: true, vx: 0, vy: 0, radius: RADIUS });
    const nextColor = useRef(COLORS[1]);
    const angle = useRef(-Math.PI/2);
    const mouse = useRef({ x: 0, y: 0 });
    const reqRef = useRef(0);

    useEffect(() => {
        initGame();
    }, []);

    const initGame = () => {
        // Fill top rows
        const newGrid = [];
        for(let r=0; r<ROWS; r++) {
            const row = [];
            for(let c=0; c<COLS; c++) {
                if (r < 5) {
                    const offset = (r % 2) * RADIUS;
                    row.push({
                        x: c * RADIUS * 2 + RADIUS + offset,
                        y: r * RADIUS * 1.8 + RADIUS,
                        color: COLORS[Math.floor(Math.random() * COLORS.length)],
                        active: true,
                        gridPos: {r, c},
                        vx: 0, vy: 0, radius: RADIUS
                    });
                } else {
                    row.push(null);
                }
            }
            newGrid.push(row);
        }
        grid.current = newGrid;
        setScore(0);
        setGameState('PLAYING');
        spawnBullet();
        requestAnimationFrame(update);
    };

    const spawnBullet = () => {
        bullet.current = {
            x: 400, y: 550,
            color: nextColor.current,
            active: true,
            vx: 0, vy: 0,
            radius: RADIUS
        };
        nextColor.current = COLORS[Math.floor(Math.random() * COLORS.length)];
    };

    const update = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Logic
        const b = bullet.current;
        if (b.vx !== 0 || b.vy !== 0) {
            b.x += b.vx;
            b.y += b.vy;

            // Wall Bounce
            if (b.x < RADIUS || b.x > canvas.width - RADIUS) b.vx *= -1;
            if (b.y < RADIUS) {
                snapBubble(); // Ceiling
            }

            // Grid Collision
            for(let r=0; r<ROWS; r++) {
                for(let c=0; c<COLS; c++) {
                    const target = grid.current[r][c];
                    if (target && target.active) {
                        const dist = Math.hypot(b.x - target.x, b.y - target.y);
                        if (dist < RADIUS * 1.8) {
                            snapBubble();
                            break;
                        }
                    }
                }
            }
        }

        // Render
        ctx.fillStyle = '#111827';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Grid
        grid.current.forEach(row => row.forEach(bub => {
            if (bub && bub.active) {
                drawBubble(ctx, bub.x, bub.y, bub.color);
            }
        }));

        // Bullet
        drawBubble(ctx, b.x, b.y, b.color);

        // Cannon
        ctx.save();
        ctx.translate(400, 550);
        const aimAngle = Math.atan2(mouse.current.y - 550, mouse.current.x - 400);
        ctx.rotate(aimAngle);
        ctx.fillStyle = '#6b7280';
        ctx.fillRect(0, -10, 60, 20);
        ctx.restore();

        reqRef.current = requestAnimationFrame(update);
    };

    const drawBubble = (ctx: CanvasRenderingContext2D, x: number, y: number, color: string) => {
        ctx.beginPath();
        ctx.arc(x, y, RADIUS - 1, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.shadowBlur = 5; ctx.shadowColor = color; ctx.stroke(); ctx.shadowBlur = 0;
        // Shine
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath(); ctx.arc(x - 5, y - 5, 4, 0, Math.PI*2); ctx.fill();
    };

    const snapBubble = () => {
        const b = bullet.current;
        b.vx = 0; b.vy = 0;
        
        // Find closest grid slot
        let bestR = 0, bestC = 0, minD = Infinity;
        
        for(let r=0; r<ROWS; r++) {
            for(let c=0; c<COLS; c++) {
                if (!grid.current[r][c]) {
                    const offset = (r % 2) * RADIUS;
                    const gx = c * RADIUS * 2 + RADIUS + offset;
                    const gy = r * RADIUS * 1.8 + RADIUS;
                    const d = Math.hypot(b.x - gx, b.y - gy);
                    if (d < minD) {
                        minD = d;
                        bestR = r;
                        bestC = c;
                    }
                }
            }
        }

        if (grid.current[bestR]) {
            const offset = (bestR % 2) * RADIUS;
            grid.current[bestR][bestC] = {
                x: bestC * RADIUS * 2 + RADIUS + offset,
                y: bestR * RADIUS * 1.8 + RADIUS,
                color: b.color,
                active: true,
                gridPos: {r: bestR, c: bestC},
                vx: 0, vy: 0, radius: RADIUS
            };
            
            // Check Matches (BFS)
            const matches = findMatches(bestR, bestC, b.color);
            if (matches.length >= 3) {
                matches.forEach(m => {
                    if(grid.current[m.r]) grid.current[m.r][m.c] = null;
                });
                setScore(s => s + matches.length * 10);
            }

            spawnBullet();
        }
    };

    const findMatches = (startR: number, startC: number, color: string) => {
        const queue = [{r: startR, c: startC}];
        const visited = new Set<string>();
        const matches = [];
        visited.add(`${startR},${startC}`);

        while (queue.length > 0) {
            const curr = queue.shift()!;
            matches.push(curr);

            getNeighbors(curr.r, curr.c).forEach(n => {
                const key = `${n.r},${n.c}`;
                if (!visited.has(key)) {
                    const bub = grid.current[n.r]?.[n.c];
                    if (bub && bub.color === color) {
                        visited.add(key);
                        queue.push(n);
                    }
                }
            });
        }
        return matches;
    };

    const getNeighbors = (r: number, c: number) => {
        const even = r % 2 === 0;
        const offsets = even 
            ? [[-1,-1], [-1,0], [0,-1], [0,1], [1,-1], [1,0]]
            : [[-1,0], [-1,1], [0,-1], [0,1], [1,0], [1,1]];
        
        const neighbors: {r:number, c:number}[] = [];
        offsets.forEach(([dr, dc]) => {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) neighbors.push({r: nr, c: nc});
        });
        return neighbors;
    };

    const shoot = () => {
        if (bullet.current.vx !== 0 || bullet.current.vy !== 0) return;
        const dx = mouse.current.x - 400;
        const dy = mouse.current.y - 550;
        const ang = Math.atan2(dy, dx);
        bullet.current.vx = Math.cos(ang) * 15;
        bullet.current.vy = Math.sin(ang) * 15;
    };

    const handleMove = (e: React.MouseEvent) => {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
            mouse.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        }
    };

    return (
        <div className="w-full h-full bg-gray-900 flex items-center justify-center">
            <canvas 
                ref={canvasRef} 
                width={800} 
                height={600} 
                onClick={shoot}
                onMouseMove={handleMove}
                className="bg-black rounded-xl border-4 border-pink-500/30 shadow-2xl"
            />
            <div className="absolute top-4 left-4 text-white font-bold text-2xl">SCORE: {score}</div>
        </div>
    );
};
