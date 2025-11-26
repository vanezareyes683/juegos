
import React, { useRef, useEffect, useState } from 'react';
import { ConnectivityMenu } from '../ConnectivityMenu';

interface CarConfig {
    color: string;
    neon: string;
    spoiler: 'NONE' | 'STOCK' | 'RACING' | 'CYBER';
    engine: 'V6' | 'V8' | 'FUSION';
    tires: 'STREET' | 'SLICK' | 'DRIFT';
    money: number;
    unlockedTracks: number[]; 
}

const TRACKS = [
    { id: 0, name: 'Neon City', difficulty: 'EASY', reward: 200, bg: '#111827', wall: '#06b6d4', path: [{x: 100, y: 100}, {x: 700, y: 100}, {x: 700, y: 500}, {x: 100, y: 500}] },
    { id: 1, name: 'Cyber Hills', difficulty: 'MEDIUM', reward: 350, bg: '#3f6212', wall: '#fbbf24', path: [{x: 50, y: 50}, {x: 400, y: 50}, {x: 750, y: 200}, {x: 600, y: 550}, {x: 200, y: 400}, {x: 50, y: 200}] },
    { id: 2, name: 'Frozen Tundra', difficulty: 'HARD', reward: 600, bg: '#ecfeff', wall: '#3b82f6', path: [{x: 100, y: 500}, {x: 200, y: 100}, {x: 400, y: 400}, {x: 600, y: 100}, {x: 750, y: 500}] },
    { id: 3, name: 'The Void', difficulty: 'EXTREME', reward: 1000, bg: '#000000', wall: '#a855f7', path: [{x: 50, y: 50}, {x: 750, y: 50}, {x: 750, y: 550}, {x: 400, y: 300}, {x: 50, y: 550}] }
];

