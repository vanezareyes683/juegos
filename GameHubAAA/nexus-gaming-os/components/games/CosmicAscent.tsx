
import React, { useRef, useEffect, useState } from 'react';

interface Platform { x: number; y: number; type: 'NORMAL' | 'MOVING' | 'BREAK' | 'BOOST'; w: number; h: number; vx?: number; active: boolean; }
interface Player { x: number; y: number; vx: number; vy: number; w: number; h: number; facing: number; skin: string; state: 'JUMP' | 'FALL' | 'IDLE'; }
interface Item { x: number; y: number; type: 'JETPACK' | 'COIN' | 'MAGNET'; collected: boolean; }
interface Enemy { x: number; y: number; vx: number; w: number; h: number; type: 'ALIEN'; }

interface Props {
    coins: number;
    setCoins: React.Dispatch<React.SetStateAction<number>>;
}

const SKINS = [
    { id: 'ASTRO', name: 'Astronaut', cost: 0, color: '#fff' },
    { id: 'ALIEN', name: 'Martian', cost: 500, color: '#22c55e' },
    { id: 'CYBORG', name: 'Cyborg', cost: 1500, color: '#ef4444' },
    { id: 'GOLD', name: 'Golden Voyager', cost: 5000, color: '#facc15' }
];

export const CosmicAscent: React.FC<Props> = ({ coins, setCoins }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [score, setScore] = useState(0);
    const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'GAMEOVER' | 'SHOP'>('MENU');
    const [unlockedSkins, setUnlockedSkins] = useState(['ASTRO']);
    const [currentSkin, setCurrentSkin] = useState('ASTRO');
    const [upgrades, setUpgrades] = useState({ jetpack: 1, magnet: 1 });

    // Game State
    const player = useRef<Player>({ x: 200, y: 400, vx: 0, vy: 0, w: 30, h: 40, facing: 1, skin: 'ASTRO', state: 'IDLE' });
    const platforms = useRef<Platform[]>([]);
    const items = useRef<Item[]>([]);
    const enemies = useRef<Enemy[]>([]);
    const cameraY = useRef(0);
    const maxScoreY = useRef(0);
    const keys = useRef<Record<string, boolean>>({});
    const reqRef = useRef(0);
    const touchX = useRef<number | null>(null);

    const initGame = () => {
        // Reset State
        player.current = { x: 185, y: 400, vx: 0, vy: -10, w: 30, h: 40, facing: 1, skin: currentSkin, state: 'JUMP' };
        platforms.current = [];
        items.current = [];
        enemies.current = [];
        cameraY.current = 0;
        maxScoreY.current = 0;
        setScore(0);
        
        // Initial Platforms (Base + Random)
        platforms.current.push({ x: 0, y: 580, w: 400, h: 20, type: 'NORMAL', active: true }); // Ground
        
        let y = 500;
        while (y > -100) {
            spawnPlatform(y);
            y -= 80 + Math.random() * 40;
        }

        setGameState('PLAYING');
        requestAnimationFrame(update);
    };

    const spawnPlatform = (y: number) => {
        const typeRand = Math.random();
        let type: Platform['type'] = 'NORMAL';
        if (score > 500 && typeRand > 0.7) type = 'MOVING';
        if (score > 1000 && typeRand > 0.85) type = 'BREAK';
        if (typeRand > 0.95) type = 'BOOST';

        const w = 60;
        const x = Math.random() * (400 - w);
        
        platforms.current.push({ 
            x, y, w, h: 15, type, 
            vx: type === 'MOVING' ? (Math.random() > 0.5 ? 2 : -2) : 0,
            active: true
        });

        // Spawn Items
        if (Math.random() < 0.1) {
            const iType = Math.random() > 0.9 ? 'JETPACK' : 'COIN';
            items.current.push({ x: x + 20, y: y - 30, type: iType, collected: false });
        }
        
        // Spawn Enemies
        if (score > 100 && Math.random() < 0.05) {
             enemies.current.push({ x: Math.random() * 350, y: y - 50, vx: 1, w: 30, h: 30, type: 'ALIEN' });
        }
    };

    const update = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const p = player.current;

        // --- PHYSICS ---
        // Horizontal Movement
        let moveDir = 0;
        if (keys.current['ArrowLeft']) moveDir = -1;
        if (keys.current['ArrowRight']) moveDir = 1;
        // Touch
        if (touchX.current !== null) {
            moveDir = touchX.current < canvas.width / 2 ? -1 : 1;
        }

        if (moveDir !== 0) {
            p.vx += moveDir * 0.8;
            p.facing = moveDir;
        } else {
            p.vx *= 0.85; // Friction
        }
        
        // Cap Speed
        if (p.vx > 8) p.vx = 8;
        if (p.vx < -8) p.vx = -8;

        p.x += p.vx;

        // Screen Wrap
        if (p.x + p.w < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = -p.w;

        // Gravity
        p.vy += 0.4;
        p.y += p.vy;

        // Determine State
        p.state = p.vy < 0 ? 'JUMP' : 'FALL';

        // --- COLLISION ---
        if (p.vy > 0) { // Only land when falling
            platforms.current.forEach(plat => {
                if (!plat.active) return;
                // Check overlap
                if (p.x + p.w*0.8 > plat.x && p.x + p.w*0.2 < plat.x + plat.w &&
                    p.y + p.h > plat.y && p.y + p.h < plat.y + 20) {
                    
                    // Bounce
                    if (plat.type === 'BREAK') {
                        plat.active = false; // Break it
                        p.vy = -5; // Small hop
                    } else if (plat.type === 'BOOST') {
                        p.vy = -25; // Super Jump
                    } else {
                        p.vy = -13; // Normal Jump
                    }
                }
            });
        }

        // --- CAMERA & GENERATION ---
        // Move camera UP only
        const targetY = p.y - 250;
        if (targetY < cameraY.current) {
            cameraY.current = targetY;
        }

        // Update Score based on height
        const height = Math.floor(-p.y + 500);
        if (height > maxScoreY.current) {
            maxScoreY.current = height;
            setScore(Math.floor(maxScoreY.current / 10));
        }

        // Gen new platforms
        const topY = cameraY.current;
        const highestPlat = platforms.current.reduce((min, p) => p.y < min ? p.y : min, 10000);
        
        if (highestPlat > topY - 50) {
            spawnPlatform(highestPlat - (60 + Math.random() * 60));
        }

        // Cleanup old entities
        const bottomY = cameraY.current + 800;
        platforms.current = platforms.current.filter(p => p.y < bottomY);
        items.current = items.current.filter(i => i.y < bottomY);
        enemies.current = enemies.current.filter(e => e.y < bottomY);

        // --- ENTITIES LOGIC ---
        // Moving Platforms
        platforms.current.forEach(plat => {
            if (plat.type === 'MOVING') {
                plat.x += (plat.vx || 2);
                if (plat.x < 0 || plat.x > canvas.width - plat.w) plat.vx = -(plat.vx || 2);
            }
        });

        // Items
        items.current.forEach(i => {
            if (!i.collected && Math.hypot(p.x - i.x, p.y - i.y) < 40) {
                if (i.type === 'COIN') {
                    setCoins(c => c + 10);
                    i.collected = true;
                } else if (i.type === 'JETPACK') {
                    p.vy = -35; // Blast off
                    i.collected = true;
                }
            }
        });

        // Enemies
        enemies.current.forEach(e => {
            e.x += e.vx;
            if (e.x < 0 || e.x > canvas.width) e.vx *= -1;
            // Hit Player
            if (Math.hypot(p.x - e.x, p.y - e.y) < 30) {
                // Invincible if flying fast up
                if (p.vy > -10) setGameState('GAMEOVER');
            }
        });

        // Fall Death
        if (p.y > cameraY.current + 650) {
            setGameState('GAMEOVER');
        }

        draw(ctx, canvas);
        reqRef.current = requestAnimationFrame(update);
    };

    const draw = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
        // BG
        const bgGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
        bgGradient.addColorStop(0, '#0f172a'); // Dark Blue
        bgGradient.addColorStop(1, '#312e81'); // Purple
        ctx.fillStyle = bgGradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Stars
        ctx.fillStyle = '#fff';
        for(let i=0; i<50; i++) {
            const x = (i * 137) % canvas.width;
            const y = ((i * 53) - cameraY.current * 0.5) % canvas.height;
            ctx.fillRect(x, (y + canvas.height) % canvas.height, Math.random()*2, Math.random()*2);
        }

        ctx.save();
        ctx.translate(0, -cameraY.current);

        // Platforms
        platforms.current.forEach(p => {
            if (!p.active) return;
            
            // Color based on type
            if (p.type === 'NORMAL') ctx.fillStyle = '#22c55e';
            else if (p.type === 'MOVING') ctx.fillStyle = '#3b82f6';
            else if (p.type === 'BREAK') ctx.fillStyle = '#9ca3af';
            else if (p.type === 'BOOST') ctx.fillStyle = '#facc15';
            
            ctx.fillRect(p.x, p.y, p.w, p.h);
            // Highlight
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.fillRect(p.x, p.y, p.w, 4);
            
            // Boost springs
            if (p.type === 'BOOST') {
                ctx.fillStyle = '#000';
                ctx.fillRect(p.x + 10, p.y - 5, 10, 5);
                ctx.fillRect(p.x + 40, p.y - 5, 10, 5);
            }
        });

        // Items
        items.current.forEach(i => {
            if (i.collected) return;
            if (i.type === 'COIN') {
                ctx.fillStyle = '#facc15';
                ctx.beginPath(); ctx.arc(i.x, i.y, 8, 0, Math.PI*2); ctx.fill();
                ctx.strokeStyle='#b45309'; ctx.lineWidth=2; ctx.stroke();
                ctx.fillStyle = '#b45309'; ctx.font = '10px Arial'; ctx.fillText('$', i.x-3, i.y+3);
            } else {
                // Jetpack
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(i.x-5, i.y-10, 10, 20);
                ctx.fillStyle = '#fbbf24';
                ctx.fillRect(i.x-2, i.y+10, 4, 5); // Flame
            }
        });

        // Enemies
        enemies.current.forEach(e => {
            ctx.fillStyle = '#a855f7';
            ctx.beginPath(); ctx.arc(e.x, e.y, 15, 0, Math.PI*2); ctx.fill();
            // Eyes
            ctx.fillStyle = '#fff';
            ctx.fillRect(e.x - 6, e.y - 5, 4, 4);
            ctx.fillRect(e.x + 2, e.y - 5, 4, 4);
            // Antennas
            ctx.strokeStyle = '#a855f7'; ctx.lineWidth=2;
            ctx.beginPath(); ctx.moveTo(e.x-5, e.y-10); ctx.lineTo(e.x-10, e.y-20); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(e.x+5, e.y-10); ctx.lineTo(e.x+10, e.y-20); ctx.stroke();
        });

        // Player (Astronaut)
        const p = player.current;
        const skinColor = SKINS.find(s => s.id === p.skin)?.color || '#fff';
        
        ctx.save();
        ctx.translate(p.x + p.w/2, p.y + p.h/2);
        if (p.facing === -1) ctx.scale(-1, 1);

        // Legs
        ctx.fillStyle = skinColor;
        if (p.state === 'JUMP') {
            ctx.fillRect(-10, 10, 8, 12); // Bent
            ctx.fillRect(2, 10, 8, 12);
        } else {
            ctx.fillRect(-10, 10, 8, 15);
            ctx.fillRect(2, 10, 8, 15);
        }

        // Body
        ctx.fillStyle = skinColor;
        ctx.fillRect(-12, -15, 24, 30);
        // Backpack
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-16, -10, 4, 20);

        // Head
        ctx.fillStyle = skinColor;
        ctx.beginPath(); ctx.arc(0, -20, 12, 0, Math.PI*2); ctx.fill();
        // Visor
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.ellipse(4, -20, 6, 8, 0, 0, Math.PI*2); ctx.fill();
        // Glare
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath(); ctx.ellipse(6, -22, 2, 3, 0, 0, Math.PI*2); ctx.fill();

        // Jetpack flame if super jumping
        if (p.vy < -15) {
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.moveTo(-14, 10); ctx.lineTo(-12, 25); ctx.lineTo(-10, 10); ctx.fill();
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.moveTo(-13, 10); ctx.lineTo(-12, 20); ctx.lineTo(-11, 10); ctx.fill();
        }

        ctx.restore();
        ctx.restore();

        // HUD
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 24px Arial';
        ctx.fillText(`${score}m`, 20, 40);
        ctx.fillStyle = '#facc15';
        ctx.fillText(`${coins} 🪙`, 20, 70);
    };

    useEffect(() => {
        const kd = (e: KeyboardEvent) => keys.current[e.key] = true;
        const ku = (e: KeyboardEvent) => keys.current[e.key] = false;
        const ts = (e: TouchEvent) => { 
            const r = canvasRef.current?.getBoundingClientRect();
            if (r) touchX.current = e.touches[0].clientX - r.left;
        };
        const te = () => { touchX.current = null; };

        window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
        const cvs = canvasRef.current;
        if (cvs) {
            cvs.addEventListener('touchstart', ts, {passive: false});
            cvs.addEventListener('touchend', te);
        }

        return () => {
            window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
            cancelAnimationFrame(reqRef.current);
            if (cvs) {
                cvs.removeEventListener('touchstart', ts);
                cvs.removeEventListener('touchend', te);
            }
        }
    }, []);

    const buySkin = (id: string, cost: number) => {
        if (coins >= cost) {
            setCoins(c => c - cost);
            setUnlockedSkins(s => [...s, id]);
        }
    };

    return (
        <div className="w-full h-full flex items-center justify-center bg-slate-900">
            {gameState === 'MENU' && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20 animate-in zoom-in">
                    <h1 className="text-6xl font-black text-white mb-4 italic">COSMIC ASCENT</h1>
                    <p className="text-gray-300 mb-8">Tap Left/Right to move. Don't fall.</p>
                    <div className="flex gap-4">
                        <button onClick={initGame} className="px-10 py-4 bg-blue-600 text-white font-bold rounded-full text-xl hover:scale-105">PLAY</button>
                        <button onClick={() => setGameState('SHOP')} className="px-10 py-4 bg-purple-600 text-white font-bold rounded-full text-xl hover:scale-105">SHOP</button>
                    </div>
                </div>
            )}

            {gameState === 'SHOP' && (
                <div className="absolute inset-0 bg-slate-800 z-20 p-8 flex flex-col items-center">
                    <h2 className="text-3xl text-white font-bold mb-8">SUIT UP ({coins} 🪙)</h2>
                    <div className="grid grid-cols-2 gap-4">
                        {SKINS.map(s => (
                            <div key={s.id} className="bg-black/30 p-4 rounded border border-white/10 flex flex-col items-center">
                                <div className="w-12 h-12 rounded-full border-2 mb-2" style={{backgroundColor: s.color}}></div>
                                <span className="text-white font-bold">{s.name}</span>
                                {unlockedSkins.includes(s.id) ? (
                                    <button onClick={() => setCurrentSkin(s.id)} className={`mt-2 px-3 py-1 rounded text-xs font-bold ${currentSkin===s.id?'bg-green-500 text-black':'bg-gray-600 text-white'}`}>
                                        {currentSkin===s.id ? 'EQUIPPED' : 'EQUIP'}
                                    </button>
                                ) : (
                                    <button onClick={() => buySkin(s.id, s.cost)} className="mt-2 px-3 py-1 bg-yellow-500 text-black rounded text-xs font-bold">BUY {s.cost}</button>
                                )}
                            </div>
                        ))}
                    </div>
                    <button onClick={() => setGameState('MENU')} className="mt-8 px-8 py-3 bg-white text-black font-bold rounded-full">BACK</button>
                </div>
            )}

            {gameState === 'GAMEOVER' && (
                <div className="absolute inset-0 bg-red-900/90 flex flex-col items-center justify-center z-20 animate-in fade-in">
                    <h1 className="text-5xl font-black text-white mb-2">LOST IN SPACE</h1>
                    <p className="text-2xl text-red-200 mb-8">Height: {score}m</p>
                    <button onClick={initGame} className="px-8 py-3 bg-white text-red-900 font-bold rounded-full">TRY AGAIN</button>
                    <button onClick={() => setGameState('MENU')} className="mt-4 text-white underline">MENU</button>
                </div>
            )}

            <canvas ref={canvasRef} width={400} height={600} className="bg-black rounded-xl border-4 border-white/20 shadow-2xl max-w-full max-h-full" />
        </div>
    );
};
