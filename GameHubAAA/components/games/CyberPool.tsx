
import React, { useRef, useEffect, useState } from 'react';

interface Ball {
    id: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    color: string;
    isStriped: boolean;
    isBlack: boolean;
    isCue: boolean;
    active: boolean;
}

const TABLE_WIDTH = 800;
const TABLE_HEIGHT = 400;
const POCKET_RADIUS = 20;

export const CyberPool: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<'AIM' | 'MOVING' | 'OVER'>('AIM');
    const [power, setPower] = useState(0);
    const [score, setScore] = useState(0);
    
    const balls = useRef<Ball[]>([]);
    const cueBall = useRef<Ball | null>(null);
    const mouse = useRef({ x: 0, y: 0, down: false });
    
    useEffect(() => {
        initGame();
    }, []);

    const initGame = () => {
        const b: Ball[] = [];
        const startX = TABLE_WIDTH * 0.75;
        const startY = TABLE_HEIGHT / 2;
        const radius = 10;

        // Cue Ball
        const cue: Ball = { id: 0, x: TABLE_WIDTH * 0.25, y: TABLE_HEIGHT / 2, vx: 0, vy: 0, radius, color: '#fff', isStriped: false, isBlack: false, isCue: true, active: true };
        b.push(cue);
        cueBall.current = cue;

        // Rack (Triangle)
        let count = 1;
        for (let row = 0; row < 5; row++) {
            for (let col = 0; col <= row; col++) {
                const x = startX + (row * radius * 1.8);
                const y = startY - (row * radius) + (col * radius * 2);
                
                // 8 Ball in center of 3rd row (row index 2, col 1)
                let isBlack = false;
                let color = '#f00';
                let isStriped = count > 7;
                
                if (row === 2 && col === 1) {
                    isBlack = true;
                    color = '#000';
                    isStriped = false;
                } else {
                    color = `hsl(${count * 40}, 70%, 50%)`;
                }

                b.push({
                    id: count,
                    x, y, vx: 0, vy: 0, radius,
                    color,
                    isStriped,
                    isBlack,
                    isCue: false,
                    active: true
                });
                count++;
            }
        }
        balls.current = b;
        setGameState('AIM');
        
        requestAnimationFrame(update);
    };

    const update = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = '#111'; // Felt
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Draw Table Border
        ctx.strokeStyle = '#0ff';
        ctx.lineWidth = 10;
        ctx.strokeRect(50, 50, TABLE_WIDTH, TABLE_HEIGHT);

        // Pockets
        const pockets = [
            {x: 50, y: 50}, {x: 450, y: 50}, {x: 850, y: 50},
            {x: 50, y: 450}, {x: 450, y: 450}, {x: 850, y: 450}
        ];
        
        ctx.fillStyle = '#000';
        pockets.forEach(p => {
            ctx.beginPath(); ctx.arc(p.x, p.y, POCKET_RADIUS, 0, Math.PI*2); ctx.fill();
        });

        // Physics
        let moving = false;
        balls.current.forEach(b => {
            if (!b.active) return;
            
            // Movement
            b.x += b.vx;
            b.y += b.vy;
            
            // Friction
            b.vx *= 0.985;
            b.vy *= 0.985;

            if (Math.abs(b.vx) < 0.05 && Math.abs(b.vy) < 0.05) {
                b.vx = 0; b.vy = 0;
            } else {
                moving = true;
            }

            // Wall Collision
            if (b.x < 50 + b.radius || b.x > 50 + TABLE_WIDTH - b.radius) {
                b.vx *= -0.8; // Bounce loss
                b.x = Math.max(50+b.radius, Math.min(50+TABLE_WIDTH-b.radius, b.x));
            }
            if (b.y < 50 + b.radius || b.y > 50 + TABLE_HEIGHT - b.radius) {
                b.vy *= -0.8;
                b.y = Math.max(50+b.radius, Math.min(50+TABLE_HEIGHT-b.radius, b.y));
            }

            // Pocket Collision
            pockets.forEach(p => {
                if (Math.hypot(b.x - p.x, b.y - p.y) < POCKET_RADIUS) {
                    b.active = false;
                    b.vx = 0; b.vy = 0;
                    if (b.isCue) {
                        // Scratch!
                        setTimeout(() => {
                            b.x = 250; b.y = 250; b.active = true; // Reset
                        }, 1000);
                    }
                }
            });
        });

        // Ball Collisions
        for (let i = 0; i < balls.current.length; i++) {
            for (let j = i + 1; j < balls.current.length; j++) {
                const b1 = balls.current[i];
                const b2 = balls.current[j];
                if (!b1.active || !b2.active) continue;

                const dx = b2.x - b1.x;
                const dy = b2.y - b1.y;
                const dist = Math.hypot(dx, dy);

                if (dist < b1.radius + b2.radius) {
                    // Elastic Collision
                    const angle = Math.atan2(dy, dx);
                    const sin = Math.sin(angle);
                    const cos = Math.cos(angle);

                    // Rotate velocity
                    const vx1 = b1.vx * cos + b1.vy * sin;
                    const vy1 = b1.vy * cos - b1.vx * sin;
                    const vx2 = b2.vx * cos + b2.vy * sin;
                    const vy2 = b2.vy * cos - b2.vx * sin;

                    // Swap
                    const vx1Final = vx2;
                    const vx2Final = vx1;

                    // Rotate back
                    b1.vx = vx1Final * cos - vy1 * sin;
                    b1.vy = vy1 * cos + vx1Final * sin;
                    b2.vx = vx2Final * cos - vy2 * sin;
                    b2.vy = vy2 * cos + vx2Final * sin;

                    // Push apart to prevent sticking
                    const overlap = (b1.radius + b2.radius - dist) / 2;
                    b1.x -= overlap * Math.cos(angle);
                    b1.y -= overlap * Math.sin(angle);
                    b2.x += overlap * Math.cos(angle);
                    b2.y += overlap * Math.sin(angle);
                }
            }
        }

        // Render Balls
        balls.current.forEach(b => {
            if (!b.active) return;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
            ctx.fillStyle = b.color;
            ctx.fill();
            
            if (b.isStriped) {
                ctx.fillStyle = '#fff';
                ctx.beginPath(); ctx.arc(b.x, b.y, b.radius * 0.6, 0, Math.PI*2); ctx.fill();
            }
            if (b.isBlack) {
                ctx.fillStyle = '#fff';
                ctx.font = '10px Arial';
                ctx.fillText('8', b.x - 3, b.y + 3);
            }
        });

        // Cue Stick
        if (gameState === 'AIM' && cueBall.current && cueBall.current.active) {
            const cb = cueBall.current;
            const dx = mouse.current.x - cb.x;
            const dy = mouse.current.y - cb.y;
            const angle = Math.atan2(dy, dx);
            
            ctx.save();
            ctx.translate(cb.x, cb.y);
            ctx.rotate(angle);
            
            // Power Guide
            const dist = Math.min(200, Math.hypot(dx, dy));
            setPower(dist / 200);
            
            ctx.strokeStyle = `rgba(255, 255, 255, 0.5)`;
            ctx.setLineDash([5, 5]);
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-300, 0); ctx.stroke();
            ctx.setLineDash([]);

            // Stick
            ctx.fillStyle = '#a05a2c';
            ctx.fillRect(20 + dist, -2, 200, 4);
            
            ctx.restore();
        } else if (moving) {
            setGameState('MOVING');
        } else if (gameState === 'MOVING') {
            setGameState('AIM');
        }

        requestAnimationFrame(update);
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        if (gameState !== 'AIM') return;
        mouse.current.down = true;
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        mouse.current.x = e.clientX - rect.left;
        mouse.current.y = e.clientY - rect.top;
    };

    const handleMouseUp = (e: React.MouseEvent) => {
        if (gameState !== 'AIM' || !mouse.current.down || !cueBall.current) return;
        mouse.current.down = false;
        
        const dx = cueBall.current.x - mouse.current.x;
        const dy = cueBall.current.y - mouse.current.y;
        const angle = Math.atan2(dy, dx);
        const strength = Math.min(30, Math.hypot(dx, dy) * 0.15);
        
        cueBall.current.vx = Math.cos(angle) * strength;
        cueBall.current.vy = Math.sin(angle) * strength;
        
        setGameState('MOVING');
    };

    return (
        <div className="w-full h-full bg-slate-900 flex items-center justify-center relative">
            <canvas 
                ref={canvasRef} 
                width={900} 
                height={500}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                className="border-4 border-slate-700 rounded-xl shadow-2xl cursor-crosshair"
            />
            <div className="absolute bottom-4 text-white font-mono">
                DRAG MOUSE TO AIM & SHOOT
            </div>
        </div>
    );
};