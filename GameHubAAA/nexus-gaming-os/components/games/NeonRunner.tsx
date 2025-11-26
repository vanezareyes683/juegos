
import React, { useRef, useEffect, useState } from 'react';

interface Obstacle { x: number; y: number; z: number; type: 'WALL' | 'BARRIER' | 'BEAM'; width: number; height: number; active: boolean; }
interface Character { id: string; name: string; color: string; cost: number; }

interface Props {
    coins: number;
    setCoins: React.Dispatch<React.SetStateAction<number>>;
}

const LANES = [-1, 0, 1]; 
const LANE_WIDTH = 2;
const SPEED = 0.5;

const CHARACTERS: Character[] = [
    { id: 'CYBER', name: 'Cyber Punk', color: '#fff', cost: 0 },
    { id: 'NEON', name: 'Neon Ninja', color: '#f472b6', cost: 200 },
    { id: 'GOLD', name: 'Gold Runner', color: '#facc15', cost: 1000 },
];

export const NeonRunner: React.FC<Props> = ({ coins, setCoins }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'GAMEOVER' | 'SHOP'>('MENU');
    const [score, setScore] = useState(0);
    const [char, setChar] = useState<Character>(CHARACTERS[0]);
    const [ownedChars, setOwnedChars] = useState(['CYBER']);

    const player = useRef({ lane: 1, y: 0, vy: 0, isJumping: false, isSliding: false, z: 0 });
    const obstacles = useRef<Obstacle[]>([]);
    const keys = useRef<Record<string, boolean>>({});
    const reqRef = useRef(0);

    const initGame = () => {
        player.current = { lane: 1, y: 0, vy: 0, isJumping: false, isSliding: false, z: 0 };
        obstacles.current = [];
        setScore(0);
        setGameState('PLAYING');
    };

    const update = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const p = player.current;

        // Input
        if (keys.current['ArrowLeft']) {
             keys.current['ArrowLeft'] = false; // Debounce logic handled by keydown listener usually, but simplified here
             p.lane = Math.max(0, p.lane - 1);
        }
        if (keys.current['ArrowRight']) {
             keys.current['ArrowRight'] = false;
             p.lane = Math.min(2, p.lane + 1);
        }
        if (keys.current['ArrowUp'] && !p.isJumping && !p.isSliding) { 
             p.isJumping = true; p.vy = 0.2; 
             keys.current['ArrowUp'] = false;
        }
        if (keys.current['ArrowDown'] && !p.isJumping && !p.isSliding) { 
             p.isSliding = true; 
             setTimeout(() => p.isSliding = false, 600);
             keys.current['ArrowDown'] = false;
        }

        // Physics
        if (p.isJumping) {
            p.y += p.vy;
            p.vy -= 0.015; 
            if (p.y <= 0) {
                p.y = 0;
                p.isJumping = false;
                p.vy = 0;
            }
        }

        // Spawning
        if (Math.random() < 0.05) {
            const lane = Math.floor(Math.random() * 3);
            const typeRand = Math.random();
            let type: Obstacle['type'] = 'WALL';
            let h = 2;
            let y = 0;
            
            if (typeRand > 0.7) { type = 'BARRIER'; h = 1; } 
            else if (typeRand > 0.85) { type = 'BEAM'; h = 1; y = 1.5; } 

            obstacles.current.push({
                x: LANES[lane] * LANE_WIDTH,
                y: y,
                z: 100, 
                type,
                width: 1.5,
                height: h,
                active: true
            });
        }

        // Obstacles Logic
        for (let i = obstacles.current.length - 1; i >= 0; i--) {
            const o = obstacles.current[i];
            o.z -= SPEED;
            
            if (o.z < 2 && o.z > -1) { 
                if (Math.abs(o.x - (LANES[p.lane] * LANE_WIDTH)) < 0.5) {
                    let hit = false;
                    if (o.type === 'WALL') hit = true;
                    if (o.type === 'BARRIER' && p.y < 1) hit = true; 
                    if (o.type === 'BEAM' && !p.isSliding) hit = true; 
                    
                    if (hit) setGameState('GAMEOVER');
                }
            }
            if (o.z < -5) obstacles.current.splice(i, 1);
        }

        setScore(s => s + 1);
        if (score % 100 === 0) setCoins(c => c + 1);

        draw(ctx, canvas);
        reqRef.current = requestAnimationFrame(update);
    };

    const draw = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const HorizonY = canvas.height / 2;
        const CenterX = canvas.width / 2;

        // Grid Floor
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 2;
        [-1.5, -0.5, 0.5, 1.5].forEach(offset => {
             ctx.beginPath();
             ctx.moveTo(CenterX, HorizonY);
             ctx.lineTo(CenterX + offset * canvas.width, canvas.height);
             ctx.stroke();
        });
        
        const timeOffset = (Date.now() % 500) / 500;
        for(let i=0; i<10; i++) {
            const y = HorizonY + Math.pow((i + timeOffset)/10, 2) * (canvas.height - HorizonY);
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
        }

        // Sort for depth
        obstacles.current.sort((a,b) => b.z - a.z);
        
        obstacles.current.forEach(o => {
             const scale = 10 / (o.z + 0.1);
             const x = CenterX + o.x * scale * 30;
             const y = HorizonY + (5 - o.y) * scale * 10; 
             const w = o.width * scale * 30;
             const h = o.height * scale * 30;
             
             if (o.z > 0) {
                 ctx.fillStyle = o.type === 'WALL' ? '#ef4444' : o.type === 'BARRIER' ? '#facc15' : '#3b82f6';
                 ctx.fillRect(x - w/2, y - h, w, h);
                 // 3D effect side
                 ctx.fillStyle = 'rgba(0,0,0,0.3)';
                 ctx.fillRect(x + w/2, y - h, w*0.2, h);
             }
        });

        // Player
        const p = player.current;
        const px = CenterX + (LANES[p.lane] * LANE_WIDTH) * 30; 
        const py = canvas.height - 50 - (p.y * 50);
        
        ctx.fillStyle = char.color;
        ctx.shadowBlur = 20; ctx.shadowColor = char.color;
        
        if (p.isSliding) {
            ctx.fillRect(px - 20, py + 20, 40, 20); 
        } else {
            ctx.fillRect(px - 20, py - 60, 40, 80); 
        }
        
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.ellipse(px, canvas.height - 20, 30, 10, 0, 0, Math.PI*2); ctx.fill();
        
        // HUD
        ctx.fillStyle = '#fff';
        ctx.font = '30px Arial';
        ctx.fillText(`${score}m`, 20, 40);
    };

    useEffect(() => {
        const kd = (e: KeyboardEvent) => {
            // Capture keys but only process in update loop via flags to prevent repeat delays
            keys.current[e.key] = true;
        };
        const ku = (e: KeyboardEvent) => {
             // Normally we clear flags here, but for "tap" inputs (Left/Right/Jump) we clear inside update
             // For continuous inputs we would clear here.
             // For safety in this specific game logic:
             if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                 // Let update loop handle clearing for distinct taps
             } else {
                 keys.current[e.key] = false;
             }
        };

        window.addEventListener('keydown', kd);
        window.addEventListener('keyup', ku);
        return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
    }, []);

    useEffect(() => {
        if (gameState === 'PLAYING') reqRef.current = requestAnimationFrame(update);
        return () => cancelAnimationFrame(reqRef.current);
    }, [gameState]);

    const buyChar = (c: Character) => {
        if (coins >= c.cost) {
            setCoins(co => co - c.cost);
            setOwnedChars(prev => [...prev, c.id]);
        }
    };

    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-black">
            <div className="absolute top-4 left-4 text-yellow-400 font-bold text-xl z-10">{coins} 🪙</div>
            
            {gameState === 'MENU' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20 animate-in zoom-in">
                    <h1 className="text-7xl font-black text-fuchsia-500 mb-8 italic transform -skew-x-12">NEON RUNNER 3D</h1>
                    <button onClick={initGame} className="px-12 py-4 bg-purple-600 text-white font-black text-2xl rounded-full hover:scale-105 transition-transform shadow-[0_0_30px_#9333ea]">RUN!</button>
                    <button onClick={() => setGameState('SHOP')} className="mt-4 px-8 py-3 bg-gray-800 border border-white/20 text-white font-bold rounded-full hover:bg-gray-700">CHARACTERS</button>
                </div>
            )}

            {gameState === 'SHOP' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 z-20">
                    <h2 className="text-4xl font-bold text-white mb-8">SELECT RUNNER</h2>
                    <div className="flex gap-6">
                        {CHARACTERS.map(c => (
                            <div key={c.id} className={`p-6 rounded-xl border-2 ${char.id===c.id ? 'border-green-500 bg-green-900/20' : 'border-gray-600 bg-gray-800'} flex flex-col items-center cursor-pointer hover:scale-105 transition-transform`}
                                onClick={() => ownedChars.includes(c.id) && setChar(c)}
                            >
                                <div className="w-16 h-32 mb-4 shadow-[0_0_20px]" style={{backgroundColor: c.color, boxShadow: `0 0 20px ${c.color}`}}></div>
                                <h3 className="text-xl font-bold text-white">{c.name}</h3>
                                {ownedChars.includes(c.id) ? (
                                    <span className="text-green-400 font-bold text-sm mt-2">OWNED</span>
                                ) : (
                                    <button onClick={(e) => { e.stopPropagation(); buyChar(c); }} className="mt-2 px-4 py-1 bg-yellow-600 text-white font-bold rounded text-sm">BUY {c.cost}</button>
                                )}
                            </div>
                        ))}
                    </div>
                    <button onClick={() => setGameState('MENU')} className="mt-8 px-8 py-3 bg-white text-black font-bold rounded">BACK</button>
                </div>
            )}

            {gameState === 'GAMEOVER' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/90 z-20 animate-in fade-in">
                    <h1 className="text-6xl font-black text-white mb-4">CRASHED</h1>
                    <p className="text-3xl text-white mb-8">Distance: {score}m</p>
                    <div className="flex gap-4">
                         <button onClick={initGame} className="px-8 py-3 bg-white text-black font-bold rounded hover:scale-105">AGAIN</button>
                         <button onClick={() => setGameState('MENU')} className="px-8 py-3 bg-gray-800 text-white font-bold rounded">MENU</button>
                    </div>
                </div>
            )}

            <canvas ref={canvasRef} width={800} height={600} className="bg-black border-4 border-purple-900 rounded-xl w-full h-full object-contain" />
        </div>
    );
};
