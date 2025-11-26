
import React, { useRef, useEffect, useState } from 'react';
import { ConnectivityMenu } from '../ConnectivityMenu';

// --- TYPES ---
interface Player {
    id: string;
    name: string;
    color: string;
    hat: string;
    x: number;
    y: number;
    role: 'CREWMATE' | 'IMPOSTOR';
    isDead: boolean;
    isBot: boolean;
    vote?: string; // ID of voted player
}

interface Task {
    id: string;
    type: 'WIRES' | 'DOWNLOAD' | 'TRASH';
    x: number;
    y: number;
    completed: boolean;
}

// Simple Map Data (Walls)
const MAP_WALLS = [
    {x: 0, y: 0, w: 800, h: 50}, // Top
    {x: 0, y: 550, w: 800, h: 50}, // Bottom
    {x: 0, y: 0, w: 50, h: 600}, // Left
    {x: 750, y: 0, w: 50, h: 600}, // Right
    // Cafeteria
    {x: 300, y: 200, w: 200, h: 20},
    {x: 300, y: 350, w: 200, h: 20},
    // Engines
    {x: 150, y: 100, w: 20, h: 400},
];

const HATS = ['NONE', 'HELMET', 'CROWN', 'VIKING', 'FLOWER'];
const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#ec4899', '#06b6d4'];

