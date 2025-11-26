
import React, { useRef, useEffect, useState } from 'react';

interface Car {
    x: number;
    y: number;
    w: number;
    h: number;
    angle: number; // Radians
    speed: number;
    steering: number; // steering angle
    color: string;
}

interface Level {
    id: number;
    walls: { x: number, y: number, w: number, h: number }[];
    spot: { x: number, y: number, w: number, h: number, angle: number }; // angle degrees 0-360
    start: { x: number, y: number, angle: number };
}

const LEVELS: Level[] = [
    {
        id: 1,
        walls: [
            { x: 100, y: 100, w: 600, h: 20 }, // Top
            { x: 100, y: 500, w: 600, h: 20 }, // Bottom
            { x: 100, y: 100, w: 20, h: 400 }, // Left
            { x: 680, y: 100, w: 20, h: 400 }, // Right
            { x: 300, y: 300, w: 20, h: 200 }, // Middle Obstacle
        ],
        spot: { x: 550, y: 150, w: 60, h: 100, angle: 0 },
        start: { x: 150, y: 400, angle: -Math.PI / 2 }
    },
    {
        id: 2,
        walls: [
            { x: 50, y: 50, w: 700, h: 20 }, // T
            { x: 50, y: 550, w: 700, h: 20 }, // B
            { x: 50, y: 50, w: 20, h: 500 }, // L
            { x: 730, y: 50, w: 20, h: 500 }, // R
            // Slalom
            { x: 200, y: 50, w: 20, h: 300 },
            { x: 400, y: 250, w: 20, h: 300 },
            { x: 600, y: 50, w: 20, h: 300 },
        ],
        spot: { x: 650, y: 450, w: 60, h: 100, angle: 0 },
        start: { x: 100, y: 100, angle: Math.PI / 2 }
    }
];

