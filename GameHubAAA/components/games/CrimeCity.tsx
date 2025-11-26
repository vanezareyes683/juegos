
import React, { useState, useEffect, useRef } from 'react';

interface Enemy {
    id: number;
    x: number;
    y: number;
    type: 'THUG' | 'BOSS' | 'CIVILIAN';
    hp: number;
    state: 'IDLE' | 'SHOOT' | 'DEAD' | 'FLEE';
    timer: number; // Time until shoot
    animFrame: number;
}

interface Bullet {
    x: number; y: number; vx: number; vy: number; isPlayer: boolean;
}

interface Props {
    coins?: number;
    setCoins?: React.Dispatch<React.SetStateAction<number>>;
}

export const CrimeCity: React.FC<Props> = ({ coins = 0, setCoins = (_: any) => {} }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'GAMEOVER'>('MENU');
    const [score, setScore] = useState(0);
    const [hp, setHp] = useState(100);
    const [ammo, setAmmo] = useState(12);
    const [isReloading, setIsReloading] = useState(false);
    const [cover, setCover] = useState(true);

    // Logic Refs
    const enemies = useRef<Enemy[]>([]);
    const bullets = useRef<Bullet[]>([]);
    const particles = useRef<{x:number, y:number, vx:number, vy:number, life:number, color:string}[]>([]);
    const spawnTimer = useRef(0);
    const keys = useRef<Record<string, boolean>>({});
    const reqRef = useRef(0);
    const gunRecoil = useRef(0);
    
    const initGame = () => {
        enemies.current = [];
        bullets.current = [];
        particles.current = [];
        setScore(0);
        setHp(100);
        setAmmo(12);
        setCover(true);
        setGameState('PLAYING');
        spawnTimer.current = 0;
        requestAnimationFrame(loop);
    };

    const loop = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Clear
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Background (City)
        drawBackground(ctx);

        // Logic: Spawning
        spawnTimer.current++;
        if (spawnTimer.current > 100 - Math.min(80, score/50)) { // Get harder
            spawnEnemy();
            spawnTimer.current = 0;
        }

        // Logic: Update Enemies
        for (let i = enemies.current.length - 1; i >= 0; i--) {
            const e = enemies.current[i];
            e.animFrame++;
            
            if (e.state === 'DEAD') {
                if (e.animFrame > 50) enemies.current.splice(i, 1); // Remove body
                continue;
            }

            if (e.type === 'CIVILIAN') {
                e.x += 2; // Run right
                if (e.x > canvas.width) enemies.current.splice(i, 1);
                e.state = 'FLEE';
            } else {
                // Shooter Logic
                if (e.timer > 0) {
                    e.timer--;
                } else {
                    // Shoot
                    e.state = 'SHOOT';
                    e.timer = e.type === 'BOSS' ? 100 : 180;
                    bullets.current.push({
                        x: e.x, y: e.y - 40,
                        vx: (Math.random()-0.5)*2,
                        vy: 10, // Down at player
                        isPlayer: false
                    });
                    // Muzzle flash visual handled in render
                }
            }
        }

        // Logic: Bullets
        for (let i = bullets.current.length - 1; i >= 0; i--) {
            const b = bullets.current[i];
            b.x += b.vx;
            b.y += b.vy;

            // Enemy Bullet Hitting Player
            if (!b.isPlayer && b.y > 500) {
                if (!cover) {
                    setHp(h => Math.max(0, h - 10));
                    screenShake(10);
                    // Blood
                    spawnParticles(canvas.width/2, 600, '#f00', 20);
                }
                bullets.current.splice(i, 1);
                continue;
            }

            if (b.y < 0 || b.y > canvas.height) {
                bullets.current.splice(i, 1);
            }
        }

        // Recoil decay
        gunRecoil.current *= 0.8;

        // Check Game Over
        if (hp <= 0) setGameState('GAMEOVER');

        // RENDER
        // Draw Enemies
        // Sort by Y so front enemies overlap back ones
        enemies.current.sort((a,b) => a.y - b.y);
        enemies.current.forEach(e => drawEnemy(ctx, e));

        // Draw Bullets
        ctx.fillStyle = '#facc15';
        bullets.current.forEach(b => {
            ctx.beginPath(); ctx.arc(b.x, b.y, 3, 0, Math.PI*2); ctx.fill();
        });

        // Draw Particles
        for(let i=particles.current.length-1; i>=0; i--) {
            const p = particles.current[i];
            p.x += p.vx; p.y += p.vy; p.life -= 0.05;
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x, p.y, 3, 3);
            if (p.life <= 0) particles.current.splice(i, 1);
        }
        ctx.globalAlpha = 1;

        // Draw Player Gun / Cover
        drawPlayer(ctx, canvas);

        reqRef.current = requestAnimationFrame(loop);
    };

    const spawnEnemy = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const isBoss = Math.random() > 0.95;
        const isCiv = Math.random() > 0.8;
        
        enemies.current.push({
            id: Date.now(),
            x: Math.random() * (canvas.width - 100) + 50,
            y: 350 + Math.random() * 100,
            type: isBoss ? 'BOSS' : isCiv ? 'CIVILIAN' : 'THUG',
            hp: isBoss ? 10 : 1,
            state: 'IDLE',
            timer: 100 + Math.random() * 100,
            animFrame: 0
        });
    };

    const drawBackground = (ctx: CanvasRenderingContext2D) => {
        // Sky
        const grad = ctx.createLinearGradient(0, 0, 0, 600);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(1, '#334155');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 800, 600);

        // Buildings
        ctx.fillStyle = '#111827';
        ctx.fillRect(50, 100, 100, 400);
        ctx.fillRect(200, 50, 150, 450);
        ctx.fillRect(600, 150, 120, 350);
        
        // Windows
        ctx.fillStyle = '#facc15';
        ctx.globalAlpha = 0.3;
        for(let i=0; i<5; i++) ctx.fillRect(70, 120 + i*40, 20, 20);
        ctx.globalAlpha = 1;

        // Floor
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(0, 450, 800, 150);
    };

    const drawEnemy = (ctx: CanvasRenderingContext2D, e: Enemy) => {
        if (e.state === 'DEAD') return; // Could implement dead sprite

        const isBoss = e.type === 'BOSS';
        const isCiv = e.type === 'CIVILIAN';
        
        ctx.save();
        ctx.translate(e.x, e.y);
        
        // Bobbing animation
        const bob = Math.sin(e.animFrame * 0.1) * 5;
        
        // Legs
        ctx.strokeStyle = isCiv ? '#60a5fa' : '#000';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-10, 0); ctx.lineTo(-10, 40);
        ctx.moveTo(10, 0); ctx.lineTo(10, 40);
        ctx.stroke();

        // Body
        ctx.fillStyle = isCiv ? '#fff' : isBoss ? '#ef4444' : '#374151';
        ctx.fillRect(-15, -30 + bob, 30, 40);

        // Head
        ctx.fillStyle = '#fcd34d'; // Skin
        ctx.beginPath(); ctx.arc(0, -40 + bob, 12, 0, Math.PI*2); ctx.fill();
        
        // Mask/Hat
        if (!isCiv) {
            ctx.fillStyle = '#000';
            ctx.fillRect(-12, -45 + bob, 24, 5); // Bandana
        }

        // Arms & Gun
        ctx.strokeStyle = isCiv ? '#fff' : '#000';
        ctx.lineWidth = 5;
        ctx.beginPath();
        if (isCiv) {
             // Hands up
             ctx.moveTo(-15, -20 + bob); ctx.lineTo(-25, -50 + bob);
             ctx.moveTo(15, -20 + bob); ctx.lineTo(25, -50 + bob);
        } else {
             // Holding Gun
             ctx.moveTo(-15, -20 + bob); ctx.lineTo(0, -10 + bob); // Left Arm
             ctx.moveTo(15, -20 + bob); ctx.lineTo(0, -10 + bob); // Right Arm
             ctx.lineTo(0, -5 + bob); // Gun stock
             ctx.moveTo(0, -10 + bob); ctx.lineTo(0, -5 + bob); // Handle
             
             // Draw Gun Barrel
             ctx.fillStyle = '#000';
             ctx.fillRect(-2, -12 + bob, 4, 20); // Vertical gun aiming down? 
             // Enemies aim at player (down screen usually)
        }
        ctx.stroke();

        // Boss HP Bar
        if (isBoss) {
            ctx.fillStyle = 'red';
            ctx.fillRect(-20, -60 + bob, 40, 5);
            ctx.fillStyle = 'green';
            ctx.fillRect(-20, -60 + bob, 40 * (e.hp / 10), 5);
        }

        // Warning !
        if (e.state === 'SHOOT' && !isCiv) {
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(10, -10+bob, 5, 0, Math.PI*2); ctx.fill();
        }

        ctx.restore();
    };

    const drawPlayer = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
        // Cover Overlay
        if (cover) {
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#fff';
            ctx.font = '50px Arial';
            ctx.textAlign = 'center';
            ctx.fillText("IN COVER", canvas.width/2, canvas.height/2);
            ctx.font = '20px Arial';
            if (isReloading) ctx.fillText("RELOADING...", canvas.width/2, canvas.height/2 + 40);
            else ctx.fillText("HOLD SPACE / TAP TO SHOOT", canvas.width/2, canvas.height/2 + 40);
            return;
        }

        // Gun (FPS Style)
        ctx.save();
        ctx.translate(canvas.width/2, canvas.height);
        
        // Recoil
        ctx.translate(0, gunRecoil.current * 20);

        // Hands
        ctx.fillStyle = '#fcd34d';
        ctx.fillRect(-60, -100, 40, 100); // Left Hand
        ctx.fillRect(20, -100, 40, 100); // Right Hand

        // Gun Model
        ctx.fillStyle = '#333';
        ctx.fillRect(-30, -150, 60, 150); // Main body
        ctx.fillStyle = '#111';
        ctx.fillRect(-5, -150, 10, 150); // Barrel detail

        ctx.restore();

        // Crosshair
        // Would follow mouse, but for now fixed center
    };

    const screenShake = (amount: number) => {
        if (canvasRef.current) {
            canvasRef.current.style.transform = `translate(${Math.random()*amount}px, ${Math.random()*amount}px)`;
            setTimeout(() => {
                if (canvasRef.current) canvasRef.current.style.transform = 'none';
            }, 50);
        }
    };

    const spawnParticles = (x: number, y: number, color: string, count: number) => {
        for(let i=0; i<count; i++) {
            particles.current.push({
                x, y,
                vx: (Math.random()-0.5)*10,
                vy: (Math.random()-0.5)*10,
                life: 1.0,
                color
            });
        }
    };

    // Interactions
    const handleShoot = (e?: React.MouseEvent | TouchEvent) => {
        if (isReloading || cover || ammo <= 0) {
            if (ammo <= 0 && !isReloading) reload();
            return;
        }

        setAmmo(a => a - 1);
        gunRecoil.current = 1;
        
        // Determine target based on click or center
        let targetX = 400; 
        let targetY = 300; // Default center
        
        if (e) {
            const rect = canvasRef.current?.getBoundingClientRect();
            if (rect) {
                const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
                const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
                targetX = (clientX - rect.left) * (800 / rect.width);
                targetY = (clientY - rect.top) * (600 / rect.height);
            }
        }

        // Check Hit
        let hit = false;
        for (let i = enemies.current.length - 1; i >= 0; i--) {
            const en = enemies.current[i];
            if (Math.abs(en.x - targetX) < 30 && Math.abs(en.y - targetY) < 50) {
                if (en.type === 'CIVILIAN') {
                    setHp(0); // Fail
                } else {
                    en.hp--;
                    spawnParticles(en.x, en.y, '#f00', 5);
                    if (en.hp <= 0) {
                        setScore(s => s + (en.type === 'BOSS' ? 500 : 100));
                        setCoins(c => c + 5);
                        en.state = 'DEAD';
                    }
                }
                hit = true;
                break; // Hit one at a time
            }
        }
    };

    const reload = () => {
        if (isReloading) return;
        setIsReloading(true);
        setTimeout(() => {
            setAmmo(12);
            setIsReloading(false);
        }, 1500);
    };

    const toggleCover = () => {
        setCover(!cover);
    };

    useEffect(() => {
        const kd = (e: KeyboardEvent) => {
            if (e.key === ' ' || e.key === 'f') setCover(false); // Peek
            if (e.key === 'r') reload();
        };
        const ku = (e: KeyboardEvent) => {
            if (e.key === ' ' || e.key === 'f') setCover(true); // Hide
        };
        // Mobile Button mapping
        const handleMobile = (e: KeyboardEvent) => {
             if (e.key === ' ') handleShoot(); // A Button
             if (e.key === 'Shift') reload(); // B Button
             if (e.key === 'x') toggleCover(); // X Button
        };
        
        window.addEventListener('keydown', kd);
        window.addEventListener('keyup', ku);
        window.addEventListener('keydown', handleMobile); // For simulated events

        return () => { 
            window.removeEventListener('keydown', kd); 
            window.removeEventListener('keyup', ku);
            window.removeEventListener('keydown', handleMobile);
        }
    }, [cover, ammo, isReloading]);

    return (
        <div className="w-full h-full bg-black flex flex-col items-center justify-center relative">
            <canvas 
                ref={canvasRef} 
                width={800} 
                height={600} 
                onMouseDown={(e) => handleShoot(e)}
                className="w-full h-full object-contain bg-gray-900 cursor-crosshair"
            />
            
            {/* HUD */}
            <div className="absolute top-4 left-4 right-4 flex justify-between pointer-events-none z-10">
                <div className="text-red-500 font-black text-3xl drop-shadow-md">❤ {hp}%</div>
                <div className="text-yellow-400 font-black text-3xl drop-shadow-md">SCORE: {score}</div>
                <div className="text-blue-400 font-black text-3xl drop-shadow-md">🔫 {ammo}/12</div>
            </div>

            {/* Mobile Controls Hint */}
            <div className="absolute bottom-20 left-1/2 -translate-x-1/2 text-white/50 text-xs font-mono pointer-events-none">
                TAP ENEMIES TO SHOOT | 'X' FOR COVER | 'R' RELOAD
            </div>

            {gameState === 'MENU' && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20 animate-in zoom-in">
                    <h1 className="text-7xl font-black text-red-600 mb-4 italic tracking-tighter">CRIME CITY</h1>
                    <h2 className="text-2xl text-white mb-8">CRISIS UNIT</h2>
                    <button onClick={initGame} className="px-12 py-4 bg-blue-600 text-white font-bold text-2xl rounded hover:scale-105 transition-transform">
                        DEPLOY
                    </button>
                </div>
            )}

            {gameState === 'GAMEOVER' && (
                <div className="absolute inset-0 bg-red-900/90 flex flex-col items-center justify-center z-20 animate-in fade-in">
                    <h1 className="text-6xl font-black text-white mb-4">K.I.A.</h1>
                    <p className="text-2xl text-white mb-8">Final Score: {score}</p>
                    <button onClick={() => setGameState('MENU')} className="px-8 py-3 bg-white text-black font-bold rounded hover:bg-gray-200">
                        MENU
                    </button>
                </div>
            )}
        </div>
    );
};
