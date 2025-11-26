
import React, { useRef, useEffect, useState } from 'react';

// --- CONFIG & ASSETS ---
const SCREEN_WIDTH = 320; 
const SCREEN_HEIGHT = 180;
const MAP_SIZE = 24;

// Visual Palettes
const COLORS = {
    FLOOR_START: '#111827',
    FLOOR_END: '#000000',
    CEILING: '#0a0a0a',
    DIAMOND_1: '#06b6d4', 
    DIAMOND_2: '#e879f9', 
    DIAMOND_3: '#ffffff', 
};

const WEAPONS = [
    { id: 'PISTOL', name: 'K-10 Pistol', damage: 20, fireRate: 400, color: '#9ca3af', cost: 0 },
    { id: 'SHOTGUN', name: 'Boomstick', damage: 15, fireRate: 1000, count: 5, spread: 0.2, color: '#78350f', cost: 500 },
    { id: 'MINIGUN', name: 'Chain Gun', damage: 8, fireRate: 100, color: '#374151', cost: 1500 },
    { id: 'PLASMA', name: 'Plasma Rifle', damage: 45, fireRate: 600, color: '#22d3ee', cost: 3000 },
];

// Map Generation
const LEVEL_MAP = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,1,0,1,0,1,1,1,1,0,1,1,1,0,1,1,1,1,1,0,1],
    [1,0,1,0,0,0,4,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,1,0,2,2,1,1,0,2,0,2,0,0,2,2,2,2,2,0,2,2,0,1],
    [1,0,1,0,2,0,0,0,0,2,0,0,0,2,0,0,0,0,2,0,2,0,0,1],
    [1,0,0,0,0,0,1,0,0,2,0,0,0,2,0,0,2,0,0,0,2,0,0,1],
    [1,1,1,1,1,1,1,0,0,2,0,0,0,2,0,0,2,2,0,2,2,0,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,1,0,1,1,1,1,3,3,3,3,1,1,1,1,0,1,1,0,0,1],
    [1,0,1,0,1,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0,1,0,0,1],
    [1,0,0,0,1,0,1,0,1,1,1,1,0,1,1,1,1,0,1,0,1,0,0,1],
    [1,2,2,1,2,0,1,0,0,3,0,3,3,0,3,0,1,0,1,0,0,0,0,1],
    [1,0,0,0,0,0,1,0,0,3,0,0,0,0,3,0,1,0,1,1,1,1,0,1],
    [1,0,0,1,1,1,4,0,0,3,0,0,0,0,3,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,1,0,0,3,3,3,0,3,3,0,1,1,1,1,1,1,0,1],
    [1,1,1,1,1,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,1,1,1,1,0,1,1,1,1,0,1,0,1,1,1,1,1,1],
    [1,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,0,0,0,0,1,1,1,1,1,1,1,1,1,4,1,1,1,1,1,0,0,1],
    [1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,9,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

interface Particle {
    x: number; y: number; z: number; vx: number; vy: number; vz: number;
    life: number; color: string; size: number;
}

export const HellRun: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const minimapRef = useRef<HTMLCanvasElement>(null);
    
    // Game State
    const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'SHOP' | 'WIN' | 'DEAD'>('MENU');
    const [hud, setHud] = useState({ hp: 100, ammo: 100, armor: 0 });
    const [coins, setCoins] = useState(0);
    const [ownedWeapons, setOwnedWeapons] = useState(['PISTOL']);
    const [equipped, setEquipped] = useState(WEAPONS[0]);
    const [message, setMessage] = useState('');

    // Engine Refs
    const player = useRef({ x: 3.5, y: 3.5, dir: 0, planeX: 0, planeY: 0.66 });
    const keys = useRef<Record<string, boolean>>({});
    const enemies = useRef<{x:number, y:number, hp:number, state:'IDLE'|'CHASE'|'DEAD'}[]>([]);
    const particles = useRef<Particle[]>([]);
    const bob = useRef(0);
    const flash = useRef(0);
    const lastShot = useRef(0);

    useEffect(() => {
        const loop = setInterval(update, 33);
        window.addEventListener('keydown', handleKey);
        window.addEventListener('keyup', handleKey);
        return () => {
            clearInterval(loop);
            window.removeEventListener('keydown', handleKey);
            window.removeEventListener('keyup', handleKey);
        };
    }, [gameState, equipped]);

    const initGame = () => {
        player.current = { x: 3.5, y: 3.5, dir: 0, planeX: 0, planeY: 0.66 };
        setHud({ hp: 100, ammo: 100, armor: 0 });
        enemies.current = [
            {x: 10.5, y: 10.5, hp: 40, state: 'IDLE'},
            {x: 15.5, y: 5.5, hp: 60, state: 'IDLE'},
            {x: 7.5, y: 7.5, hp: 40, state: 'IDLE'},
            {x: 20.5, y: 20.5, hp: 100, state: 'IDLE'},
            {x: 18.5, y: 12.5, hp: 50, state: 'IDLE'}
        ];
        particles.current = [];
        setGameState('PLAYING');
    };

    const handleKey = (e: KeyboardEvent) => {
        keys.current[e.key] = e.type === 'keydown';
        if (e.type === 'keydown' && e.key === ' ' && gameState === 'PLAYING') fireWeapon();
    };

    const fireWeapon = () => {
        const now = Date.now();
        if (now - lastShot.current < equipped.fireRate) return;
        lastShot.current = now;
        flash.current = 5;

        // Weapon Logic
        if (equipped.id === 'SHOTGUN') {
            for(let i=0; i<5; i++) {
                const spread = (Math.random() - 0.5) * 0.3;
                shootRay(spread);
            }
        } else {
            shootRay(0);
        }
    };

    const shootRay = (angleOffset: number) => {
        const p = player.current;
        const hit = enemies.current.find(e => e.state !== 'DEAD' && Math.hypot(e.x - p.x, e.y - p.y) < 8 && Math.abs(Math.atan2(e.y - p.y, e.x - p.x) - (p.dir + angleOffset)) < 0.2);
        
        if (hit) {
            hit.hp -= equipped.damage;
            hit.state = 'CHASE';
            if (hit.hp <= 0) {
                hit.state = 'DEAD';
                setMessage('DEMON SHATTERED');
                spawnExplosion(hit.x, hit.y);
                setCoins(c => c + 50);
            } else {
                setMessage('HIT!');
            }
        }
        setTimeout(() => setMessage(''), 500);
    };

    const spawnExplosion = (x: number, y: number) => {
        for(let i=0; i<30; i++) {
            particles.current.push({
                x, y, z: 0.5,
                vx: (Math.random() - 0.5) * 0.5,
                vy: (Math.random() - 0.5) * 0.5,
                vz: (Math.random() - 0.5) * 0.5,
                life: 1.0,
                color: Math.random() > 0.6 ? COLORS.DIAMOND_1 : Math.random() > 0.5 ? COLORS.DIAMOND_2 : COLORS.DIAMOND_3,
                size: Math.random() * 0.5 + 0.2
            });
        }
    };

    const update = () => {
        if (gameState !== 'PLAYING') return;
        
        const p = player.current;
        const moveSpeed = 0.15;
        const rotSpeed = 0.08;

        // Movement
        if (keys.current['ArrowLeft']) {
            const oldDirX = Math.cos(p.dir);
            const oldDirY = Math.sin(p.dir);
            p.dir -= rotSpeed;
            p.planeX = Math.cos(p.dir - Math.PI/2) * 0.66;
            p.planeY = Math.sin(p.dir - Math.PI/2) * 0.66;
        }
        if (keys.current['ArrowRight']) {
            p.dir += rotSpeed;
            p.planeX = Math.cos(p.dir - Math.PI/2) * 0.66;
            p.planeY = Math.sin(p.dir - Math.PI/2) * 0.66;
        }

        let dx = 0, dy = 0;
        if (keys.current['ArrowUp']) {
            dx = Math.cos(p.dir) * moveSpeed;
            dy = Math.sin(p.dir) * moveSpeed;
            bob.current += 0.2;
        } else if (keys.current['ArrowDown']) {
            dx = -Math.cos(p.dir) * moveSpeed;
            dy = -Math.sin(p.dir) * moveSpeed;
            bob.current += 0.2;
        } else {
            bob.current = 0;
        }

        // Collision
        if (LEVEL_MAP[Math.floor(p.y)][Math.floor(p.x + dx * 4)] === 0) p.x += dx;
        if (LEVEL_MAP[Math.floor(p.y + dy * 4)][Math.floor(p.x)] === 0) p.y += dy;

        // Update Particles
        for (let i = particles.current.length - 1; i >= 0; i--) {
            const part = particles.current[i];
            part.x += part.vx; part.y += part.vy; part.z += part.vz;
            part.vz -= 0.05; // Gravity
            if (part.z < 0) { part.z = 0; part.vz *= -0.5; }
            part.life -= 0.02;
            if (part.life <= 0) particles.current.splice(i, 1);
        }

        if (flash.current > 0) flash.current--;

        render();
        renderMinimap();
    };

    const render = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        if (canvas.width !== SCREEN_WIDTH) canvas.width = SCREEN_WIDTH;
        if (canvas.height !== SCREEN_HEIGHT) canvas.height = SCREEN_HEIGHT;

        // Sky & Floor
        const skyGrad = ctx.createLinearGradient(0,0,0, SCREEN_HEIGHT/2);
        skyGrad.addColorStop(0, '#000'); skyGrad.addColorStop(1, '#1f2937');
        ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT / 2);

        const floorGrad = ctx.createLinearGradient(0, SCREEN_HEIGHT/2, 0, SCREEN_HEIGHT);
        floorGrad.addColorStop(0, '#111'); floorGrad.addColorStop(1, '#222');
        ctx.fillStyle = floorGrad; ctx.fillRect(0, SCREEN_HEIGHT / 2, SCREEN_WIDTH, SCREEN_HEIGHT / 2);

        // Raycasting
        const p = player.current;
        const zBuffer = new Array(SCREEN_WIDTH).fill(0);

        for (let x = 0; x < SCREEN_WIDTH; x+=2) { // Low Res optimization
            const cameraX = 2 * x / SCREEN_WIDTH - 1;
            const rayDirX = Math.cos(p.dir) + p.planeX * cameraX;
            const rayDirY = Math.sin(p.dir) + p.planeY * cameraX;

            let mapX = Math.floor(p.x);
            let mapY = Math.floor(p.y);
            let sideDistX, sideDistY;
            const deltaDistX = Math.abs(1 / rayDirX);
            const deltaDistY = Math.abs(1 / rayDirY);
            let perpWallDist;
            let stepX, stepY;
            let hit = 0;
            let side = 0;

            if (rayDirX < 0) { stepX = -1; sideDistX = (p.x - mapX) * deltaDistX; }
            else { stepX = 1; sideDistX = (mapX + 1.0 - p.x) * deltaDistX; }
            if (rayDirY < 0) { stepY = -1; sideDistY = (p.y - mapY) * deltaDistY; }
            else { stepY = 1; sideDistY = (mapY + 1.0 - p.y) * deltaDistY; }

            while (hit === 0) {
                if (sideDistX < sideDistY) { sideDistX += deltaDistX; mapX += stepX; side = 0; }
                else { sideDistY += deltaDistY; mapY += stepY; side = 1; }
                if (LEVEL_MAP[mapY] && LEVEL_MAP[mapY][mapX] > 0) hit = 1;
            }

            if (side === 0) perpWallDist = (mapX - p.x + (1 - stepX) / 2) / rayDirX;
            else perpWallDist = (mapY - p.y + (1 - stepY) / 2) / rayDirY;

            const lineHeight = Math.floor(SCREEN_HEIGHT / perpWallDist);
            const drawStart = Math.max(0, -lineHeight / 2 + SCREEN_HEIGHT / 2);
            const drawEnd = Math.min(SCREEN_HEIGHT - 1, lineHeight / 2 + SCREEN_HEIGHT / 2);

            const wallType = LEVEL_MAP[mapY]?.[mapX] || 1;
            let baseColor = '#555';
            if (wallType === 2) baseColor = '#8B4513';
            if (wallType === 3) baseColor = '#1e3a8a';
            if (wallType === 4) baseColor = '#dc2626';
            
            let darkness = Math.min(0.8, perpWallDist / 20);
            
            ctx.fillStyle = baseColor;
            const stripGrad = ctx.createLinearGradient(0, drawStart, 0, drawEnd);
            stripGrad.addColorStop(0, side === 1 ? '#111' : '#222');
            stripGrad.addColorStop(0.5, baseColor);
            stripGrad.addColorStop(1, side === 1 ? '#111' : '#222');
            ctx.fillStyle = stripGrad;
            ctx.fillRect(x, drawStart, 2, drawEnd - drawStart);
            
            ctx.fillStyle = `rgba(0,0,0,${darkness})`;
            ctx.fillRect(x, drawStart, 2, drawEnd - drawStart);

            zBuffer[x] = perpWallDist;
            zBuffer[x+1] = perpWallDist;
        }

        // Sprites (Enemies & Particles)
        const renderables = [
            ...enemies.current.filter(e => e.state !== 'DEAD').map(e => ({ type: 'ENEMY', dist: ((p.x - e.x)**2 + (p.y - e.y)**2), obj: e })),
            ...particles.current.map(pt => ({ type: 'PARTICLE', dist: ((p.x - pt.x)**2 + (p.y - pt.y)**2), obj: pt }))
        ];
        renderables.sort((a,b) => b.dist - a.dist);

        renderables.forEach(item => {
             const { type, obj } = item;
             const spriteX = obj.x - p.x;
             const spriteY = obj.y - p.y;
             
             const invDet = 1.0 / (p.planeX * Math.sin(p.dir) - Math.cos(p.dir) * p.planeY);
             const transformX = invDet * (Math.sin(p.dir) * spriteX - Math.cos(p.dir) * spriteY);
             const transformY = invDet * (-p.planeY * spriteX + p.planeX * spriteY);
             
             if (transformY <= 0) return;

             const spriteScreenX = Math.floor((SCREEN_WIDTH / 2) * (1 + transformX / transformY));
             const spriteHeight = Math.abs(Math.floor(SCREEN_HEIGHT / transformY));
             
             if (spriteScreenX > 0 && spriteScreenX < SCREEN_WIDTH && transformY < zBuffer[spriteScreenX]) {
                 if (type === 'ENEMY') {
                    const enemy = obj as {x:number, y:number, hp:number, state:'IDLE'|'CHASE'|'DEAD'};
                    const size = spriteHeight * 0.8;
                    const sy = (SCREEN_HEIGHT - size) / 2;
                    ctx.fillStyle = enemy.state === 'CHASE' ? '#dc2626' : '#92400e';
                    ctx.fillRect(spriteScreenX - size/2, sy + size/4, size, size);
                    ctx.fillStyle = '#facc15'; // Eyes
                    ctx.fillRect(spriteScreenX - size/4, sy + size/2, size/5, size/5);
                    ctx.fillRect(spriteScreenX + size/10, sy + size/2, size/5, size/5);
                 } else {
                    const part = obj as Particle;
                    const zOffset = (part.z - 0.5) * spriteHeight; 
                    const size = spriteHeight * 0.1 * part.size;
                    const sy = (SCREEN_HEIGHT) / 2 - zOffset;
                    ctx.save();
                    ctx.translate(spriteScreenX, sy);
                    ctx.rotate(Math.PI / 4);
                    ctx.globalAlpha = part.life;
                    ctx.fillStyle = part.color;
                    ctx.fillRect(-size/2, -size/2, size, size);
                    ctx.restore();
                 }
             }
        });

        // Weapon
        const bobY = Math.sin(bob.current) * 5;
        const bobX = Math.cos(bob.current) * 5;
        
        ctx.save();
        if (equipped.id === 'PISTOL') {
            ctx.fillStyle = '#555';
            ctx.fillRect(SCREEN_WIDTH/2 - 10 + bobX, SCREEN_HEIGHT - 80 + bobY, 20, 80);
        } else if (equipped.id === 'SHOTGUN') {
             ctx.fillStyle = '#333';
             ctx.fillRect(SCREEN_WIDTH/2 - 30 + bobX, SCREEN_HEIGHT - 70 + bobY, 60, 70);
             ctx.fillStyle = '#000';
             ctx.fillRect(SCREEN_WIDTH/2 - 8 + bobX, SCREEN_HEIGHT - 70 + bobY, 16, 70);
        } else if (equipped.id === 'MINIGUN') {
             ctx.fillStyle = '#1f2937';
             ctx.fillRect(SCREEN_WIDTH/2 - 20 + bobX, SCREEN_HEIGHT - 60 + bobY, 40, 60);
             ctx.fillStyle = '#000';
             if (flash.current > 0) ctx.translate((Math.random()-0.5)*2, (Math.random()-0.5)*2);
             ctx.fillRect(SCREEN_WIDTH/2 - 15 + bobX, SCREEN_HEIGHT - 60 + bobY, 10, 60);
             ctx.fillRect(SCREEN_WIDTH/2 + 5 + bobX, SCREEN_HEIGHT - 60 + bobY, 10, 60);
        } else { // Plasma
             ctx.fillStyle = '#22d3ee';
             ctx.fillRect(SCREEN_WIDTH/2 - 15 + bobX, SCREEN_HEIGHT - 80 + bobY, 30, 80);
             ctx.fillStyle = '#fff';
             ctx.fillRect(SCREEN_WIDTH/2 - 5 + bobX, SCREEN_HEIGHT - 80 + bobY, 10, 80);
        }

        if (flash.current > 0) {
            ctx.fillStyle = equipped.id === 'PLASMA' ? '#0ff' : '#ff0';
            ctx.beginPath(); ctx.arc(SCREEN_WIDTH/2 + bobX, SCREEN_HEIGHT - 90 + bobY, 20, 0, Math.PI*2); ctx.fill();
        }
        ctx.restore();
    };

    const renderMinimap = () => {
        const ctx = minimapRef.current?.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, 100, 100);
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0,0,100,100);
        
        const cellSize = 100 / MAP_SIZE;
        for(let y=0; y<MAP_SIZE; y++) {
            for(let x=0; x<MAP_SIZE; x++) {
                if (LEVEL_MAP[y] && LEVEL_MAP[y][x] > 0) {
                    ctx.fillStyle = '#555'; ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
                }
            }
        }
        const p = player.current;
        ctx.fillStyle = '#0f0'; ctx.fillRect(p.x * cellSize - 1, p.y * cellSize - 1, 2, 2);
        ctx.fillStyle = '#f00';
        enemies.current.forEach(e => { if(e.state !== 'DEAD') ctx.fillRect(e.x * cellSize - 1, e.y * cellSize - 1, 2, 2); });
    };

    const buyWeapon = (w: typeof WEAPONS[0]) => {
        if (coins >= w.cost) {
            setCoins(c => c - w.cost);
            setOwnedWeapons(prev => [...prev, w.id]);
        }
    };

    return (
        <div className="relative w-full h-full bg-black flex items-center justify-center">
            {gameState === 'MENU' && (
                <div className="absolute inset-0 bg-black/90 z-20 flex flex-col items-center justify-center animate-in zoom-in">
                    <h1 className="text-6xl font-black text-red-600 mb-4 italic">HELL RUN</h1>
                    <div className="flex gap-4">
                        <button onClick={initGame} className="px-10 py-4 bg-white text-black font-black text-xl rounded hover:scale-105">START</button>
                        <button onClick={() => setGameState('SHOP')} className="px-10 py-4 bg-gray-800 text-white font-black text-xl rounded border border-white/20">ARMORY</button>
                    </div>
                </div>
            )}

            {gameState === 'SHOP' && (
                <div className="absolute inset-0 bg-slate-900 z-20 p-8 flex flex-col items-center">
                    <h2 className="text-4xl text-white font-black mb-8">WEAPON CACHE ({coins} 🪙)</h2>
                    <div className="grid grid-cols-2 gap-6 w-full max-w-4xl">
                        {WEAPONS.map(w => (
                            <div key={w.id} className="bg-gray-800 p-4 rounded-xl border border-white/10 flex flex-col">
                                <div className="flex justify-between items-center mb-2">
                                    <h3 className="text-xl font-bold text-white">{w.name}</h3>
                                    <div className="w-8 h-8 rounded" style={{backgroundColor: w.color}}></div>
                                </div>
                                <div className="text-xs text-gray-400 mb-4">DMG: {w.damage} | SPD: {1000/w.fireRate}/s</div>
                                {ownedWeapons.includes(w.id) ? (
                                    <button onClick={() => setEquipped(w)} className={`w-full py-2 rounded font-bold ${equipped.id===w.id ? 'bg-green-600 text-white' : 'bg-gray-600 text-gray-300'}`}>
                                        {equipped.id===w.id ? 'EQUIPPED' : 'EQUIP'}
                                    </button>
                                ) : (
                                    <button onClick={() => buyWeapon(w)} className="w-full py-2 bg-yellow-600 text-white font-bold rounded hover:bg-yellow-500">
                                        BUY {w.cost}
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                    <button onClick={() => setGameState('MENU')} className="mt-8 px-8 py-3 bg-white text-black font-bold rounded">BACK</button>
                </div>
            )}

            <canvas ref={canvasRef} className="w-full h-full image-pixelated" style={{imageRendering: 'pixelated'}} />
            
            {gameState === 'PLAYING' && (
                <>
                    <div className="absolute bottom-0 w-full h-16 bg-neutral-900 border-t-4 border-neutral-700 flex items-center justify-around p-4 font-mono text-white z-10">
                        <div className="text-xl font-bold text-red-500">HP {hud.hp}</div>
                        <div className="text-xl font-bold text-yellow-500">AMMO {hud.ammo}</div>
                        <div className="text-xl font-bold text-blue-400">{equipped.name}</div>
                    </div>
                    <canvas ref={minimapRef} width={100} height={100} className="absolute top-4 right-4 border-2 border-white/20 rounded opacity-70" />
                    {message && <div className="absolute top-1/3 w-full text-center text-4xl font-black text-cyan-400 drop-shadow-lg animate-ping">{message}</div>}
                </>
            )}
        </div>
    );
};