export const ParkingMaster: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'WIN' | 'CRASH'>('MENU');
    const [levelIdx, setLevelIdx] = useState(0);
    const [damage, setDamage] = useState(0);
    const [gear, setGear] = useState<'D' | 'R'>('D');
    const [coins, setCoins] = useState(100);
    const [carType, setCarType] = useState<'SEDAN' | 'COMPACT'>('SEDAN');

    // Physics State
    const car = useRef<Car>({
        x: 0, y: 0, w: 40, h: 70,
        angle: 0, speed: 0, steering: 0,
        color: '#3b82f6'
    });
    const keys = useRef<Record<string, boolean>>({});
    const reqRef = useRef(0);

    const initGame = (idx: number) => {
        const lvl = LEVELS[idx];
        car.current = {
            x: lvl.start.x,
            y: lvl.start.y,
            w: carType === 'SEDAN' ? 40 : 34,
            h: carType === 'SEDAN' ? 70 : 55,
            angle: lvl.start.angle,
            speed: 0,
            steering: 0,
            color: carType === 'SEDAN' ? '#3b82f6' : '#f472b6'
        };
        setDamage(0);
        setGear('D');
        setGameState('PLAYING');
    };

    const update = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const c = car.current;
        const lvl = LEVELS[levelIdx];

        // --- REALISTIC PHYSICS ---
        
        // 1. Throttle & Brakes Logic
        // In 'D': Up applies force forward. Down applies brakes (friction).
        // In 'R': Up applies force backward. Down applies brakes.
        const maxSpeed = 4;
        const accel = 0.1;
        const brake = 0.2;
        const friction = 0.05;

        if (gear === 'D') {
            if (keys.current['ArrowUp']) c.speed = Math.min(c.speed + accel, maxSpeed);
            else if (keys.current['ArrowDown']) c.speed = Math.max(c.speed - brake, 0);
            else {
                if (c.speed > 0) c.speed = Math.max(0, c.speed - friction);
                if (c.speed < 0) c.speed = Math.min(0, c.speed + friction);
            }
        } else {
            // Reverse
            if (keys.current['ArrowUp']) c.speed = Math.max(c.speed - accel, -maxSpeed/2);
            else if (keys.current['ArrowDown']) c.speed = Math.min(c.speed + brake, 0);
            else {
                if (c.speed < 0) c.speed = Math.min(0, c.speed + friction);
                if (c.speed > 0) c.speed = Math.max(0, c.speed - friction);
            }
        }

        // 2. Steering
        const maxSteer = 0.6; 
        if (keys.current['ArrowLeft']) c.steering = Math.max(c.steering - 0.05, -maxSteer);
        else if (keys.current['ArrowRight']) c.steering = Math.min(c.steering + 0.05, maxSteer);
        else c.steering *= 0.8; // Auto center wheel

        // 3. Ackermann Geometry Approx
        if (Math.abs(c.speed) > 0.01) {
            c.angle += c.steering * c.speed * 0.05;
        }

        c.x += Math.cos(c.angle) * c.speed;
        c.y += Math.sin(c.angle) * c.speed;

        // 4. Collision Check
        if (checkCollision(c, lvl.walls) || c.x < 0 || c.x > 800 || c.y < 0 || c.y > 600) {
            c.speed = -c.speed * 0.5; // Bounce
            setDamage(d => d + 10);
            if (damage > 90) setGameState('CRASH');
        }

        // Win Check
        const dx = c.x - (lvl.spot.x + lvl.spot.w/2);
        const dy = c.y - (lvl.spot.y + lvl.spot.h/2);
        const dist = Math.hypot(dx, dy);
        
        let angleDiff = Math.abs(c.angle - (lvl.spot.angle * Math.PI / 180));
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        angleDiff = Math.abs(angleDiff);
        if (angleDiff > Math.PI/2) angleDiff = Math.abs(angleDiff - Math.PI);

        if (dist < 20 && angleDiff < 0.2 && Math.abs(c.speed) < 0.1) {
            setGameState('WIN');
            setCoins(co => co + 50);
        }

        draw(ctx, c, lvl);
        reqRef.current = requestAnimationFrame(update);
    };

    const checkCollision = (c: Car, walls: {x:number, y:number, w:number, h:number}[]) => {
        const corners = getCorners(c);
        for (const w of walls) {
            for (const p of corners) {
                if (p.x > w.x && p.x < w.x + w.w && p.y > w.y && p.y < w.y + w.h) return true;
            }
        }
        return false;
    };

    const getCorners = (c: Car) => {
        const res = [];
        const hw = c.h/2; const hh = c.w/2; // Swapped because visual width is length
        const sin = Math.sin(c.angle);
        const cos = Math.cos(c.angle);
        
        // 4 corners relative to center
        const dx = [hw, -hw, -hw, hw];
        const dy = [hh, hh, -hh, -hh];

        for(let i=0; i<4; i++) {
            res.push({
                x: c.x + (dx[i]*cos - dy[i]*sin),
                y: c.y + (dx[i]*sin + dy[i]*cos)
            });
        }
        return res;
    };

    const draw = (ctx: CanvasRenderingContext2D, c: Car, lvl: Level) => {
        ctx.fillStyle = '#333';
        ctx.fillRect(0, 0, 800, 600);

        // Spot
        ctx.save();
        ctx.translate(lvl.spot.x + lvl.spot.w/2, lvl.spot.y + lvl.spot.h/2);
        ctx.rotate(lvl.spot.angle * Math.PI / 180);
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 10]);
        ctx.strokeRect(-lvl.spot.w/2, -lvl.spot.h/2, lvl.spot.w, lvl.spot.h);
        ctx.restore();

        // Walls
        ctx.fillStyle = '#78716c';
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        lvl.walls.forEach(w => {
            ctx.fillRect(w.x, w.y, w.w, w.h);
            ctx.strokeRect(w.x, w.y, w.w, w.h);
        });

        // Car
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.angle);
        
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.h/2, -c.w/2, c.h, c.w);
        
        // Headlights / Taillights logic
        ctx.fillStyle = '#facc15';
        ctx.fillRect(c.h/2 - 2, -c.w/2 + 2, 2, 8); // Front L
        ctx.fillRect(c.h/2 - 2, c.w/2 - 10, 2, 8); // Front R
        
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-c.h/2, -c.w/2 + 2, 2, 8); // Back L
        ctx.fillRect(-c.h/2, c.w/2 - 10, 2, 8); // Back R
        
        // Reverse lights logic
        if (gear === 'R' && keys.current['ArrowUp']) {
            ctx.fillStyle = '#fff';
            ctx.fillRect(-c.h/2 - 2, -c.w/2 + 4, 2, 4);
            ctx.fillRect(-c.h/2 - 2, c.w/2 - 8, 2, 4);
        }

        // Wheels (Steering visualization)
        ctx.fillStyle = '#000';
        ctx.save(); ctx.translate(c.h/3, -c.w/2); ctx.rotate(c.steering); ctx.fillRect(-6, -2, 12, 4); ctx.restore();
        ctx.save(); ctx.translate(c.h/3, c.w/2); ctx.rotate(c.steering); ctx.fillRect(-6, -2, 12, 4); ctx.restore();
        ctx.fillRect(-c.h/3 - 6, -c.w/2 - 2, 12, 4);
        ctx.fillRect(-c.h/3 - 6, c.w/2 - 2, 12, 4);

        ctx.restore();
    };

    const repairCar = () => {
        if (coins >= 20) {
            setCoins(c => c - 20);
            setDamage(0);
            setGameState('PLAYING');
        }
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
    }, [gameState, gear]);

    return (
        <div className="w-full h-full bg-stone-900 flex flex-col items-center justify-center font-sans">
            {gameState === 'MENU' && (
                <div className="bg-black/80 p-8 rounded-2xl text-center border border-white/10 animate-in zoom-in">
                    <h1 className="text-5xl font-black text-white mb-2 italic">PRECISION PARKING</h1>
                    <p className="text-gray-400 mb-6">Don't scratch the paint.</p>
                    
                    <div className="flex gap-4 justify-center mb-6">
                        <button onClick={() => setCarType('SEDAN')} className={`p-4 rounded border ${carType==='SEDAN' ? 'bg-blue-600 border-white' : 'bg-slate-800 border-slate-600'}`}>
                            <div className="text-2xl">🚗</div>
                            <div className="text-xs font-bold text-white">SEDAN</div>
                        </button>
                        <button onClick={() => { if(coins>=100) { setCoins(c=>c-100); setCarType('COMPACT'); } }} disabled={carType==='COMPACT' || coins < 100} className={`p-4 rounded border ${carType==='COMPACT' ? 'bg-pink-600 border-white' : 'bg-slate-800 border-slate-600'}`}>
                            <div className="text-2xl">🚙</div>
                            <div className="text-xs font-bold text-white">{carType==='COMPACT'?'OWNED':'BUY (100)'}</div>
                        </button>
                    </div>
                    <button onClick={() => initGame(0)} className="px-8 py-3 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform">START LEVEL 1</button>
                </div>
            )}

            {gameState === 'PLAYING' && (
                <div className="relative">
                    <div className="absolute top-4 left-4 flex gap-4 z-10">
                        <div className="bg-black/60 px-4 py-2 rounded border border-white/10 text-white font-bold">
                            DMG: <span className={`${damage>50?'text-red-500':'text-green-500'}`}>{damage}%</span>
                        </div>
                        <div className="bg-black/60 px-4 py-2 rounded border border-white/10 text-yellow-400 font-bold">${coins}</div>
                    </div>

                    <div className="absolute bottom-4 right-4 flex flex-col gap-2 z-10 bg-black/60 p-2 rounded border border-white/20">
                        <button onClick={() => setGear('D')} className={`w-12 h-12 rounded font-black text-xl ${gear==='D' ? 'bg-green-500 text-white' : 'bg-gray-700 text-gray-400'}`}>D</button>
                        <button onClick={() => setGear('R')} className={`w-12 h-12 rounded font-black text-xl ${gear==='R' ? 'bg-red-500 text-white' : 'bg-gray-700 text-gray-400'}`}>R</button>
                    </div>

                    <canvas ref={canvasRef} width={800} height={600} className="bg-stone-800 rounded-xl border-4 border-stone-600 shadow-2xl" />
                </div>
            )}

            {gameState === 'CRASH' && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-50">
                    <h1 className="text-6xl font-black text-red-500 mb-4">TOTALED</h1>
                    <p className="text-gray-300 mb-6">Too much damage.</p>
                    <button onClick={repairCar} className="px-8 py-3 bg-yellow-500 text-black font-bold rounded hover:scale-105">REPAIR ($20)</button>
                    <button onClick={() => setGameState('MENU')} className="mt-4 text-gray-500 hover:text-white">QUIT</button>
                </div>
            )}

            {gameState === 'WIN' && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-50">
                    <h1 className="text-6xl font-black text-green-500 mb-4">PERFECT PARK</h1>
                    <p className="text-gray-300 mb-6">Like a glove.</p>
                    <button onClick={() => { if(levelIdx < LEVELS.length-1) initGame(levelIdx+1); else setGameState('MENU'); }} className="px-8 py-3 bg-white text-black font-bold rounded hover:scale-105">
                        {levelIdx < LEVELS.length-1 ? 'NEXT LEVEL' : 'FINISH'}
                    </button>
                </div>
            )}
        </div>
    );
};
