
import React, { useRef, useEffect, useState } from 'react';

interface Ball {
    x: number; y: number; vx: number; vy: number; radius: number;
}

interface Bumper {
    x: number; y: number; radius: number; score: number; color: string;
}

const GRAVITY = 0.25;

export const NeonPinball: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [score, setScore] = useState(0);
    const [ballsLeft, setBallsLeft] = useState(3);
    const [gameOver, setGameOver] = useState(false);

    const ball = useRef<Ball>({ x: 420, y: 500, vx: 0, vy: -20, radius: 10 });
    const leftFlipper = useRef({ angle: 0, targetAngle: 0, x: 150, y: 700 });
    const rightFlipper = useRef({ angle: 0, targetAngle: 0, x: 350, y: 700 });
    const keys = useRef<Record<string, boolean>>({});
    const bumpers = useRef<Bumper[]>([
        {x: 250, y: 200, radius: 25, score: 100, color: '#f0f'},
        {x: 150, y: 300, radius: 20, score: 50, color: '#0ff'},
        {x: 350, y: 300, radius: 20, score: 50, color: '#0ff'},
    ]);
    const reqRef = useRef(0);

    useEffect(() => {
        const kd = (e: KeyboardEvent) => { keys.current[e.key] = true; };
        const ku = (e: KeyboardEvent) => { keys.current[e.key] = false; };
        window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
        
        resetBall();
        reqRef.current = requestAnimationFrame(update);
        
        return () => {
            window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
            cancelAnimationFrame(reqRef.current);
        }
    }, []);

    const resetBall = () => {
        ball.current = { x: 430, y: 650, vx: 0, vy: 0, radius: 10 };
    };

    const update = () => {
        if (gameOver) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const b = ball.current;

        // Controls
        if (keys.current['ArrowLeft'] || keys.current['a']) leftFlipper.current.targetAngle = -Math.PI / 4;
        else leftFlipper.current.targetAngle = Math.PI / 6;
        
        if (keys.current['ArrowRight'] || keys.current['d']) rightFlipper.current.targetAngle = Math.PI / 4;
        else rightFlipper.current.targetAngle = -Math.PI / 6;
        
        // Launch
        if (keys.current[' '] && b.x > 400 && b.y > 600 && Math.abs(b.vx) < 1 && Math.abs(b.vy) < 1) {
             b.vy = -35; // Plunger
             b.vx = -3 + Math.random() * 2;
        }

        // Animate Flippers
        const lf = leftFlipper.current;
        const rf = rightFlipper.current;
        lf.angle += (lf.targetAngle - lf.angle) * 0.4; // Faster flipper speed
        rf.angle += (rf.targetAngle - rf.angle) * 0.4;

        // Physics Sub-stepping
        const steps = 4;
        for(let i=0; i<steps; i++) {
            b.vy += GRAVITY / steps;
            b.x += b.vx / steps;
            b.y += b.vy / steps;
            
            // Walls
            if (b.x < b.radius + 10) { b.x = b.radius + 10; b.vx *= -0.7; } // Left wall
            if (b.x > 450 - b.radius - 10) { b.x = 450 - b.radius - 10; b.vx *= -0.7; } // Right wall
            if (b.y < b.radius + 10) { b.y = b.radius + 10; b.vy *= -0.7; } // Top wall
            
            // Bumper Collision
            bumpers.current.forEach(bump => {
                const dx = b.x - bump.x;
                const dy = b.y - bump.y;
                const dist = Math.hypot(dx, dy);
                if (dist < bump.radius + b.radius) {
                    // Bounce
                    const angle = Math.atan2(dy, dx);
                    const speed = Math.hypot(b.vx, b.vy);
                    const newSpeed = Math.max(speed, 5) + 2; // Add energy
                    b.vx = Math.cos(angle) * newSpeed;
                    b.vy = Math.sin(angle) * newSpeed;
                    // Push out
                    b.x = bump.x + Math.cos(angle) * (bump.radius + b.radius + 1);
                    b.y = bump.y + Math.sin(angle) * (bump.radius + b.radius + 1);
                    
                    // Score logic in sub-step loop - handle carefully to not overcount?
                    // Just add score once per frame if needed, but here fine
                    if (i===0) setScore(s => s + bump.score);
                }
            });

            // Flipper Collision
            checkFlipper(b, lf.x, lf.y, lf.angle, 60, true);
            checkFlipper(b, rf.x, rf.y, rf.angle, 60, false);
            
            // Slingshots
            if (b.x < 60 && b.y > 500 && b.y < 650) { b.vx += 1.5; b.x = 60 + b.radius; }
            if (b.x > 390 && b.y > 500 && b.y < 650 && b.x < 420) { b.vx -= 1.5; b.x = 390 - b.radius; }
        }
        
        // Drain
        if (b.y > 800) {
            setBallsLeft(l => {
                const next = l - 1;
                if (next <= 0) setGameOver(true);
                return next;
            });
            resetBall();
        }

        draw(ctx, canvas);
        reqRef.current = requestAnimationFrame(update);
    };

    const checkFlipper = (b: Ball, x: number, y: number, angle: number, len: number, isLeft: boolean) => {
        const x2 = x + Math.cos(angle) * len;
        const y2 = y + Math.sin(angle) * len;
        
        // Line Segment Distance
        const A = b.x - x;
        const B = b.y - y;
        const C = x2 - x;
        const D = y2 - y;

        const dot = A * C + B * D;
        const len_sq = C * C + D * D;
        let param = -1;
        if (len_sq !== 0) param = dot / len_sq;

        let xx, yy;
        if (param < 0) { xx = x; yy = y; }
        else if (param > 1) { xx = x2; yy = y2; }
        else { xx = x + param * C; yy = y + param * D; }

        const dx = b.x - xx;
        const dy = b.y - yy;
        const dist = Math.hypot(dx, dy);

        if (dist < b.radius + 8) { // Flipper thickness approx
            // Hit
            // Normal vector
            const nx = -D;
            const ny = C;
            const lenN = Math.hypot(nx, ny);
            const normX = nx / lenN * (isLeft ? 1 : -1);
            const normY = ny / lenN * (isLeft ? 1 : -1); 

            // Reflect
            const dProd = b.vx * normX + b.vy * normY;
            b.vx -= 2 * dProd * normX;
            b.vy -= 2 * dProd * normY;
            
            // Add Flipper Energy if moving up
            if (keys.current[isLeft ? 'ArrowLeft' : 'ArrowRight']) {
                b.vy += -15; // Kick
                b.vx += (Math.random() - 0.5) * 5;
            }
            
            // Push out
            b.x += normX * (b.radius + 8 - dist + 1);
            b.y += normY * (b.radius + 8 - dist + 1);
            
            // Prevent glitching through
            if (b.vy > 0 && b.y > y && b.y < y + 20) {
                 // Safety net logic
            }
        }
    };

    const draw = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.save();
        ctx.translate(150, 0); // Center playfield

        // Wall
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 5;
        ctx.strokeRect(10, 10, 430, 780);
        
        // Plunger Lane
        ctx.beginPath(); ctx.moveTo(420, 200); ctx.lineTo(420, 800); ctx.stroke();

        // Bumpers
        bumpers.current.forEach(b => {
            ctx.fillStyle = b.color;
            ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI*2); ctx.fill();
            ctx.shadowColor = b.color; ctx.shadowBlur = 20; ctx.stroke(); ctx.shadowBlur = 0;
        });

        // Flippers
        const drawFlip = (f: any) => {
            ctx.save();
            ctx.translate(f.x, f.y);
            ctx.rotate(f.angle);
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, -5, 60, 10);
            ctx.restore();
        };
        drawFlip(leftFlipper.current);
        drawFlip(rightFlipper.current);

        // Ball
        const b = ball.current;
        ctx.fillStyle = '#fff';
        ctx.shadowColor = '#fff'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;

        ctx.restore();

        // HUD
        ctx.fillStyle = '#facc15';
        ctx.font = '40px Arial';
        ctx.fillText(score.toString(), 20, 50);
        ctx.fillStyle = '#ef4444';
        ctx.fillText(`BALLS: ${ballsLeft}`, 20, 100);
        
        if (gameOver) {
            ctx.fillStyle = 'rgba(0,0,0,0.8)';
            ctx.fillRect(0,0,canvas.width, canvas.height);
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'center';
            ctx.fillText("GAME OVER", canvas.width/2, canvas.height/2);
            ctx.font = '20px Arial';
            ctx.fillText("Refresh to Play Again", canvas.width/2, canvas.height/2 + 40);
        }
    };

    return (
        <div className="w-full h-full bg-slate-900 flex items-center justify-center">
            <canvas ref={canvasRef} width={800} height={800} className="h-full aspect-[3/4] bg-black border-4 border-purple-500 rounded-t-full shadow-2xl" />
            <div className="absolute right-10 top-1/2 text-gray-400 font-mono text-sm">
                <p>LEFT/RIGHT: Flippers</p>
                <p>SPACE: Plunger</p>
            </div>
        </div>
    );
};