export const NeonDrift: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [view, setView] = useState<'MENU' | 'GARAGE' | 'CAREER' | 'LOBBY' | 'RACE' | 'RESULT'>('MENU');
    const [car, setCar] = useState<CarConfig>({
        color: '#10b981', neon: '#10b981', spoiler: 'NONE', engine: 'V6', tires: 'STREET', money: 1500, unlockedTracks: [0]
    });
    const [selectedTrackId, setSelectedTrackId] = useState(0);
    const [raceResult, setRaceResult] = useState<'WIN'|'LOSE'>('LOSE');
    
    const phys = useRef({ x: 150, y: 150, speed: 0, angle: 0, drift: 0 });
    const aiCars = useRef<{x:number, y:number, angle:number, speed:number, wp:number, color: string}[]>([]);
    const keys = useRef<Record<string, boolean>>({});
    const reqRef = useRef(0);

    const startRace = () => {
        const t = TRACKS[selectedTrackId];
        phys.current = { x: t.path[0].x, y: t.path[0].y + 20, speed: 0, angle: 0, drift: 0 };
        
        const aiCount = t.difficulty === 'EASY' ? 1 : t.difficulty === 'MEDIUM' ? 2 : 3;
        aiCars.current = Array.from({length: aiCount}).map((_, i) => ({
            x: t.path[0].x - 30 * (i+1), 
            y: t.path[0].y - 20, 
            angle: 0, speed: 0, wp: 1,
            color: i===0 ? '#ef4444' : i===1 ? '#facc15' : '#a855f7'
        }));
        
        setView('RACE');
    };

    const unlockNextTrack = () => {
        const nextId = selectedTrackId + 1;
        if (nextId < TRACKS.length && !car.unlockedTracks.includes(nextId)) {
            setCar(prev => ({...prev, unlockedTracks: [...prev.unlockedTracks, nextId]}));
        }
        // Reward
        setCar(prev => ({...prev, money: prev.money + TRACKS[selectedTrackId].reward}));
    };

    const update = () => {
        if (view !== 'RACE') return;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const track = TRACKS[selectedTrackId];

        // Engine Logic
        let maxSpeed = 8;
        let grip = 0.96;
        
        if (car.engine === 'V8') maxSpeed = 12;
        if (car.engine === 'FUSION') maxSpeed = 16;
        
        if (car.tires === 'SLICK') grip = 0.98;
        if (car.tires === 'DRIFT') grip = 0.94; // Slide more

        const accel = 0.2;
        const turnSpeed = car.tires === 'DRIFT' ? 0.08 : 0.06;

        // Physics
        if (keys.current['ArrowUp'] || keys.current[' ']) phys.current.speed = Math.min(phys.current.speed + accel, maxSpeed);
        if (keys.current['ArrowDown']) phys.current.speed *= 0.9;
        if (keys.current['ArrowLeft']) phys.current.angle -= turnSpeed;
        if (keys.current['ArrowRight']) phys.current.angle += turnSpeed;

        phys.current.speed *= grip;
        
        // Surface Physics
        if (selectedTrackId === 2) phys.current.speed *= 1.01; // Ice slide

        phys.current.x += Math.cos(phys.current.angle) * phys.current.speed;
        phys.current.y += Math.sin(phys.current.angle) * phys.current.speed;

        // AI Logic
        aiCars.current.forEach((ai, i) => {
            const target = track.path[ai.wp];
            const angle = Math.atan2(target.y - ai.y, target.x - ai.x);
            const diff = angle - ai.angle;
            ai.angle += diff * 0.1;
            let baseSpeed = 5 + (selectedTrackId * 1.5) + (i * 0.5); // AI faster on hard tracks
            ai.speed = Math.min(ai.speed + 0.1, baseSpeed); 
            ai.x += Math.cos(ai.angle) * ai.speed;
            ai.y += Math.sin(ai.angle) * ai.speed;
            
            if (Math.hypot(ai.x - target.x, ai.y - target.y) < 80) {
                ai.wp = (ai.wp + 1) % track.path.length;
                // Bot finish
                if (ai.wp === 0 && aiCars.current.length > 0) { 
                    setRaceResult('LOSE'); setView('RESULT'); 
                }
            }
        });
        
        // Player Finish Logic (Simplified: Reach start point again)
        const finishLine = track.path[0];
        // We need lap logic, but for arcade: win if you pass AI.
        // For now, just check distance to finish point if speed is high enough
        if (Math.hypot(phys.current.x - finishLine.x, phys.current.y - finishLine.y) < 100 && phys.current.speed > 2) {
             // Need a checkpoint system for real laps, here assume 1 lap wins if no bot finished
             setRaceResult('WIN'); 
             unlockNextTrack();
             setView('RESULT');
        }

        draw(ctx, track);
        reqRef.current = requestAnimationFrame(update);
    };

    const draw = (ctx: CanvasRenderingContext2D, track: any) => {
        ctx.fillStyle = track.bg;
        ctx.fillRect(0,0,800,600);

        // Parallax Stars/Grid
        ctx.save();
        const pX = phys.current.x * 0.5 % 100;
        const pY = phys.current.y * 0.5 % 100;
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 1;
        for(let i=0; i<900; i+=50) {
            ctx.beginPath(); ctx.moveTo(i-pX, 0); ctx.lineTo(i-pX, 600); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, i-pY); ctx.lineTo(800, i-pY); ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        // Track
        ctx.strokeStyle = track.color === '#f0f9ff' ? '#e0f2fe' : '#333';
        ctx.lineWidth = 120;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        track.path.forEach((p: any, i: number) => i===0 ? ctx.moveTo(p.x,p.y) : ctx.lineTo(p.x,p.y));
        ctx.closePath();
        ctx.stroke();
        
        ctx.strokeStyle = track.wall;
        ctx.lineWidth = 130;
        ctx.stroke();
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 110;
        ctx.stroke();

        // Cars
        const drawCar = (x:number, y:number, a:number, c:string) => {
            ctx.save();
            ctx.translate(x,y);
            ctx.rotate(a);
            ctx.fillStyle = c;
            ctx.shadowColor = c; ctx.shadowBlur = 10;
            ctx.fillRect(-10,-5,20,10);
            ctx.fillStyle = '#fff';
            ctx.fillRect(8,-4,2,2); ctx.fillRect(8,2,2,2);
            
            if (car.spoiler === 'RACING') { ctx.fillStyle='#000'; ctx.fillRect(-12, -6, 4, 12); }
            ctx.shadowBlur = 0;
            ctx.restore();
        }

        aiCars.current.forEach(ai => drawCar(ai.x, ai.y, ai.angle, ai.color));
        drawCar(phys.current.x, phys.current.y, phys.current.angle, car.color);

        ctx.restore();
    };

    useEffect(() => {
        const kd = (e: KeyboardEvent) => keys.current[e.key] = true;
        const ku = (e: KeyboardEvent) => keys.current[e.key] = false;
        window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
        if (view === 'RACE') reqRef.current = requestAnimationFrame(update);
        return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); cancelAnimationFrame(reqRef.current); }
    }, [view]);

    return (
        <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center">
            {view === 'MENU' && (
                <div className="text-center animate-in zoom-in">
                    <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-500 italic transform -skew-x-12 mb-6">NEON DRIFT GT</h1>
                    <div className="grid grid-cols-2 gap-4 w-96">
                        <button onClick={() => setView('CAREER')} className="py-4 bg-green-600 text-white font-bold text-xl rounded hover:scale-105">CAREER</button>
                        <button onClick={() => setView('LOBBY')} className="py-4 bg-blue-600 text-white font-bold text-xl rounded hover:scale-105">MULTIPLAYER</button>
                        <button onClick={() => setView('GARAGE')} className="py-4 bg-gray-800 text-white font-bold text-xl rounded hover:scale-105 col-span-2">GARAGE</button>
                    </div>
                </div>
            )}

            {view === 'CAREER' && (
                <div className="w-full h-full p-8 flex flex-col">
                    <div className="flex justify-between mb-8">
                        <h2 className="text-4xl text-white font-black italic">SELECT TRACK</h2>
                        <div className="text-yellow-400 font-bold text-xl">{car.money} $</div>
                        <button onClick={() => setView('MENU')} className="text-gray-400">BACK</button>
                    </div>
                    <div className="grid grid-cols-4 gap-6">
                        {TRACKS.map((t) => {
                            const locked = !car.unlockedTracks.includes(t.id);
                            return (
                                <div key={t.id} onClick={() => { if (!locked) { setSelectedTrackId(t.id); startRace(); } }} 
                                    className={`aspect-video bg-slate-800 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer transition-all hover:scale-105 relative overflow-hidden ${!locked ? 'border-green-500' : 'border-gray-700 opacity-50'}`}>
                                    {locked && <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-20"><span className="text-4xl">🔒</span></div>}
                                    <h3 className="text-xl font-black text-white z-10">{t.name}</h3>
                                    <span className="absolute bottom-2 right-2 text-[10px] bg-black px-2 rounded text-white">{t.difficulty}</span>
                                    <div className="absolute inset-0 opacity-30" style={{backgroundColor: t.wall}}></div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}

            {view === 'LOBBY' && <ConnectivityMenu onBack={() => setView('MENU')} onConnect={() => startRace()} />}
            {view === 'RACE' && <canvas ref={canvasRef} width={800} height={600} className="bg-black border-4 border-green-600 rounded-xl" />}
            {view === 'RESULT' && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20">
                    <h1 className={`text-8xl font-black italic mb-4 ${raceResult==='WIN'?'text-green-500':'text-red-600'}`}>{raceResult}</h1>
                    {raceResult==='WIN' && <div className="text-yellow-400 font-bold text-xl mb-4">Reward: ${TRACKS[selectedTrackId].reward}</div>}
                    <button onClick={() => setView('MENU')} className="px-10 py-4 bg-white text-black font-bold text-2xl rounded">CONTINUE</button>
                </div>
            )}
            
            {view === 'GARAGE' && (
                <div className="w-full h-full p-8 flex flex-col items-center overflow-y-auto">
                    <h2 className="text-4xl text-white font-bold mb-8">TUNING SHOP (${car.money})</h2>
                    <div className="grid grid-cols-3 gap-8 w-full max-w-4xl">
                        <div className="bg-slate-800 p-4 rounded border border-white/10">
                            <h3 className="text-white font-bold mb-4">ENGINE</h3>
                            {['V6', 'V8', 'FUSION'].map(e => (
                                <button key={e} onClick={() => setCar(c => ({...c, engine: e as any}))} className={`w-full mb-2 py-2 rounded ${car.engine===e?'bg-green-600':'bg-gray-700'}`}>{e}</button>
                            ))}
                        </div>
                        <div className="bg-slate-800 p-4 rounded border border-white/10">
                            <h3 className="text-white font-bold mb-4">TIRES</h3>
                            {['STREET', 'SLICK', 'DRIFT'].map(t => (
                                <button key={t} onClick={() => setCar(c => ({...c, tires: t as any}))} className={`w-full mb-2 py-2 rounded ${car.tires===t?'bg-green-600':'bg-gray-700'}`}>{t}</button>
                            ))}
                        </div>
                    </div>
                    <button onClick={() => setView('MENU')} className="mt-8 px-8 py-3 bg-white text-black font-bold rounded">EXIT</button>
                </div>
            )}
        </div>
    );
};
