
import React, { useState, useEffect, useRef } from 'react';

interface Props {
    coins?: number;
    setCoins?: React.Dispatch<React.SetStateAction<number>>;
}

// Constants
const GRID_SIZE = 20;
const COLS = 40; // 800 / 20
const ROWS = 30; // 600 / 20
const WIDTH = 800;
const HEIGHT = 600;

interface Skin { id: string; name: string; color: string; glow: string; cost: number; headColor?: string; accessory?: string; }
interface Theme { id: string; name: string; bg: string; grid: string; cost: number; }

const SKINS: Skin[] = [
    { id: 'CYBER', name: 'Cyber Blue', color: '#22d3ee', glow: '#06b6d4', cost: 0 },
    { id: 'PLASMA', name: 'Plasma Pink', color: '#f472b6', glow: '#d946ef', cost: 200, accessory: 'GLASSES' },
    { id: 'GOLD', name: 'Midas Gold', color: '#facc15', glow: '#eab308', cost: 1000, headColor: '#fff', accessory: 'CROWN' },
    { id: 'MATRIX', name: 'Matrix Code', color: '#22c55e', glow: '#16a34a', cost: 500, accessory: 'HAT' },
    { id: 'VOID', name: 'Void Walker', color: '#fff', glow: '#6b7280', cost: 2000, accessory: 'HALO' }
];

const THEMES: Theme[] = [
    { id: 'GRID', name: 'Retro Grid', bg: '#111827', grid: '#1f2937', cost: 0 },
    { id: 'HEX', name: 'Hexagon', bg: '#0f172a', grid: '#334155', cost: 300 },
    { id: 'VOID', name: 'Deep Void', bg: '#000', grid: '#111', cost: 800 },
];

