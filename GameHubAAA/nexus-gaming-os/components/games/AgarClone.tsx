
import React, { useRef, useEffect, useState } from 'react';

interface Blob { id: number; x: number; y: number; radius: number; color: string; vx: number; vy: number; isPlayer: boolean; }

export const AgarClone: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [score, setScore] = useState(10);
    const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'GAMEOVER'>('START');
    
    const blobs = useRef<Blob[]>([]);
    const player = useRef<Blob>({ id: 0, x: 0, y: 0, radius: 10, color: '#22d3ee', vx: 0, vy: 0, isPlayer: true });
    const mouse = useRef({ x: 0, y: 0 });
    const WORLD_SIZE = 2000;

    const initGame = () => {
        player.current = { id: 0, x: WORLD_SIZE/2, y: WORLD_SIZE/2, radius: 15, color: '#22d3ee', vx: 0, vy: 0, isPlayer: true };
        blobs.current = [];
        // Spawn Food
        for(let i=0; i<200; i++) spawnBlob(5, 5);
        // Spawn AI
        for(let i=0; i<20; i++) spawnBlob(15, 40);
        
        setScore(15);
        setGameState('PLAYING');
    };

    const spawnBlob = (minSize: number, maxSize: number) => {
        const colors = ['#ef4444', '#facc15', '#4ade80', '#a855f7', '#f472b6'];
        blobs.current.push({
            id: Math.random(),
            x: Math.random() * WORLD_SIZE,
            y: Math.random() * WORLD_SIZE,
            radius: minSize + Math.random() * (maxSize - minSize),
            color: colors[Math.floor(Math.random() * colors.length)],
            vx: (Math.random() - 0.5) * 2,
            vy: (Math.random() - 0.5) * 2,
            isPlayer: false
        });
    };

    const update = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Player Logic
        const dx = mouse.current.x - canvas.width/2;
        const dy = mouse.current.y - canvas.height/2;
        const angle = Math.atan2(dy, dx);
        const speed = 3 * (20 / player.current.radius); // Move slower as you grow
        
        player.current.x += Math.cos(angle) * speed;
        player.current.y += Math.sin(angle) * speed;

        // Clamp Player
        player.current.x = Math.max(0, Math.min(WORLD_SIZE, player.current.x));
        player.current.y = Math.max(0, Math.min(WORLD_SIZE, player.current.y));

        // AI Logic
        blobs.current.forEach(b => {
            if (b.radius > 10) {
                b.x += b.vx;
                b.y += b.vy;
                // Bounce
                if (b.x < 0 || b.x > WORLD_SIZE) b.vx *= -1;
                if (b.y < 0 || b.y > WORLD_SIZE) b.vy *= -1;
            }
        });

        // Collision
        for (let i = blobs.current.length - 1; i >= 0; i--) {
            const b = blobs.current[i];
            const dist = Math.hypot(player.current.x - b.x, player.current.y - b.y);
            
            if (dist < player.current.radius + b.radius) {
                // Eat
                if (player.current.radius > b.radius * 1.1) {
                    player.current.radius += b.radius * 0.1;
                    blobs.current.splice(i, 1);
                    setScore(Math.floor(player.current.radius));
                    spawnBlob(5, 10); // Respawn food
                } 
                // Die
                else if (b.radius > player.current.radius * 1.1) {
                    setGameState('GAMEOVER');
                }
            }
        }

        // Draw
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.save();
        // Camera Follow
        ctx.translate(canvas.width/2 - player.current.x, canvas.height/2 - player.current.y);

        // Grid
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        for(let x=0; x<WORLD_SIZE; x+=100) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x, WORLD_SIZE); ctx.stroke(); }
        for(let y=0; y<WORLD_SIZE; y+=100) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(WORLD_SIZE, y); ctx.stroke(); }

        // Draw Blobs
        blobs.current.forEach(b => {
            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.radius, 0, Math.PI*2);
            ctx.fill();
        });

        // Draw Player
        ctx.fillStyle = player.current.color;
        ctx.shadowBlur = 20;
        ctx.shadowColor = player.current.color;
        ctx.beginPath();
        ctx.arc(player.current.x, player.current.y, player.current.radius, 0, Math.PI*2);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // Name
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText("YOU", player.current.x, player.current.y + 4);

        ctx.restore();

        requestAnimationFrame(update);
    };

    useEffect(() => {
        if (gameState === 'PLAYING') {
            requestAnimationFrame(update);
        }
    }, [gameState]);

    const handleMouseMove = (e: React.MouseEvent) => {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
            mouse.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        }
    };

    return (
        <div className="w-full h-full flex items-center justify-center bg-slate-900 relative">
            <canvas 
                ref={canvasRef} 
                width={800} 
                height={500} 
                onMouseMove={handleMouseMove}
                className="bg-black rounded-xl border border-white/10 shadow-2xl cursor-crosshair"
            />
            
            <div className="absolute top-6 right-6 text-3xl font-black text-white drop-shadow-lg">
                MASS: {score}
            </div>

            {gameState === 'START' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm z-10">
                    <h2 className="text-6xl font-black text-cyan-400 mb-6">GROW.IO</h2>
                    <button onClick={initGame} className="px-10 py-4 bg-white text-black font-bold rounded-full text-xl hover:scale-110 transition-transform">
                        JOIN SERVER
                    </button>
                </div>
            )}

            {gameState === 'GAMEOVER' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/80 backdrop-blur-sm z-10">
                    <h2 className="text-6xl font-black text-white mb-4">CONSUMED</h2>
                    <p className="text-xl text-red-200 mb-8">Final Mass: {score}</p>
                    <button onClick={initGame} className="px-8 py-3 bg-white text-black font-bold rounded hover:bg-gray-200">
                        RESPAWN
                    </button>
                </div>
            )}
        </div>
    );
};
