
import React, { useRef, useEffect, useState } from 'react';

export const MotoXtreme: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<'START'|'PLAYING'|'CRASH'>('START');
    const [score, setScore] = useState(0);
    
    // Physics
    const bike = useRef({ x: 100, y: 100, vx: 0, vy: 0, angle: 0, va: 0, grounded: false });
    const keys = useRef<Record<string,boolean>>({});
    const terrain = useRef<{x:number, y:number}[]>([]);
    const camera = useRef(0);
    const reqRef = useRef(0);

    const initGame = () => {
        bike.current = { x: 100, y: 200, vx: 0, vy: 0, angle: 0, va: 0, grounded: false };
        generateTerrain();
        setScore(0);
        camera.current = 0;
        setGameState('PLAYING');
    };

    const generateTerrain = () => {
        const pts = [];
        let y = 400;
        for(let x=0; x<20000; x+=50) {
            y += (Math.random()-0.5) * 60;
            y = Math.max(200, Math.min(550, y)); // Clamp
            pts.push({x, y});
        }
        terrain.current = pts;
    };

    const update = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const b = bike.current;

        // Controls
        if (keys.current['ArrowUp'] || keys.current['w']) b.vx += 0.3; // Accel
        if (keys.current['ArrowDown'] || keys.current['s']) b.vx -= 0.2; // Brake
        if (keys.current['ArrowLeft'] || keys.current['a']) b.va -= 0.06; // Lean Back
        if (keys.current['ArrowRight'] || keys.current['d']) b.va += 0.06; // Lean Fwd

        // Physics
        b.vy += 0.3; // Gravity
        b.vx *= 0.98; // Friction
        b.va *= 0.90; // Ang Friction
        
        b.x += b.vx;
        b.y += b.vy;
        b.angle += b.va;

        // Terrain Collision (Simple Raycast downward)
        const groundY = getTerrainHeight(b.x);
        
        if (b.y + 20 > groundY) {
            // Hit Ground
            b.y = groundY - 20;
            b.vy = 0;
            b.grounded = true;
            
            // Terrain Slope influence
            const slope = getSlope(b.x);
            b.angle += (slope - b.angle) * 0.2; // Align to ground
            b.vx += slope * 0.5; // Slide down hill
            
            // Friction
            b.vx *= 0.95;

            // Crash check: if angle too steep (> 90 deg)
            if (Math.abs(b.angle) > Math.PI / 1.8) {
                setGameState('CRASH');
            }
        } else {
            b.grounded = false;
        }

        camera.current = b.x - 200;
        setScore(Math.floor(b.x / 10));

        draw(ctx, canvas);
        reqRef.current = requestAnimationFrame(update);
    };

    const getTerrainHeight = (x: number) => {
        const t = terrain.current;
        const idx = Math.floor(x / 50);
        if (idx < 0 || idx >= t.length - 1) return 600;
        const p1 = t[idx];
        const p2 = t[idx+1];
        const ratio = (x - p1.x) / 50;
        return p1.y + (p2.y - p1.y) * ratio;
    };

    const getSlope = (x: number) => {
        const h1 = getTerrainHeight(x - 10);
        const h2 = getTerrainHeight(x + 10);
        return Math.atan2(h2 - h1, 20);
    };

    const draw = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
        const b = bike.current;

        // Sky
        const grd = ctx.createLinearGradient(0,0,0,600);
        grd.addColorStop(0, '#450a0a');
        grd.addColorStop(1, '#1c1917');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.save();
        ctx.translate(-camera.current, 0);

        // Terrain
        ctx.beginPath();
        ctx.moveTo(terrain.current[0].x, 600);
        terrain.current.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.lineTo(terrain.current[terrain.current.length-1].x, 600);
        ctx.fillStyle = '#ea580c'; // Orange Neon
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Bike
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        
        // Body
        ctx.fillStyle = '#fff';
        ctx.fillRect(-15, -15, 30, 10);
        // Wheels
        ctx.fillStyle = '#000';
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(-20, 10, 10, 0, Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(20, 10, 10, 0, Math.PI*2); ctx.fill(); ctx.stroke();
        // Rider Head
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(0, -25, 8, 0, Math.PI*2); ctx.fill();

        ctx.restore();
        ctx.restore();

        // HUD
        ctx.fillStyle = '#fff';
        ctx.font = '30px font-black';
        ctx.fillText(`${score}m`, 20, 40);
        ctx.font = '12px monospace';
        ctx.fillText("UP: GAS | DOWN: BRAKE | LEFT/RIGHT: LEAN", 20, 60);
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
        <div className="relative w-full h-full bg-black flex items-center justify-center">
            <canvas ref={canvasRef} width={800} height={500} className="bg-gray-900 rounded-xl border-4 border-orange-900 shadow-2xl" />
            {gameState === 'START' && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center backdrop-blur-sm z-10">
                    <h1 className="text-6xl font-black text-orange-500 mb-4 italic transform -skew-x-12">MOTO XTREME</h1>
                    <button onClick={initGame} className="px-10 py-4 bg-white text-black font-bold text-xl rounded hover:scale-105">START ENGINE</button>
                </div>
            )}
            {gameState === 'CRASH' && (
                <div className="absolute inset-0 bg-red-900/90 flex flex-col items-center justify-center z-10">
                    <h1 className="text-6xl font-black text-white mb-4">WIPEOUT!</h1>
                    <button onClick={initGame} className="px-8 py-3 bg-white text-black font-bold rounded">RETRY</button>
                </div>
            )}
        </div>
    );
};