export const AmongSus: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [view, setView] = useState<'MENU' | 'LOBBY_SETUP' | 'GAME' | 'MEETING' | 'TASK' | 'WIN_CREW' | 'WIN_IMP'>('MENU');
    const [players, setPlayers] = useState<Player[]>([]);
    const [myId, setMyId] = useState('p1');
    const [activeTask, setActiveTask] = useState<Task | null>(null);
    const [chatLog, setChatLog] = useState<{name:string, msg:string}[]>([]);
    
    // Game State
    const [killCooldown, setKillCooldown] = useState(0);
    const [taskProgress, setTaskProgress] = useState(0);
    const tasks = useRef<Task[]>([]);
    const keys = useRef<Record<string, boolean>>({});
    const gameLoopRef = useRef(0);

    // --- INITIALIZATION ---
    const joinLobby = (mode: 'HOST' | 'JOIN', names: string[]) => {
        const newPlayers: Player[] = names.map((name, i) => ({
            id: `p${i+1}`,
            name,
            color: COLORS[i % COLORS.length],
            hat: 'NONE',
            x: 400 + (Math.random()-0.5)*100,
            y: 300 + (Math.random()-0.5)*100,
            role: 'CREWMATE', // Set later
            isDead: false,
            isBot: i > 0, // Assuming p1 is user
        }));
        setPlayers(newPlayers);
        setMyId(newPlayers[0].id);
        setView('GAME');
        startGame(newPlayers);
    };

    const startGame = (currentPlayers: Player[]) => {
        // Assign Roles
        const impIdx = Math.floor(Math.random() * currentPlayers.length);
        const pWithRoles = currentPlayers.map((p, i) => ({
            ...p,
            role: (i === impIdx ? 'IMPOSTOR' : 'CREWMATE') as 'IMPOSTOR' | 'CREWMATE'
        }));
        setPlayers(pWithRoles);

        // Generate Tasks
        tasks.current = [
            {id: 't1', type: 'WIRES', x: 100, y: 100, completed: false},
            {id: 't2', type: 'DOWNLOAD', x: 700, y: 100, completed: false},
            {id: 't3', type: 'TRASH', x: 700, y: 500, completed: false},
            {id: 't4', type: 'WIRES', x: 100, y: 500, completed: false},
        ];
        setTaskProgress(0);
        setKillCooldown(10);
        
        requestAnimationFrame(gameLoop);
    };

    // --- GAME LOOP ---
    const gameLoop = () => {
        if (view !== 'GAME') {
            if (view === 'MEETING') {
                 // Keep simple background render? Or stop loop
            }
            return;
        }

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // 1. UPDATE STATE
        updatePlayer();
        updateBots();
        
        // Kill Cooldown
        if (killCooldown > 0) setKillCooldown(c => Math.max(0, c - 0.016));

        // 2. RENDER
        // BG
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Map
        ctx.fillStyle = '#374151';
        MAP_WALLS.forEach(w => {
            ctx.fillRect(w.x, w.y, w.w, w.h);
            ctx.strokeStyle = '#111';
            ctx.strokeRect(w.x, w.y, w.w, w.h);
        });

        // Tasks
        tasks.current.forEach(t => {
            if (t.completed) return;
            ctx.fillStyle = '#facc15';
            ctx.shadowBlur = 10; ctx.shadowColor = '#facc15';
            ctx.fillRect(t.x-10, t.y-10, 20, 20);
            ctx.shadowBlur = 0;
        });

        // Vents
        const vents = [{x: 200, y: 200}, {x: 600, y: 400}];
        ctx.fillStyle = '#333';
        vents.forEach(v => {
            ctx.beginPath(); ctx.arc(v.x, v.y, 15, 0, Math.PI*2); ctx.fill();
            ctx.strokeStyle = '#666'; ctx.lineWidth = 3; ctx.stroke();
        });

        // Players
        // Render dead bodies
        players.filter(p => p.isDead).forEach(p => drawPlayer(ctx, p));
        // Render living
        players.filter(p => !p.isDead).forEach(p => drawPlayer(ctx, p));

        // Lighting (Vision)
        // Fog of war
        const me = players.find(p => p.id === myId);
        if (me && !me.isDead) {
            const grad = ctx.createRadialGradient(me.x, me.y, 100, me.x, me.y, 800);
            grad.addColorStop(0, 'rgba(0,0,0,0)');
            grad.addColorStop(1, 'rgba(0,0,0,0.8)');
            ctx.fillStyle = grad;
            ctx.fillRect(0,0,canvas.width, canvas.height);
        }

        gameLoopRef.current = requestAnimationFrame(gameLoop);
    };

    const updatePlayer = () => {
        const meIdx = players.findIndex(p => p.id === myId);
        if (meIdx === -1) return;
        const me = players[meIdx];
        if (me.isDead) return;

        let vx = 0, vy = 0;
        const speed = 3;
        if (keys.current['ArrowUp'] || keys.current['w']) vy = -speed;
        if (keys.current['ArrowDown'] || keys.current['s']) vy = speed;
        if (keys.current['ArrowLeft'] || keys.current['a']) vx = -speed;
        if (keys.current['ArrowRight'] || keys.current['d']) vx = speed;

        // Wall Collision
        let nextX = me.x + vx;
        let nextY = me.y + vy;
        
        let collides = false;
        for (const w of MAP_WALLS) {
            if (nextX > w.x - 10 && nextX < w.x + w.w + 10 && nextY > w.y - 10 && nextY < w.y + w.h + 10) {
                collides = true; break;
            }
        }
        
        if (!collides) {
            const newPlayers = [...players];
            newPlayers[meIdx] = { ...me, x: nextX, y: nextY };
            setPlayers(newPlayers);
        }
    };

    const updateBots = () => {
        // Simplified Bot AI: Wander randomly
        setPlayers(prev => prev.map(p => {
            if (p.id === myId || p.isDead) return p;
            
            // Random move
            let dx = (Math.random() - 0.5) * 2;
            let dy = (Math.random() - 0.5) * 2;
            
            // Wall check simplified: bounce if hitting canvas edge
            let nextX = p.x + dx;
            let nextY = p.y + dy;
            if (nextX < 50 || nextX > 750) dx *= -1;
            if (nextY < 50 || nextY > 550) dy *= -1;

            return { ...p, x: p.x + dx, y: p.y + dy };
        }));
    };

    const drawPlayer = (ctx: CanvasRenderingContext2D, p: Player) => {
        if (p.isDead) {
            // Body
            ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, 15, 10, 0, 0, Math.PI*2); ctx.fill(); // Bottom half
            ctx.fillStyle = '#991b1b'; // Bone
            ctx.fillRect(p.x-2, p.y, 4, 10);
            return;
        }

        // Legs
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.roundRect(p.x - 10, p.y + 5, 8, 15, 4);
        ctx.roundRect(p.x + 2, p.y + 5, 8, 15, 4);
        ctx.fill();

        // Body
        ctx.beginPath();
        ctx.roundRect(p.x - 12, p.y - 15, 24, 30, 10);
        ctx.fill();

        // Visor
        ctx.fillStyle = '#9ca3af';
        ctx.beginPath();
        ctx.roundRect(p.x + 2, p.y - 12, 14, 10, 5);
        ctx.fill();
        
        // Name
        ctx.fillStyle = '#fff';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(p.name, p.x, p.y - 25);
        if (p.role === 'IMPOSTOR' && players.find(pl => pl.id === myId)?.role === 'IMPOSTOR') {
            ctx.fillStyle = 'red';
            ctx.fillText(p.name, p.x, p.y - 25);
        }
    };

    // --- ACTIONS ---
    const handleAction = () => {
        const me = players.find(p => p.id === myId);
        if (!me || me.isDead) return;

        if (me.role === 'CREWMATE') {
            // USE / REPORT
            // Check bodies
            const body = players.find(p => p.isDead && Math.hypot(p.x - me.x, p.y - me.y) < 50);
            if (body) {
                callMeeting();
                return;
            }

            // Check Tasks
            const task = tasks.current.find(t => !t.completed && Math.hypot(t.x - me.x, t.y - me.y) < 40);
            if (task) {
                setActiveTask(task);
                setView('TASK');
            }
        } else {
            // KILL
            if (killCooldown > 0) return;
            const target = players.find(p => !p.isDead && p.id !== myId && Math.hypot(p.x - me.x, p.y - me.y) < 40);
            if (target) {
                // Kill
                setPlayers(prev => prev.map(p => p.id === target.id ? { ...p, isDead: true } : p));
                setKillCooldown(20);
                // Check win
                checkWinCondition();
            }
        }
    };

    const completeTask = () => {
        if (!activeTask) return;
        tasks.current = tasks.current.map(t => t.id === activeTask.id ? { ...t, completed: true } : t);
        setTaskProgress(prev => prev + (100 / tasks.current.length));
        setActiveTask(null);
        setView('GAME');
        checkWinCondition();
        requestAnimationFrame(gameLoop);
    };

    const callMeeting = () => {
        setView('MEETING');
        setChatLog([{name: 'System', msg: 'Dead body reported!'}]);
        // Bots vote randomly
        setTimeout(() => {
             setPlayers(prev => prev.map(p => {
                 if (p.isDead) return p;
                 // Vote random alive player
                 const alive = prev.filter(pl => !pl.isDead);
                 const target = alive[Math.floor(Math.random() * alive.length)];
                 return { ...p, vote: target.id };
             }));
             // Tally logic would go here after timer
        }, 3000);
    };

    const checkWinCondition = () => {
        const impostors = players.filter(p => p.role === 'IMPOSTOR' && !p.isDead).length;
        const crew = players.filter(p => p.role === 'CREWMATE' && !p.isDead).length;
        
        if (impostors === 0) setView('WIN_CREW');
        else if (impostors >= crew) setView('WIN_IMP');
        else if (taskProgress >= 100) setView('WIN_CREW');
    };

    // --- INPUT ---
    useEffect(() => {
        const kd = (e: KeyboardEvent) => {
            keys.current[e.key] = true;
            if (e.key === ' ') handleAction();
        };
        const ku = (e: KeyboardEvent) => keys.current[e.key] = false;
        window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
        return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); }
    }, [view, players]); // Re-bind for state access

    return (
        <div className="w-full h-full bg-black flex flex-col items-center justify-center font-sans">
            {view === 'MENU' && (
                <div className="text-center animate-in zoom-in">
                    <h1 className="text-6xl font-black text-white mb-4 italic tracking-tighter">SPACE TRAITORS</h1>
                    <div className="space-y-4">
                        <button onClick={() => setView('LOBBY_SETUP')} className="px-8 py-4 bg-blue-600 text-white font-bold rounded-xl text-xl w-64 shadow-lg hover:scale-105 transition-transform">
                            FIND GAME
                        </button>
                        <button className="px-8 py-4 bg-gray-800 text-white font-bold rounded-xl text-xl w-64 border border-white/10">
                            CUSTOMIZE
                        </button>
                    </div>
                </div>
            )}

            {view === 'LOBBY_SETUP' && (
                <ConnectivityMenu onBack={() => setView('MENU')} onConnect={(mode, names) => joinLobby(mode, names)} />
            )}

            {view === 'GAME' && (
                <div className="relative w-full h-full flex items-center justify-center">
                    {/* HUD */}
                    <div className="absolute top-4 left-4 right-4 z-10 flex justify-between items-start">
                        <div className="w-1/3">
                            <div className="text-white font-bold text-xs mb-1">TOTAL TASKS</div>
                            <div className="w-full h-4 bg-gray-700 rounded-full overflow-hidden border border-white/20">
                                <div className="h-full bg-green-500 transition-all" style={{width: `${taskProgress}%`}}></div>
                            </div>
                        </div>
                        <div className="text-white font-black text-2xl drop-shadow-md">
                            {players.find(p=>p.id===myId)?.role === 'IMPOSTOR' ? <span className="text-red-500">IMPOSTOR</span> : <span className="text-cyan-400">CREWMATE</span>}
                        </div>
                    </div>

                    <canvas ref={canvasRef} width={800} height={600} className="bg-gray-800 border-4 border-gray-700 rounded-xl" />
                    
                    {/* Action Button */}
                    <div className="absolute bottom-8 right-8 flex flex-col items-center gap-2">
                         {players.find(p=>p.id===myId)?.role === 'IMPOSTOR' && (
                             <div className={`w-20 h-20 rounded-full flex items-center justify-center font-black text-white border-4 ${killCooldown > 0 ? 'bg-gray-500 border-gray-600' : 'bg-red-600 border-red-800 animate-pulse'}`}>
                                 {killCooldown > 0 ? Math.ceil(killCooldown) : 'KILL'}
                             </div>
                         )}
                         <button onClick={handleAction} className="w-24 h-24 bg-white/10 backdrop-blur rounded-full border-4 border-white text-white font-bold active:bg-white/30">
                             USE / REPORT
                         </button>
                    </div>
                </div>
            )}

            {view === 'TASK' && (
                <div className="absolute inset-0 bg-black/90 flex items-center justify-center z-50">
                    <div className="bg-gray-300 p-8 rounded-xl w-[500px] h-[400px] border-8 border-gray-500 relative">
                        <button onClick={() => { setView('GAME'); requestAnimationFrame(gameLoop); }} className="absolute top-2 right-2 text-red-600 font-black text-2xl">X</button>
                        <h2 className="text-2xl font-bold text-gray-800 mb-4 text-center">{activeTask?.type}</h2>
                        
                        {activeTask?.type === 'DOWNLOAD' && (
                            <div className="h-full flex flex-col items-center justify-center">
                                <div className="w-64 h-64 border-4 border-blue-500 rounded-full flex items-center justify-center relative overflow-hidden cursor-pointer" onClick={completeTask}>
                                    <div className="absolute inset-0 bg-blue-500 opacity-20 animate-pulse"></div>
                                    <span className="text-blue-800 font-black text-xl">CLICK TO DOWNLOAD</span>
                                </div>
                            </div>
                        )}
                         {activeTask?.type === 'TRASH' && (
                            <div className="h-full flex flex-col items-center justify-center">
                                <div className="w-32 h-48 bg-gray-500 border-b-8 border-gray-700 relative cursor-pointer hover:translate-y-10 transition-transform duration-1000" onClick={completeTask}>
                                    <div className="absolute -top-2 w-full h-2 bg-black/20"></div>
                                    <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-4xl">💎</span>
                                </div>
                                <p className="mt-4 font-bold text-gray-600">PULL DOWN</p>
                            </div>
                        )}
                         {activeTask?.type === 'WIRES' && (
                            <div className="flex justify-between items-center h-full px-10">
                                <div className="flex flex-col gap-4">
                                    {['red','blue','yellow','pink'].map(c => <div key={c} className="w-8 h-8" style={{backgroundColor: c}}></div>)}
                                </div>
                                <button onClick={completeTask} className="bg-green-500 text-white px-6 py-2 rounded font-bold">CONNECT ALL</button>
                                <div className="flex flex-col gap-4">
                                    {['blue','red','pink','yellow'].map(c => <div key={c} className="w-8 h-8" style={{backgroundColor: c}}></div>)}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {view === 'MEETING' && (
                <div className="absolute inset-0 bg-slate-800 p-8 flex flex-col z-50">
                    <h2 className="text-4xl text-red-600 font-black text-center mb-8 uppercase italic animate-pulse">EMERGENCY MEETING</h2>
                    <div className="grid grid-cols-3 gap-4 flex-1">
                        {players.map(p => (
                            <div key={p.id} className={`bg-slate-700 p-4 rounded-xl border-2 ${p.isDead ? 'border-red-900 opacity-50' : 'border-slate-500'} flex items-center gap-4 relative`}>
                                {p.vote && <div className="absolute top-2 right-2 bg-red-500 text-xs font-bold px-2 py-1 rounded">VOTED</div>}
                                <div className="w-12 h-12 rounded-full" style={{backgroundColor: p.color}}></div>
                                <span className="text-white font-bold">{p.name}</span>
                            </div>
                        ))}
                    </div>
                    <div className="h-32 bg-black/50 mt-4 rounded p-4 overflow-y-auto border border-white/10">
                        {chatLog.map((c,i) => <div key={i} className="text-sm text-gray-300"><span className="font-bold text-white">{c.name}:</span> {c.msg}</div>)}
                    </div>
                    <button onClick={() => { setView('GAME'); setPlayers(p => p.map(x => ({...x, vote: undefined}))); requestAnimationFrame(gameLoop); }} className="mt-4 self-end px-6 py-2 bg-blue-600 text-white font-bold rounded">SKIP VOTE</button>
                </div>
            )}

            {(view === 'WIN_CREW' || view === 'WIN_IMP') && (
                <div className="absolute inset-0 bg-black flex flex-col items-center justify-center z-50 animate-in zoom-in">
                    <h1 className={`text-8xl font-black mb-4 ${view==='WIN_CREW'?'text-cyan-400':'text-red-600'}`}>
                        {view === 'WIN_CREW' ? 'VICTORY' : 'DEFEAT'}
                    </h1>
                    <p className="text-2xl text-white mb-8">{view==='WIN_CREW' ? 'Crewmates Win' : 'Impostor Wins'}</p>
                    <button onClick={() => setView('MENU')} className="px-8 py-3 bg-white text-black font-bold rounded-xl">PLAY AGAIN</button>
                </div>
            )}
        </div>
    );
};
