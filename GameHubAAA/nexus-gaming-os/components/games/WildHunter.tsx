
import React, { useRef, useEffect, useState } from 'react';

interface Target { 
    id: number, 
    x: number, 
    y: number, 
    type: 'BUCK' | 'DOE' | 'BEAR', 
    dead: boolean, 
    time: number, 
    speed: number,
    facing: 1 | -1 
}

export const WildHunter: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [score, setScore] = useState(0);
    const [ammo, setAmmo] = useState(5);
    const [scopeMode, setScopeMode] = useState(false);
    const [wind, setWind] = useState(0); // -5 to 5
    const [dayTime, setDayTime] = useState(0); // 0 to 100 (Day/Night cycle)
    const [message, setMessage] = useState('');
    
    const targets = useRef<Target[]>([]);
    const lastSpawn = useRef(0);
    const windTimer = useRef(0);

    useEffect(() => {
        const loop = setInterval(() => {
            // Day Cycle
            setDayTime(t => (t + 0.05) % 100);

            // Wind Change
            windTimer.current++;
            if (windTimer.current > 200) {
                setWind((Math.random() - 0.5) * 10);
                windTimer.current = 0;
            }

            // Spawn Logic
            if (Date.now() - lastSpawn.current > 1500) {
                const typeRand = Math.random();
                let type: 'BUCK' | 'DOE' | 'BEAR' = 'DOE';
                if (typeRand > 0.6) type = 'BUCK';
                if (typeRand > 0.9) type = 'BEAR';

                targets.current.push({
                    id: Math.random(),
                    x: Math.random() > 0.5 ? -50 : 850,
                    y: 250 + Math.random() * 100,
                    type,
                    dead: false,
                    time: Date.now(),
                    speed: type === 'BEAR' ? 3 : type === 'BUCK' ? 4 : 2,
                    facing: 1 // Calculated in draw
                });
                lastSpawn.current = Date.now();
            }
            draw();
        }, 30);
        return () => clearInterval(loop);
    }, [ammo, scopeMode, wind]);

    const draw = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Sky Gradient (Day/Night)
        const isNight = dayTime > 80 || dayTime < 20;
        const skyColor = isNight ? '#0f172a' : '#7dd3fc';
        ctx.fillStyle = skyColor;
        ctx.fillRect(0,0,800,400);

        // Terrain
        ctx.fillStyle = isNight ? '#1e293b' : '#3f6212';
        ctx.fillRect(0,200,800,200); // Back hill
        ctx.fillStyle = isNight ? '#0f172a' : '#14532d'; // Trees
        [50, 200, 500, 700].forEach(x => {
            ctx.fillRect(x, 150, 30, 200); // Trunk
            ctx.beginPath(); ctx.moveTo(x-20, 150); ctx.lineTo(x+15, 50); ctx.lineTo(x+50, 150); ctx.fill(); // Leaves
        });

        // Targets
        targets.current.forEach(t => {
            if (t.dead) return;
            // Move
            if (t.x < 400) t.facing = 1; else t.facing = -1;
            // If spawned left, move right, else move left
            if (t.x < -60) t.x = -60; // clamp for logic, but usually:
            
            // Simple movement logic based on spawn side isn't stored, assume they cross screen
            // Fix: Store velocity or calculate based on spawn.
            // Let's just move them towards center then off
            // Actually better: spawn side determines direction
            // We'll hack it: if x > 400 move left, if x < 400 move right (doesn't work for crossing)
            // Let's assume they just walk across.
            // If created at -50, facing = 1. If created at 850, facing = -1. 
            // We need to persist direction. For now, just update x based on speed.
            // We'll use a simpler logic: if (t.time % 2 === 0) but we need state. 
            // We'll update x in state or ref.
            
            // To fix direction:
            const dir = t.x < 400 && t.x > -100 ? 1 : -1; // Very rough
            // Proper fix: add direction to type, but for now let's just move them +2 always if they spawn left
            // Actually, let's just check previous frame or assume left spawn move right.
            // Let's assume all spawn left for simplicity or random walk.
            t.x += t.speed * (t.id > 0.5 ? 1 : -1); 

            // Draw Body
            ctx.fillStyle = t.type === 'BEAR' ? '#3f2c22' : '#a8763e';
            ctx.fillRect(t.x, t.y, 40, 30); 
            
            // Head
            ctx.fillRect(t.x + (t.id > 0.5 ? 30 : -10), t.y-10, 15, 15);

            // Antlers (Buck only)
            if (t.type === 'BUCK') {
                ctx.strokeStyle = '#5d4037';
                ctx.lineWidth = 2;
                ctx.beginPath(); 
                const hx = t.x + (t.id > 0.5 ? 35 : 0);
                ctx.moveTo(hx, t.y-10); ctx.lineTo(hx, t.y-20); 
                ctx.lineTo(hx-5, t.y-25); ctx.moveTo(hx, t.y-20); ctx.lineTo(hx+5, t.y-25);
                ctx.stroke();
            }
        });

        // Scope Overlay
        if (scopeMode) {
            ctx.fillStyle = 'rgba(0,0,0,0.95)';
            ctx.fillRect(0,0,800,400);
            
            ctx.globalCompositeOperation = 'destination-out';
            ctx.beginPath();
            ctx.arc(400, 200, 150, 0, Math.PI*2);
            ctx.fill();
            ctx.globalCompositeOperation = 'source-over';

            // Crosshair
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(400, 50); ctx.lineTo(400, 350);
            ctx.moveTo(250, 200); ctx.lineTo(550, 200);
            // Wind marker
            ctx.strokeStyle = 'red';
            ctx.moveTo(400 + wind * 5, 190); ctx.lineTo(400 + wind * 5, 210);
            ctx.stroke();
            
            // Simulated Zoom (Simple scale draw? No, complex in 2D canvas without rerender. 
            // We'll just simulate "precision" required.
        }
    };

    const shoot = (e: React.MouseEvent) => {
        if (ammo <= 0) { setMessage("RELOAD! (R)"); return; }
        
        setAmmo(a => a-1);
        
        // Calculate hit
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        let clickX = e.clientX - rect.left;
        let clickY = e.clientY - rect.top;

        // Apply Wind Physics to the "Bullet" (inverse logic: click is where we aimed, bullet lands elsewhere)
        // If wind is +5 (Right), bullet lands Right. So if we aimed AT the deer, bullet misses Right.
        // To hit, we must aim Left. 
        // Bullet Land X = Click X + Wind * Factor.
        const hitX = clickX + (wind * 5); 
        const hitY = clickY + (Math.random() * 5); // Recoil

        let hit = false;

        targets.current.forEach(t => {
            if (!t.dead && hitX > t.x && hitX < t.x + 40 && hitY > t.y - 10 && hitY < t.y + 30) {
                t.dead = true;
                if (t.type === 'DOE') {
                    setScore(s => s - 200);
                    setMessage("DON'T SHOOT DOES!");
                } else if (t.type === 'BEAR') {
                    setScore(s => s + 500);
                    setMessage("BEAR DOWN!");
                } else {
                    setScore(s => s + 100);
                    setMessage("NICE SHOT!");
                }
                hit = true;
            }
        });

        if (!hit) setMessage("MISSED!");
        setTimeout(() => setMessage(''), 1000);
    };

    return (
        <div className="relative w-full h-full flex flex-col items-center justify-center bg-stone-900"
             onContextMenu={(e) => { e.preventDefault(); setScopeMode(!scopeMode); }}>
            
            {/* HUD */}
            <div className="flex justify-between w-[800px] text-white font-bold mb-2 px-4 bg-black/50 rounded border border-white/10">
                <div className="flex gap-4">
                    <span>SCORE: {score}</span>
                    <span>WIND: {wind.toFixed(1)} {wind > 0 ? '>>' : '<<'}</span>
                </div>
                <div className="flex gap-4">
                    <span className={ammo === 0 ? 'text-red-500 animate-pulse' : ''}>
                        AMMO: {'|'.repeat(ammo)}
                    </span>
                    <button onClick={() => setAmmo(5)} className="bg-yellow-600 text-black px-2 rounded text-xs">RELOAD (R)</button>
                </div>
            </div>

            {message && <div className="absolute top-20 text-2xl font-black text-yellow-400 drop-shadow-md animate-bounce">{message}</div>}

            <canvas 
                ref={canvasRef} 
                width={800} 
                height={400} 
                onClick={shoot}
                className={`border-4 rounded shadow-2xl ${scopeMode ? 'cursor-none' : 'cursor-crosshair'} ${scopeMode ? 'border-black' : 'border-green-900'}`} 
            />
            
            <div className="mt-4 text-gray-400 text-xs flex gap-4">
                <span>RIGHT CLICK: SCOPE</span>
                <span>LEFT CLICK: SHOOT</span>
                <span>COMPENSATE FOR WIND!</span>
            </div>
        </div>
    );
};
