
import React, { useRef, useEffect, useState } from 'react';

// --- CONFIG ---
const GRAVITY = 0.6;
const JUMP_FORCE = -10;
const SPEED = 3.5;
const SCREEN_WIDTH = 800;
const SCREEN_HEIGHT = 450;

// --- INTERFACES ---
interface Rect { x: number, y: number, w: number, h: number }
interface Player extends Rect {
    vx: number; vy: number;
    grounded: boolean;
    facing: 1 | -1; // 1 Right, -1 Left
    crouching: boolean;
    aimY: -1 | 0 | 1; // -1 Up, 0 Straight, 1 Down (only in air)
    weapon: 'RIFLE' | 'SPREAD' | 'LASER' | 'MACHINE';
    hp: number;
    invulnerable: number;
    animFrame: number;
}
interface Bullet { x: number, y: number, vx: number, vy: number, type: 'P'|'E', color: string, radius: number }
interface Enemy extends Rect {
    id: number;
    type: 'RUNNER' | 'SNIPER' | 'TURRET' | 'BOSS_CORE' | 'BOSS_GUN';
    hp: number;
    vx: number; vy: number;
    state: number; // Timer or state
    facing: 1 | -1;
}
interface Particle { x: number, y: number, vx: number, vy: number, life: number, color: string }
interface PowerUp extends Rect { type: 'S' | 'M' | 'L' }