export const NeonSnake: React.FC<Props> = ({ coins = 0, setCoins = (_: any) => {} }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [score, setScore] = useState(0);
    const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'SHOP' | 'GAMEOVER'>('MENU');
    
    // Customization State
    const [currentSkin, setCurrentSkin] = useState<Skin>(SKINS[0]);
    const [currentTheme, setCurrentTheme] = useState<Theme>(THEMES[0]);
    const [ownedSkins, setOwnedSkins] = useState<string[]>(['CYBER']);
    const [ownedThemes, setOwnedThemes] = useState<string[]>(['GRID']);

    // Game Logic Refs
    const isPlaying = useRef(false); // Critical for loop control
    const snake = useRef<{x:number, y:number}[]>([{x:10, y:10}, {x:10, y:11}, {x:10, y:12}]);
    const dir = useRef({x:0, y:-1}); // Up
    const nextDir = useRef({x:0, y:-1});
    const food = useRef({x:15, y:5});
    const particles = useRef<{x:number, y:number, vx:number, vy:number, life:number, color:string}[]>([]);
    const speed = useRef(100); // ms per move
    const lastTime = useRef(0);
    const moveTimer = useRef(0);
    const reqRef = useRef(0);

    // --- GAME ENGINE ---
    const startGame = () => {
        snake.current = [{x:15, y:15}, {x:15, y:16}, {x:15, y:17}];
        dir.current = {x:0, y:-1};
        nextDir.current = {x:0, y:-1};
        food.current = {x: 15, y: 5};
        particles.current = [];
        speed.current = 100;
        setScore(0);
        
        setGameState('PLAYING');
        isPlaying.current = true; // Enable loop logic
        
        moveTimer.current = 0;
        lastTime.current = performance.now();
        
        cancelAnimationFrame(reqRef.current);
        reqRef.current = requestAnimationFrame(loop);
    };

    const loop = (time: number) => {
        if (!isPlaying.current) return;
        
        const dt = time - lastTime.current;
        lastTime.current = time;

        moveTimer.current += dt;
        if (moveTimer.current > speed.current) {
            moveTimer.current = 0;
            updatePhysics();
        }

        updateParticles();
        draw();
        reqRef.current = requestAnimationFrame(loop);
    };

    const updatePhysics = () => {
        // Update Direction safely (prevent 180 turn)
        if ((nextDir.current.x !== 0 && nextDir.current.x !== -dir.current.x) || 
            (nextDir.current.y !== 0 && nextDir.current.y !== -dir.current.y)) {
            dir.current = nextDir.current;
        }

        const head = snake.current[0];
        const newHead = { x: head.x + dir.current.x, y: head.y + dir.current.y };

        // Collision Walls
        if (newHead.x < 0 || newHead.x >= COLS || newHead.y < 0 || newHead.y >= ROWS) {
            die(); return;
        }
        // Collision Self
        if (snake.current.some(s => s.x === newHead.x && s.y === newHead.y)) {
            die(); return;
        }

        const newSnake = [newHead, ...snake.current];
        
        // Eat Food
        if (newHead.x === food.current.x && newHead.y === food.current.y) {
            setScore(s => s + 10);
            setCoins(c => c + 2); // Earn coins
            speed.current = Math.max(40, speed.current - 0.5); // Speed up slightly
            spawnParticles(newHead.x * GRID_SIZE + GRID_SIZE/2, newHead.y * GRID_SIZE + GRID_SIZE/2, '#facc15');
            placeFood(newSnake);
        } else {
            newSnake.pop(); // Remove tail
        }

        snake.current = newSnake;
    };

    const placeFood = (currentSnake: {x:number, y:number}[]) => {
        let valid = false;
        while(!valid) {
            const fx = Math.floor(Math.random() * COLS);
            const fy = Math.floor(Math.random() * ROWS);
            if (!currentSnake.some(s => s.x === fx && s.y === fy)) {
                food.current = {x: fx, y: fy};
                valid = true;
            }
        }
    };

    const die = () => {
        isPlaying.current = false;
        setGameState('GAMEOVER');
    };

    const spawnParticles = (x: number, y: number, color: string) => {
        for(let i=0; i<10; i++) {
            particles.current.push({
                x, y,
                vx: (Math.random()-0.5)*5,
                vy: (Math.random()-0.5)*5,
                life: 1.0,
                color
            });
        }
    };

    const updateParticles = () => {
        for(let i=particles.current.length-1; i>=0; i--) {
            const p = particles.current[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.05;
            if(p.life <= 0) particles.current.splice(i, 1);
        }
    };

    const draw = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // BG
        ctx.fillStyle = currentTheme.bg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Grid
        if (currentTheme.id !== 'VOID') {
            ctx.strokeStyle = currentTheme.grid;
            ctx.lineWidth = 1;
            for(let x=0; x<=COLS; x++) { ctx.beginPath(); ctx.moveTo(x*GRID_SIZE, 0); ctx.lineTo(x*GRID_SIZE, HEIGHT); ctx.stroke(); }
            for(let y=0; y<=ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y*GRID_SIZE); ctx.lineTo(WIDTH, y*GRID_SIZE); ctx.stroke(); }
        }

        // Snake Body
        ctx.shadowBlur = 15;
        ctx.shadowColor = currentSkin.glow;
        
        snake.current.forEach((seg, i) => {
            ctx.fillStyle = i===0 ? (currentSkin.headColor || '#fff') : currentSkin.color;
            const pad = 2;
            ctx.fillRect(seg.x*GRID_SIZE + pad, seg.y*GRID_SIZE + pad, GRID_SIZE - pad*2, GRID_SIZE - pad*2);
            
            // Head Details & Accessories
            if (i === 0) {
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#000';
                
                // Eyes based on direction
                if (dir.current.x === 1) { ctx.fillRect(seg.x*GRID_SIZE + 12, seg.y*GRID_SIZE + 4, 4, 4); ctx.fillRect(seg.x*GRID_SIZE + 12, seg.y*GRID_SIZE + 12, 4, 4); }
                else if (dir.current.x === -1) { ctx.fillRect(seg.x*GRID_SIZE + 4, seg.y*GRID_SIZE + 4, 4, 4); ctx.fillRect(seg.x*GRID_SIZE + 4, seg.y*GRID_SIZE + 12, 4, 4); }
                else if (dir.current.y === 1) { ctx.fillRect(seg.x*GRID_SIZE + 4, seg.y*GRID_SIZE + 12, 4, 4); ctx.fillRect(seg.x*GRID_SIZE + 12, seg.y*GRID_SIZE + 12, 4, 4); }
                else { ctx.fillRect(seg.x*GRID_SIZE + 4, seg.y*GRID_SIZE + 4, 4, 4); ctx.fillRect(seg.x*GRID_SIZE + 12, seg.y*GRID_SIZE + 4, 4, 4); }

                // Draw Accessory
                if (currentSkin.accessory === 'CROWN') {
                    ctx.fillStyle = '#facc15';
                    ctx.beginPath(); 
                    ctx.moveTo(seg.x*GRID_SIZE + 4, seg.y*GRID_SIZE); 
                    ctx.lineTo(seg.x*GRID_SIZE + 10, seg.y*GRID_SIZE - 5); 
                    ctx.lineTo(seg.x*GRID_SIZE + 16, seg.y*GRID_SIZE); 
                    ctx.fill();
                } else if (currentSkin.accessory === 'GLASSES') {
                    ctx.fillStyle = '#000';
                    ctx.fillRect(seg.x*GRID_SIZE + 4, seg.y*GRID_SIZE + 8, 12, 4);
                } else if (currentSkin.accessory === 'HALO') {
                    ctx.strokeStyle = '#facc15';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.ellipse(seg.x*GRID_SIZE + 10, seg.y*GRID_SIZE - 5, 6, 3, 0, 0, Math.PI*2);
                    ctx.stroke();
                }
            }
        });
        ctx.shadowBlur = 0;

        // Food
        const f = food.current;
        const pulse = 1 + Math.sin(Date.now() / 200) * 0.2;
        ctx.save();
        ctx.translate(f.x*GRID_SIZE + GRID_SIZE/2, f.y*GRID_SIZE + GRID_SIZE/2);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = '#facc15';
        ctx.shadowBlur = 20; ctx.shadowColor = '#facc15';
        ctx.beginPath(); ctx.arc(0, 0, GRID_SIZE/3, 0, Math.PI*2); ctx.fill();
        ctx.restore();

        // Particles
        particles.current.forEach(p => {
            ctx.fillStyle = p.color;
            ctx.globalAlpha = p.life;
            ctx.fillRect(p.x, p.y, 3, 3);
            ctx.globalAlpha = 1;
        });
    };

    // --- CONTROLS ---
    useEffect(() => {
        const kd = (e: KeyboardEvent) => {
            if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) e.preventDefault();
            if (e.key === 'ArrowUp' && dir.current.y !== 1) nextDir.current = {x:0, y:-1};
            if (e.key === 'ArrowDown' && dir.current.y !== -1) nextDir.current = {x:0, y:1};
            if (e.key === 'ArrowLeft' && dir.current.x !== 1) nextDir.current = {x:-1, y:0};
            if (e.key === 'ArrowRight' && dir.current.x !== -1) nextDir.current = {x:1, y:0};
            if ((e.key === ' ' || e.key === 'Shift') && isPlaying.current) {
                // Dash
                moveTimer.current += 50;
            }
        };
        window.addEventListener('keydown', kd);
        return () => window.removeEventListener('keydown', kd);
    }, []);

    // --- SHOP ACTIONS ---
    const buySkin = (s: Skin) => {
        if (coins >= s.cost) {
            setCoins(c => c - s.cost);
            setOwnedSkins(prev => [...prev, s.id]);
        }
    };

    const buyTheme = (t: Theme) => {
        if (coins >= t.cost) {
            setCoins(c => c - t.cost);
            setOwnedThemes(prev => [...prev, t.id]);
        }
    };

    return (
        <div className="w-full h-full bg-black flex flex-col items-center justify-center font-sans relative">
            {/* HUD */}
            <div className="absolute top-4 w-full flex justify-between px-8 z-10 pointer-events-none">
                <div className="text-3xl font-black text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">SCORE: {score}</div>
                <div className="text-xl font-bold text-yellow-400 drop-shadow-[0_0_10px_rgba(250,204,21,0.5)]">{coins} 🪙</div>
            </div>

            <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="border-4 border-white/20 rounded-xl shadow-2xl bg-gray-900 w-full h-full object-contain" />

            {/* MENUS */}
            {gameState === 'MENU' && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20 animate-in zoom-in">
                    <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-cyan-500 mb-8 italic tracking-tighter" style={{filter: 'drop-shadow(0 0 20px rgba(34,211,238,0.5))'}}>NEON SNAKE</h1>
                    <div className="flex flex-col gap-4 w-64">
                        <button onClick={startGame} className="py-4 bg-white text-black font-black text-xl rounded-xl hover:scale-105 transition-transform shadow-[0_0_30px_white]">PLAY</button>
                        <button onClick={() => setGameState('SHOP')} className="py-4 bg-transparent border-2 border-white text-white font-bold text-xl rounded-xl hover:bg-white/10 transition-colors">SHOP</button>
                    </div>
                </div>
            )}

            {gameState === 'GAMEOVER' && (
                <div className="absolute inset-0 bg-red-900/90 flex flex-col items-center justify-center z-20 animate-in fade-in">
                    <h1 className="text-6xl font-black text-white mb-2">CRASHED</h1>
                    <p className="text-2xl text-red-200 mb-8">Final Score: {score}</p>
                    <div className="flex gap-4">
                        <button onClick={startGame} className="px-8 py-3 bg-white text-red-900 font-bold rounded hover:scale-105">RETRY</button>
                        <button onClick={() => setGameState('MENU')} className="px-8 py-3 bg-black text-white font-bold rounded border border-white/20">MENU</button>
                    </div>
                </div>
            )}

            {gameState === 'SHOP' && (
                <div className="absolute inset-0 bg-slate-900 z-30 p-8 flex flex-col items-center">
                    <div className="w-full max-w-4xl flex justify-between items-center mb-8">
                        <h2 className="text-4xl font-black text-white">SNAKE SHOP</h2>
                        <div className="text-2xl text-yellow-400 font-bold">{coins} 🪙</div>
                    </div>
                    
                    <div className="flex-1 w-full max-w-4xl overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-8 pr-2">
                        {/* SKINS */}
                        <div className="bg-black/40 p-6 rounded-2xl border border-white/10">
                            <h3 className="text-xl text-cyan-400 font-bold mb-4 uppercase tracking-widest">Skins & Accessories</h3>
                            <div className="space-y-3">
                                {SKINS.map(s => (
                                    <div key={s.id} className="flex justify-between items-center bg-white/5 p-3 rounded-xl">
                                        <div className="flex items-center gap-4">
                                            <div className="w-8 h-8 rounded shadow-[0_0_10px]" style={{backgroundColor: s.color, boxShadow: `0 0 10px ${s.glow}`}}></div>
                                            <div className="flex flex-col">
                                                <span className="font-bold text-white">{s.name}</span>
                                                {s.accessory && <span className="text-[10px] text-gray-400">+ {s.accessory}</span>}
                                            </div>
                                        </div>
                                        {ownedSkins.includes(s.id) ? (
                                            <button 
                                                onClick={() => setCurrentSkin(s)}
                                                className={`px-4 py-1 rounded font-bold text-xs ${currentSkin.id===s.id ? 'bg-green-500 text-white' : 'bg-gray-700 text-gray-300'}`}
                                            >
                                                {currentSkin.id===s.id ? 'EQUIPPED' : 'EQUIP'}
                                            </button>
                                        ) : (
                                            <button onClick={() => buySkin(s)} className="px-4 py-1 bg-yellow-600 text-white font-bold text-xs rounded hover:bg-yellow-500">
                                                BUY {s.cost}
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* THEMES */}
                        <div className="bg-black/40 p-6 rounded-2xl border border-white/10">
                            <h3 className="text-xl text-purple-400 font-bold mb-4 uppercase tracking-widest">Backgrounds</h3>
                            <div className="space-y-3">
                                {THEMES.map(t => (
                                    <div key={t.id} className="flex justify-between items-center bg-white/5 p-3 rounded-xl">
                                        <div className="flex items-center gap-4">
                                            <div className="w-8 h-8 rounded border border-white/20" style={{backgroundColor: t.bg}}></div>
                                            <span className="font-bold text-white">{t.name}</span>
                                        </div>
                                        {ownedThemes.includes(t.id) ? (
                                            <button 
                                                onClick={() => setCurrentTheme(t)}
                                                className={`px-4 py-1 rounded font-bold text-xs ${currentTheme.id===t.id ? 'bg-green-500 text-white' : 'bg-gray-700 text-gray-300'}`}
                                            >
                                                {currentTheme.id===t.id ? 'ACTIVE' : 'APPLY'}
                                            </button>
                                        ) : (
                                            <button onClick={() => buyTheme(t)} className="px-4 py-1 bg-yellow-600 text-white font-bold text-xs rounded hover:bg-yellow-500">
                                                BUY {t.cost}
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <button onClick={() => setGameState('MENU')} className="mt-8 px-10 py-3 bg-white text-black font-bold rounded-full hover:scale-105">BACK</button>
                </div>
            )}
        </div>
    );
};
