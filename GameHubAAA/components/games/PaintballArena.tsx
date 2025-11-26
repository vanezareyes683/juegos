
import React, { useRef, useEffect, useState } from 'react';

interface Player {
    x: number; y: number; rot: number;
    vx: number; vy: number;
    team: 'RED' | 'BLUE';
    hp: number;
    ammo: number;
    isPlayer: boolean;
}

interface Bullet {
    x: number; y: number; vx: number; vy: number;
    color: string; life: number;
}

interface Splat { x: number; y: number; color: string; size: number; }

const MARKERS = [
    { id: 'STANDARD', name: 'Standard', fireRate: 200, speed: 12, cost: 0 },
    { id: 'AUTO', name: 'Rapid Fire', fireRate: 50, speed: 15, cost: 200 },
    { id: 'SNIPER', name: 'Longshot', fireRate: 1000, speed: 25, cost: 500 },
    { id: 'SPREAD', name: 'Tri-Shot', fireRate: 600, speed: 12, cost: 1000 },
];

export const PaintballArena: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'WIN' | 'LOSE' | 'SHOP'>('MENU');
    const [score, setScore] = useState({ RED: 0, BLUE: 0 });
    const [marker, setMarker] = useState(MARKERS[0]);
    const [coins, setCoins] = useState(100);
    
    const players = useRef<Player[]>([]);
    const bullets = useRef<Bullet[]>([]);
    const splats = useRef<Splat[]>([]);
    const keys = useRef<Record<string, boolean>>({});
    const mouse = useRef({ x: 0, y: 0, down: false });
    const reqRef = useRef(0);
    const lastShot = useRef(0);

    const initGame = () => {
        splats.current = [];
        bullets.current = [];
        players.current = [];
        players.current.push({ x: 100, y: 100, rot: 0, vx: 0, vy: 0, team: 'BLUE', hp: 100, ammo: 100, isPlayer: true });
        for(let i=0; i<5; i++) {
            players.current.push({
                x: Math.random() * 1000, y: Math.random() * 1000,
                rot: 0, vx: 0, vy: 0, team: i < 2 ? 'BLUE' : 'RED',
                hp: 100, ammo: 100, isPlayer: false
            });
        }
        setScore({ RED: 0, BLUE: 0 });
        setGameState('PLAYING');
    };

    const update = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const p = players.current[0];
        let speed = 4;
        if (keys.current['w'] || keys.current['ArrowUp']) p.vy = -speed;
        else if (keys.current['s'] || keys.current['ArrowDown']) p.vy = speed;
        else p.vy = 0;
        if (keys.current['a'] || keys.current['ArrowLeft']) p.vx = -speed;
        else if (keys.current['d'] || keys.current['ArrowRight']) p.vx = speed;
        else p.vx = 0;

        // Aim
        const screenX = p.x - (p.x - canvas.width/2);
        const screenY = p.y - (p.y - canvas.height/2);
        // Simplified camera logic for demo
        p.rot = Math.atan2(mouse.current.y - 300, mouse.current.x - 400); // Approx center

        // Shoot
        if (mouse.current.down && Date.now() - lastShot.current > marker.fireRate) {
            lastShot.current = Date.now();
            if (marker.id === 'SPREAD') {
                shoot(p, -0.2); shoot(p, 0); shoot(p, 0.2);
            } else {
                shoot(p, 0);
            }
        }

        // Bots
        players.current.forEach(bot => {
            if (bot.isPlayer || bot.hp <= 0) return;
            bot.x += (Math.random()-0.5)*4; bot.y += (Math.random()-0.5)*4;
            if (Math.random() > 0.95) shoot(bot, 0);
        });

        // Bullets
        for (let i = bullets.current.length - 1; i >= 0; i--) {
            const b = bullets.current[i];
            b.x += b.vx; b.y += b.vy; b.life--;
            if (b.life <= 0) bullets.current.splice(i, 1);
        }

        // Render
        ctx.fillStyle = '#1f2937'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.translate(-p.x + 400, -p.y + 300);
        
        // Floor
        ctx.strokeStyle='#374151'; 
        for(let i=0; i<1000; i+=50) { ctx.strokeRect(i,0,50,1000); ctx.strokeRect(0,i,1000,50); }

        // Bullets
        bullets.current.forEach(b => { ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI*2); ctx.fill(); });
        
        // Players
        players.current.forEach(pl => {
            if(pl.hp<=0) return;
            ctx.fillStyle = pl.team === 'BLUE' ? '#3b82f6' : '#ef4444';
            ctx.beginPath(); ctx.arc(pl.x, pl.y, 15, 0, Math.PI*2); ctx.fill();
        });

        ctx.restore();
        reqRef.current = requestAnimationFrame(update);
    };

    const shoot = (p: Player, angleOffset: number) => {
        const spd = p.isPlayer ? marker.speed : 10;
        bullets.current.push({
            x: p.x, y: p.y,
            vx: Math.cos(p.rot + angleOffset) * spd,
            vy: Math.sin(p.rot + angleOffset) * spd,
            color: p.team === 'BLUE' ? '#3b82f6' : '#ef4444',
            life: 60
        });
    };

    useEffect(() => {
        const kd = (e: KeyboardEvent) => keys.current[e.key] = true;
        const ku = (e: KeyboardEvent) => keys.current[e.key] = false;
        const md = () => mouse.current.down = true;
        const mu = () => mouse.current.down = false;
        const mm = (e: MouseEvent) => { 
            const r = canvasRef.current?.getBoundingClientRect();
            if(r) { mouse.current.x = e.clientX - r.left; mouse.current.y = e.clientY - r.top; }
        };
        window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
        window.addEventListener('mousedown', md); window.addEventListener('mouseup', mu);
        window.addEventListener('mousemove', mm);
        if (gameState === 'PLAYING') reqRef.current = requestAnimationFrame(update);
        return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('mousedown', md); window.removeEventListener('mouseup', mu); window.removeEventListener('mousemove', mm); cancelAnimationFrame(reqRef.current); }
    }, [gameState]);

    return (
        <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center">
            {gameState === 'MENU' && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20">
                    <h1 className="text-6xl font-black text-yellow-400 mb-4 italic">SPLATTER PRO</h1>
                    <div className="flex gap-4">
                        <button onClick={initGame} className="px-10 py-4 bg-blue-600 text-white font-bold rounded-xl">DEPLOY</button>
                        <button onClick={() => setGameState('SHOP')} className="px-10 py-4 bg-purple-600 text-white font-bold rounded-xl">WEAPONS</button>
                    </div>
                </div>
            )}

            {gameState === 'SHOP' && (
                <div className="absolute inset-0 bg-slate-800 z-20 p-8 flex flex-col items-center">
                    <h2 className="text-4xl text-white font-black mb-8">MARKER SHOP ({coins} CR)</h2>
                    <div className="grid grid-cols-2 gap-4">
                        {MARKERS.map(m => (
                            <button key={m.id} onClick={() => { if (coins >= m.cost) { setCoins(c=>c-m.cost); setMarker(m); } }} className={`p-6 rounded border ${marker.id===m.id ? 'bg-green-600 border-white' : 'bg-gray-700 border-gray-600'}`}>
                                <div className="text-xl font-bold text-white">{m.name}</div>
                                <div className="text-xs text-gray-300">Rate: {1000/m.fireRate}/s | Spd: {m.speed}</div>
                                <div className="text-yellow-400 font-bold mt-2">{m.cost} CR</div>
                            </button>
                        ))}
                    </div>
                    <button onClick={() => setGameState('MENU')} className="mt-8 px-8 py-3 bg-white text-black font-bold rounded">BACK</button>
                </div>
            )}

            <canvas ref={canvasRef} width={800} height={600} className="bg-black rounded-xl border-4 border-slate-700" />
        </div>
    );
};