export const ContraRun: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'GAMEOVER' | 'WIN'>('START');
    const [hud, setHud] = useState({ hp: 3, score: 0 });

    // REFS for Loop
    const player = useRef<Player>({
        x: 100, y: 200, w: 24, h: 48, vx: 0, vy: 0,
        grounded: false, facing: 1, crouching: false, aimY: 0,
        weapon: 'RIFLE', hp: 3, invulnerable: 0, animFrame: 0
    });
    const bullets = useRef<Bullet[]>([]);
    const enemies = useRef<Enemy[]>([]);
    const particles = useRef<Particle[]>([]);
    const powerups = useRef<PowerUp[]>([]);
    const camera = useRef(0);
    const keys = useRef<Record<string, boolean>>({});
    const reqRef = useRef(0);
    const levelLength = useRef(3000);

    // --- INITIALIZATION ---
    const initGame = () => {
        player.current = {
            x: 50, y: 100, w: 24, h: 48, vx: 0, vy: 0,
            grounded: false, facing: 1, crouching: false, aimY: 0,
            weapon: 'RIFLE', hp: 3, invulnerable: 0, animFrame: 0
        };
        bullets.current = [];
        enemies.current = [];
        particles.current = [];
        powerups.current = [];
        camera.current = 0;
        setHud({ hp: 3, score: 0 });
        
        // Generate Level Data (Procedural)
        // Spawners will be handled in update loop based on camera X
        
        setGameState('PLAYING');
    };

    // --- GAME LOOP ---
    const update = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const p = player.current;

        // 1. INPUT HANDLING
        // Horizontal
        if (keys.current['ArrowLeft']) { p.vx = -SPEED; p.facing = -1; }
        else if (keys.current['ArrowRight']) { p.vx = SPEED; p.facing = 1; }
        else { p.vx = 0; }

        // Vertical / Aiming
        if (keys.current['ArrowUp']) p.aimY = -1;
        else if (keys.current['ArrowDown']) {
            if (!p.grounded) p.aimY = 1;
            else {
                p.aimY = 0;
                p.crouching = true;
                p.vx = 0; // Stop moving if crouching on ground
            }
        } else {
            p.aimY = 0;
            p.crouching = false;
        }

        // Jump (Tap logic handled in event listener, this checks holding for height)
        // Here we just handle gravity
        p.vy += GRAVITY;

        // 2. PHYSICS & COLLISION
        p.x += p.vx;
        p.y += p.vy;

        // Floor / Platform Collision
        // Base floor
        if (p.y + p.h > 400) {
            p.y = 400 - p.h;
            p.vy = 0;
            p.grounded = true;
        } else {
            p.grounded = false;
        }

        // Platforms (One-Way: only land if falling)
        const platforms: Rect[] = [
            {x: 200, y: 300, w: 100, h: 10}, {x: 400, y: 250, w: 150, h: 10},
            {x: 650, y: 300, w: 100, h: 10}, {x: 850, y: 200, w: 200, h: 10},
            {x: 1200, y: 300, w: 100, h: 10}, {x: 1400, y: 250, w: 100, h: 10},
            {x: 1600, y: 350, w: 300, h: 10}
        ];

        if (p.vy > 0) { // Only check if falling
            platforms.forEach(plat => {
                if (p.x + p.w > plat.x && p.x < plat.x + plat.w) {
                    // Check if feet just crossed the top
                    if (p.y + p.h >= plat.y && p.y + p.h - p.vy <= plat.y) {
                        p.y = plat.y - p.h;
                        p.vy = 0;
                        p.grounded = true;
                    }
                }
            });
        }

        // Camera Follow
        if (p.x > camera.current + 300) camera.current = p.x - 300;
        // Wall block
        if (p.x < camera.current) p.x = camera.current;

        // Boss Room
        if (camera.current > levelLength.current) camera.current = levelLength.current;

        // 3. SPAWNING LOGIC
        if (Math.random() < 0.02 && enemies.current.length < 5 && camera.current < levelLength.current - 100) {
            // Runner
            const side = Math.random() > 0.5 ? 1 : -1;
            const spawnX = side === 1 ? camera.current + SCREEN_WIDTH + 20 : camera.current - 20;
            enemies.current.push({
                id: Math.random(), type: 'RUNNER',
                x: spawnX, y: 300, w: 24, h: 48,
                vx: side === 1 ? -2 : 2, vy: 0, hp: 1, state: 0, facing: side === 1 ? -1 : 1
            });
        }
        // Powerups
        if (Math.random() < 0.005 && powerups.current.length === 0) {
            powerups.current.push({
                x: camera.current + SCREEN_WIDTH, y: 200, w: 24, h: 24,
                type: Math.random() > 0.6 ? 'S' : Math.random() > 0.5 ? 'L' : 'M'
            });
        }

        // Boss Spawn
        if (camera.current >= levelLength.current && !enemies.current.some(e => e.type === 'BOSS_CORE')) {
            // Spawn Boss
            const bx = levelLength.current + 600;
            enemies.current.push({ id: 999, type: 'BOSS_CORE', x: bx, y: 200, w: 60, h: 80, hp: 100, vx: 0, vy: 0, state: 0, facing: -1 });
            enemies.current.push({ id: 998, type: 'BOSS_GUN', x: bx - 20, y: 150, w: 30, h: 30, hp: 30, vx: 0, vy: 0, state: 0, facing: -1 });
            enemies.current.push({ id: 997, type: 'BOSS_GUN', x: bx - 20, y: 300, w: 30, h: 30, hp: 30, vx: 0, vy: 0, state: 0, facing: -1 });
        }

        // 4. UPDATES
        // Bullets
        bullets.current.forEach((b, i) => {
            b.x += b.vx;
            b.y += b.vy;
            // Cleanup
            if (b.x < camera.current || b.x > camera.current + SCREEN_WIDTH || b.y < 0 || b.y > SCREEN_HEIGHT) {
                bullets.current.splice(i, 1);
            }
        });

        // Enemies
        for (let i = enemies.current.length - 1; i >= 0; i--) {
            const e = enemies.current[i];
            
            if (e.type === 'RUNNER') {
                e.x += e.vx;
                e.y += e.vy + GRAVITY;
                if (e.y > 400 - e.h) e.y = 400 - e.h; // Floor
                
                // Pitfall
                // Check if x is in pit areas (simplified)
                
                if (e.x < camera.current - 100 || e.x > camera.current + SCREEN_WIDTH + 100) enemies.current.splice(i, 1);
            } else if (e.type === 'BOSS_GUN') {
                e.state++;
                if (e.state > 100) {
                    // Fire aimed at player
                    const dx = p.x - e.x;
                    const dy = p.y - e.y;
                    const dist = Math.hypot(dx, dy);
                    bullets.current.push({
                        x: e.x, y: e.y + e.h/2, 
                        vx: (dx/dist)*4, vy: (dy/dist)*4,
                        type: 'E', color: 'orange', radius: 5
                    });
                    e.state = 0;
                }
            }
        }

        // Powerups
        powerups.current.forEach((pu, i) => {
            pu.x -= 2; // Fly left
            const dx = Math.sin(Date.now()/200) * 2;
            pu.y += dx;
            if (pu.x < camera.current - 50) powerups.current.splice(i, 1);
        });

        // 5. COLLISIONS
        // Player Bullets vs Enemies
        bullets.current.filter(b => b.type === 'P').forEach((b, bi) => {
            enemies.current.forEach((e, ei) => {
                if (rectCollide({x:b.x-b.radius, y:b.y-b.radius, w:b.radius*2, h:b.radius*2}, e)) {
                    // Hit
                    e.hp -= 1; // Base damage logic can be complex, keeping simple
                    spawnExplosion(b.x, b.y, '#fff');
                    bullets.current.splice(bi, 1); // Bullet destroy
                    
                    if (e.hp <= 0) {
                        spawnExplosion(e.x + e.w/2, e.y + e.h/2, '#ff0000', 20);
                        enemies.current.splice(ei, 1);
                        setHud(h => ({ ...h, score: h.score + 100 }));
                        if (e.type === 'BOSS_CORE') setGameState('WIN');
                    }
                }
            });
        });

        // Player vs Enemy/Bullets
        if (p.invulnerable <= 0) {
            const hitBox = { x: p.x + 4, y: p.y + 4, w: p.w - 8, h: p.h - 8 };
            
            // Vs Enemies
            const hitEnemy = enemies.current.some(e => rectCollide(hitBox, e));
            // Vs E-Bullets
            const hitBullet = bullets.current.some(b => b.type === 'E' && rectCollide(hitBox, {x:b.x-b.radius, y:b.y-b.radius, w:b.radius*2, h:b.radius*2}));

            if (hitEnemy || hitBullet) {
                p.hp--;
                p.invulnerable = 120; // 2 sec
                p.weapon = 'RIFLE'; // Lose weapon
                setHud(h => ({...h, hp: p.hp}));
                if (p.hp <= 0) setGameState('GAMEOVER');
            }
        } else {
            p.invulnerable--;
        }

        // Player vs Powerup
        powerups.current.forEach((pu, i) => {
            if (rectCollide(p, pu)) {
                if (pu.type === 'S') p.weapon = 'SPREAD';
                if (pu.type === 'M') p.weapon = 'MACHINE';
                if (pu.type === 'L') p.weapon = 'LASER';
                setHud(h => ({ ...h, score: h.score + 500 }));
                powerups.current.splice(i, 1);
            }
        });

        // 6. RENDER
        draw(ctx);
        reqRef.current = requestAnimationFrame(update);
    };

    const draw = (ctx: CanvasRenderingContext2D) => {
        const p = player.current;

        // Sky
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

        ctx.save();
        // Parallax BG
        // Distant Mountains
        ctx.fillStyle = '#312e81';
        for(let i=0; i<10; i++) {
            const x = (i * 200) - (camera.current * 0.2) % 2000;
            ctx.beginPath(); ctx.moveTo(x, 400); ctx.lineTo(x+100, 200); ctx.lineTo(x+200, 400); ctx.fill();
        }
        
        ctx.translate(-camera.current, 0);

        // Platforms/Floor
        ctx.fillStyle = '#3f6212'; // Jungle Green
        ctx.fillRect(0, 400, levelLength.current + 1000, 50);
        
        // Platforms
        ctx.fillStyle = '#65a30d';
        const platforms = [
            {x: 200, y: 300, w: 100, h: 10}, {x: 400, y: 250, w: 150, h: 10},
            {x: 650, y: 300, w: 100, h: 10}, {x: 850, y: 200, w: 200, h: 10},
            {x: 1200, y: 300, w: 100, h: 10}, {x: 1400, y: 250, w: 100, h: 10},
            {x: 1600, y: 350, w: 300, h: 10}
        ];
        platforms.forEach(plat => {
            ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
            // Detail
            ctx.fillStyle = '#14532d';
            ctx.fillRect(plat.x, plat.y + 4, plat.w, 2);
            ctx.fillStyle = '#65a30d';
        });

        // Enemies
        enemies.current.forEach(e => {
            if (e.type === 'RUNNER') {
                ctx.fillStyle = '#dc2626'; // Red Soldier
                ctx.fillRect(e.x, e.y, e.w, e.h);
                // Gun
                ctx.fillStyle = '#000';
                ctx.fillRect(e.facing === 1 ? e.x+10 : e.x-10, e.y+20, 20, 5);
            } else if (e.type === 'BOSS_CORE') {
                ctx.fillStyle = '#7f1d1d';
                ctx.fillRect(e.x, e.y, e.w, e.h);
                // Eye
                ctx.fillStyle = Math.random() > 0.9 ? '#ef4444' : '#991b1b';
                ctx.beginPath(); ctx.arc(e.x+e.w/2, e.y+e.h/2, 20, 0, Math.PI*2); ctx.fill();
            } else if (e.type === 'BOSS_GUN') {
                ctx.fillStyle = '#525252';
                ctx.beginPath(); ctx.arc(e.x+15, e.y+15, 15, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = '#000';
                ctx.beginPath(); ctx.arc(e.x+15, e.y+15, 5, 0, Math.PI*2); ctx.fill();
            }
        });

        // Powerups
        powerups.current.forEach(pu => {
            ctx.fillStyle = '#fbbf24'; // Metal casing
            ctx.beginPath(); ctx.ellipse(pu.x + 12, pu.y + 12, 12, 8, 0, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = '#ef4444'; // Red Wing
            ctx.font = 'bold 12px Arial';
            ctx.fillText(pu.type, pu.x + 8, pu.y + 16);
        });

        // Bullets
        bullets.current.forEach(b => {
            ctx.fillStyle = b.color;
            ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI*2); ctx.fill();
        });

        // Player
        if (p.invulnerable % 4 < 2) { // Flicker
            ctx.fillStyle = '#3b82f6'; // Blue Pants
            const legOffset = p.grounded && p.vx !== 0 ? Math.sin(Date.now()/50)*5 : 0;
            
            if (p.crouching) {
                ctx.fillRect(p.x, p.y + 24, p.w, 24); // Squat
            } else {
                // Legs
                ctx.fillRect(p.x, p.y + 24, 10, 24 + legOffset);
                ctx.fillRect(p.x + 14, p.y + 24, 10, 24 - legOffset);
                // Torso (Bare chest style)
                ctx.fillStyle = '#fcd34d';
                ctx.fillRect(p.x, p.y, p.w, 24);
                // Headband
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(p.x, p.y, p.w, 6);
                // Gun
                ctx.fillStyle = '#000';
                // Calc gun angle visual
                let gx = p.x + (p.facing === 1 ? 20 : -10);
                let gy = p.y + 20;
                if (p.aimY === -1) { gx -= 10 * p.facing; gy -= 20; }
                
                ctx.save();
                ctx.translate(gx, gy);
                ctx.rotate(p.aimY === -1 ? -Math.PI/2 : p.aimY === 1 ? Math.PI/2 : 0);
                ctx.fillRect(0, -2, 25 * p.facing, 6); // Barrel
                ctx.restore();
            }
        }

        // Particles
        particles.current.forEach((part, i) => {
            part.x += part.vx; part.y += part.vy; part.life -= 0.05;
            ctx.globalAlpha = Math.max(0, part.life);
            ctx.fillStyle = part.color;
            ctx.fillRect(part.x, part.y, 4, 4);
            ctx.globalAlpha = 1.0;
            if (part.life <= 0) particles.current.splice(i, 1);
        });

        ctx.restore();

        // HUD (Screen Space)
        ctx.fillStyle = '#fff';
        ctx.font = '20px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`P1 SCORE: ${hud.score.toString().padStart(6, '0')}`, 20, 30);
        ctx.fillText(`LIVES: ${hud.hp}`, 20, 60);
        ctx.fillText(`WEAPON: ${p.weapon}`, 20, 90);
        if (p.weapon === 'SPREAD') ctx.fillStyle = 'red';
        else if (p.weapon === 'LASER') ctx.fillStyle = 'cyan';
    };

    const rectCollide = (r1: Rect, r2: Rect) => {
        return !(r2.x > r1.x + r1.w || r2.x + r2.w < r1.x || r2.y > r1.y + r1.h || r2.y + r2.h < r1.y);
    };

    const spawnExplosion = (x: number, y: number, color: string, count = 8) => {
        for(let i=0; i<count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = Math.random() * 3;
            particles.current.push({
                x, y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                life: 1.0, color
            });
        }
    };

    const shoot = () => {
        const p = player.current;
        
        // Determine Direction
        let dirX: number = p.facing;
        let dirY = 0;
        if (keys.current['ArrowUp']) { dirY = -1; dirX = 0; } // Aim Up
        else if (p.crouching) { dirY = 0; dirX = p.facing; } // Aim forward low
        else if (keys.current['ArrowDown'] && !p.grounded) { dirY = 1; dirX = 0; } // Aim down (jump)
        
        // Combine diag
        if (keys.current['ArrowUp'] && (keys.current['ArrowLeft'] || keys.current['ArrowRight'])) {
            dirX = p.facing; dirY = -1;
        }

        const originX = p.x + p.w/2;
        const originY = p.y + p.h/2;
        const speed = 8;

        const spawnBullet = (angleOffset: number, speedMod: number = 1) => {
            // Angle calculation
            const angle = Math.atan2(dirY, dirX) + angleOffset;
            bullets.current.push({
                x: originX, y: originY,
                vx: Math.cos(angle) * speed * speedMod,
                vy: Math.sin(angle) * speed * speedMod,
                type: 'P', color: '#fff', radius: 4
            });
        };

        if (p.weapon === 'RIFLE' || p.weapon === 'MACHINE') {
            spawnBullet(0);
        } else if (p.weapon === 'LASER') {
            spawnBullet(0, 1.5);
        } else if (p.weapon === 'SPREAD') {
            spawnBullet(0);
            spawnBullet(0.2);
            spawnBullet(-0.2);
            spawnBullet(0.4);
            spawnBullet(-0.4);
        }
    };

    useEffect(() => {
        const kd = (e: KeyboardEvent) => {
            keys.current[e.key] = true;
            if (e.key === ' ' && player.current.grounded) player.current.vy = JUMP_FORCE;
            if (e.key === 'Shift' || e.key === 'b') shoot();
        };
        const ku = (e: KeyboardEvent) => keys.current[e.key] = false;
        
        window.addEventListener('keydown', kd);
        window.addEventListener('keyup', ku);
        reqRef.current = requestAnimationFrame(update);
        return () => {
            window.removeEventListener('keydown', kd);
            window.removeEventListener('keyup', ku);
            cancelAnimationFrame(reqRef.current);
        }
    }, [gameState]);

    return (
        <div className="relative w-full h-full bg-black flex items-center justify-center">
            <canvas ref={canvasRef} width={800} height={450} className="max-w-full max-h-full border-4 border-blue-900 rounded-xl" />
            
            {gameState === 'START' && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-10">
                    <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-orange-500 to-red-600 italic transform -skew-x-12 mb-4 drop-shadow-[4px_4px_0_white]">JUNGLE COMMANDO</h1>
                    <p className="text-gray-400 mb-8 font-mono">ARROWS: MOVE/AIM | SPACE: JUMP | SHIFT/B: SHOOT</p>
                    <button onClick={initGame} className="px-10 py-4 bg-red-600 text-white font-bold text-xl rounded hover:scale-105 transition-transform border-b-8 border-red-800 active:border-0 active:translate-y-2">
                        START MISSION
                    </button>
                </div>
            )}

            {gameState === 'GAMEOVER' && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-10">
                    <h1 className="text-6xl font-black text-red-600 mb-4">MISSION FAILED</h1>
                    <button onClick={() => setGameState('START')} className="px-8 py-3 bg-white text-black font-bold rounded">CONTINUE</button>
                </div>
            )}

            {gameState === 'WIN' && (
                <div className="absolute inset-0 bg-blue-900/90 flex flex-col items-center justify-center z-10">
                    <h1 className="text-6xl font-black text-yellow-400 mb-4">MISSION ACCOMPLISHED</h1>
                    <p className="text-xl text-white mb-8">THE ALIEN BASE IS DESTROYED</p>
                    <button onClick={() => setGameState('START')} className="px-8 py-3 bg-white text-black font-bold rounded">PLAY AGAIN</button>
                </div>
            )}
        </div>
    );
};
