
import React, { useRef, useEffect, useState } from 'react';

interface Props {
    coins: number;
    setCoins: React.Dispatch<React.SetStateAction<number>>;
}

interface ShipStats { id: string; name: string; speed: number; turn: number; fireRate: number; color: string; cost: number; }

const SHIPS: ShipStats[] = [
    { id: 'SCOUT', name: 'Void Scout', speed: 0.15, turn: 0.1, fireRate: 20, color: '#06b6d4', cost: 0 },
    { id: 'INTERCEPTOR', name: 'Interceptor', speed: 0.25, turn: 0.15, fireRate: 15, color: '#f472b6', cost: 500 },
    { id: 'HEAVY', name: 'Star Destroyer', speed: 0.1, turn: 0.08, fireRate: 5, color: '#ef4444', cost: 1500 },
];

export const SpaceAssault: React.FC<Props> = ({ coins, setCoins }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'GAMEOVER' | 'HANGAR'>('START');
  const [currentShip, setCurrentShip] = useState(SHIPS[0]);
  const [ownedShips, setOwnedShips] = useState(['SCOUT']);
  const [blasterLvl, setBlasterLvl] = useState(1);

  // Game Entities
  const ship = useRef({ x: 0, y: 0, rot: 0, velX: 0, velY: 0 });
  const bullets = useRef<{x: number, y: number, vx: number, vy: number, life: number}[]>([]);
  const asteroids = useRef<{x: number, y: number, vx: number, vy: number, size: number, type: 'ROCK'|'CHASER'}[]>([]);
  const particles = useRef<{x: number, y: number, vx: number, vy: number, life: number, color: string}[]>([]);
  const stars = useRef<{x:number, y:number, size:number, speed:number}[]>([]);

  const reqRef = useRef<number>(0);
  const keys = useRef<Record<string, boolean>>({});
  const frame = useRef(0);

  const initGame = () => {
     if (!canvasRef.current) return;
     const w = canvasRef.current.width;
     const h = canvasRef.current.height;
     
     ship.current = { x: w/2, y: h/2, rot: 0, velX: 0, velY: 0 };
     bullets.current = [];
     asteroids.current = [];
     particles.current = [];
     setScore(0);
     frame.current = 0;
     
     // Init Stars
     stars.current = Array.from({length: 100}, () => ({
         x: Math.random() * w, y: Math.random() * h,
         size: Math.random() * 2, speed: Math.random() * 0.5
     }));
     
     setGameState('PLAYING');
  };

  const spawnAsteroid = (canvas: HTMLCanvasElement) => {
      const side = Math.floor(Math.random() * 4);
      let x = 0, y = 0;
      if (side === 0) { x = Math.random() * canvas.width; y = -50; }
      if (side === 1) { x = canvas.width + 50; y = Math.random() * canvas.height; }
      if (side === 2) { x = Math.random() * canvas.width; y = canvas.height + 50; }
      if (side === 3) { x = -50; y = Math.random() * canvas.height; }

      // Velocity towards centerish
      const angle = Math.atan2(canvas.height/2 - y, canvas.width/2 - x) + (Math.random() - 0.5);
      const speed = 1 + Math.random() * 2;
      const type = Math.random() > 0.8 ? 'CHASER' : 'ROCK';

      asteroids.current.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 20 + Math.random() * 30,
          type
      });
  };

  const createExplosion = (x: number, y: number, color: string) => {
      for(let i=0; i<15; i++) {
          particles.current.push({
              x, y,
              vx: (Math.random() - 0.5) * 6,
              vy: (Math.random() - 0.5) * 6,
              life: 1.0,
              color
          });
      }
  };

  const update = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (gameState !== 'PLAYING') {
        if (gameState === 'START' || gameState === 'HANGAR') {
             // Simple star animation in bg
             ctx.fillStyle = '#000'; ctx.fillRect(0,0,canvas.width, canvas.height);
             ctx.fillStyle = '#fff'; stars.current.forEach(s => ctx.fillRect(s.x, s.y, s.size, s.size));
        }
        reqRef.current = requestAnimationFrame(update);
        return;
      }

      frame.current++;

      // Logic
      // Ship Control
      if (keys.current['ArrowLeft']) ship.current.rot -= currentShip.turn;
      if (keys.current['ArrowRight']) ship.current.rot += currentShip.turn;
      if (keys.current['ArrowUp']) {
          ship.current.velX += Math.cos(ship.current.rot) * currentShip.speed;
          ship.current.velY += Math.sin(ship.current.rot) * currentShip.speed;
          // Thruster particles
          particles.current.push({
             x: ship.current.x - Math.cos(ship.current.rot) * 10,
             y: ship.current.y - Math.sin(ship.current.rot) * 10,
             vx: (Math.random() - 0.5),
             vy: (Math.random() - 0.5),
             life: 0.5,
             color: '#f59e0b'
          });
      }
      if (keys.current['Space'] && frame.current % currentShip.fireRate === 0) shoot();

      ship.current.x += ship.current.velX;
      ship.current.y += ship.current.velY;
      ship.current.velX *= 0.99; // friction
      ship.current.velY *= 0.99;

      // Screen wrap
      if (ship.current.x < 0) ship.current.x = canvas.width;
      if (ship.current.x > canvas.width) ship.current.x = 0;
      if (ship.current.y < 0) ship.current.y = canvas.height;
      if (ship.current.y > canvas.height) ship.current.y = 0;

      // Stars Parallax
      stars.current.forEach(s => {
          s.x -= ship.current.velX * s.speed;
          s.y -= ship.current.velY * s.speed;
          if (s.x < 0) s.x = canvas.width;
          if (s.x > canvas.width) s.x = 0;
          if (s.y < 0) s.y = canvas.height;
          if (s.y > canvas.height) s.y = 0;
      });

      // Bullets
      bullets.current.forEach(b => {
          b.x += b.vx;
          b.y += b.vy;
          b.life -= 0.02;
      });
      bullets.current = bullets.current.filter(b => b.life > 0);

      // Asteroids
      if (Math.random() < 0.02 + (score * 0.00001)) spawnAsteroid(canvas);
      asteroids.current.forEach(a => {
          // Chaser Logic
          if (a.type === 'CHASER') {
              const angle = Math.atan2(ship.current.y - a.y, ship.current.x - a.x);
              a.vx += Math.cos(angle) * 0.05;
              a.vy += Math.sin(angle) * 0.05;
              // Clamp speed
              const spd = Math.hypot(a.vx, a.vy);
              if (spd > 3) { a.vx *= 0.9; a.vy *= 0.9; }
          }
          a.x += a.vx;
          a.y += a.vy;
      });

      // Collisions
      // Bullet vs Asteroid
      for (let i = bullets.current.length - 1; i >= 0; i--) {
          for (let j = asteroids.current.length - 1; j >= 0; j--) {
              const b = bullets.current[i];
              const a = asteroids.current[j];
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const dist = Math.sqrt(dx*dx + dy*dy);
              
              if (dist < a.size) {
                  createExplosion(a.x, a.y, a.type === 'CHASER' ? '#ef4444' : '#a855f7');
                  asteroids.current.splice(j, 1);
                  bullets.current.splice(i, 1);
                  const pts = a.type === 'CHASER' ? 250 : 100;
                  setScore(s => s + pts);
                  setCoins(c => c + Math.ceil(pts/100));
                  break;
              }
          }
      }

      // Ship vs Asteroid
      for (let a of asteroids.current) {
          const dx = ship.current.x - a.x;
          const dy = ship.current.y - a.y;
          if (Math.sqrt(dx*dx + dy*dy) < a.size + 10) {
              setGameState('GAMEOVER');
              createExplosion(ship.current.x, ship.current.y, '#ef4444');
          }
      }

      // Draw
      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Stars
      ctx.fillStyle = '#fff';
      stars.current.forEach(s => ctx.fillRect(s.x, s.y, s.size, s.size));

      // Draw Ship
      ctx.save();
      ctx.translate(ship.current.x, ship.current.y);
      ctx.rotate(ship.current.rot);
      
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(-10, 10);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-10, -10);
      ctx.closePath();
      
      ctx.strokeStyle = currentShip.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#000';
      ctx.fill();
      
      ctx.restore();

      // Draw Bullets
      ctx.fillStyle = '#facc15';
      bullets.current.forEach(b => {
          ctx.beginPath(); ctx.arc(b.x, b.y, blasterLvl > 2 ? 5 : 3, 0, Math.PI*2); ctx.fill();
      });

      // Draw Asteroids
      asteroids.current.forEach(a => {
          ctx.strokeStyle = a.type === 'CHASER' ? '#ef4444' : '#a855f7';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(a.x, a.y, a.size, 0, Math.PI*2);
          ctx.stroke();
          if (a.type === 'CHASER') {
              ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
              ctx.fill();
          }
      });

      // Draw Particles
      particles.current.forEach(p => {
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.05;
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, 2, 2);
          ctx.globalAlpha = 1.0;
      });
      particles.current = particles.current.filter(p => p.life > 0);

      reqRef.current = requestAnimationFrame(update);
  };

  useEffect(() => {
      const handleDown = (e: KeyboardEvent) => { keys.current[e.code] = true; };
      const handleUp = (e: KeyboardEvent) => { keys.current[e.code] = false; };
      window.addEventListener('keydown', handleDown);
      window.addEventListener('keyup', handleUp);
      reqRef.current = requestAnimationFrame(update);
      return () => {
          window.removeEventListener('keydown', handleDown);
          window.removeEventListener('keyup', handleUp);
          cancelAnimationFrame(reqRef.current);
      }
  }, [gameState, currentShip]);

  const shoot = () => {
      const s = ship.current;
      const speed = blasterLvl > 1 ? 15 : 10;
      const count = currentShip.id === 'HEAVY' ? 3 : 1;
      
      for(let i=0; i<count; i++) {
          const offset = (i - (count-1)/2) * 0.2;
          bullets.current.push({
              x: s.x + Math.cos(s.rot) * 15,
              y: s.y + Math.sin(s.rot) * 15,
              vx: Math.cos(s.rot + offset) * speed,
              vy: Math.sin(s.rot + offset) * speed,
              life: 1.0
          });
      }
  };

  const buyShip = (s: ShipStats) => {
      if (coins >= s.cost) {
          setCoins(c => c - s.cost);
          setOwnedShips(prev => [...prev, s.id]);
      }
  };

  return (
    <div className="relative w-full h-full bg-black flex items-center justify-center">
        <canvas ref={canvasRef} width={800} height={600} className="max-w-full bg-nexus-950 border border-indigo-900/50 rounded-xl shadow-2xl" />
        <div className="absolute top-4 left-4 text-2xl font-mono text-indigo-400 font-bold">SCORE: {score}</div>
        <div className="absolute top-4 right-4 text-xl font-bold text-yellow-400">{coins} 🪙</div>
        
        {gameState === 'START' && (
             <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-10 backdrop-blur-sm animate-in zoom-in">
                 <h2 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-600 mb-6 italic">VOID ASSAULT</h2>
                 <div className="flex gap-4">
                     <button onClick={initGame} className="px-8 py-4 bg-indigo-600 text-white font-bold rounded-xl shadow-[0_0_20px_#4f46e5] hover:scale-105 transition-all">LAUNCH</button>
                     <button onClick={() => setGameState('HANGAR')} className="px-8 py-4 bg-gray-800 border border-white/20 text-white font-bold rounded-xl hover:bg-gray-700">HANGAR</button>
                 </div>
             </div>
        )}

        {gameState === 'HANGAR' && (
            <div className="absolute inset-0 bg-slate-900 z-20 p-8 flex flex-col items-center overflow-y-auto">
                <h2 className="text-4xl text-white font-black mb-8">SHIP HANGAR</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl">
                    {SHIPS.map(s => (
                        <div key={s.id} className={`bg-gray-800 p-6 rounded-xl border-2 ${currentShip.id===s.id ? 'border-green-500' : 'border-gray-600'} flex flex-col items-center`}>
                            <div className="w-16 h-16 mb-4 flex items-center justify-center" style={{color: s.color}}>🚀</div>
                            <h3 className="text-xl font-bold text-white">{s.name}</h3>
                            <div className="text-xs text-gray-400 mb-4">Speed: {s.speed*100} | Fire: {30-s.fireRate}</div>
                            {ownedShips.includes(s.id) ? (
                                <button onClick={() => setCurrentShip(s)} className={`px-4 py-2 rounded font-bold ${currentShip.id===s.id ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-300'}`}>{currentShip.id===s.id ? 'EQUIPPED' : 'EQUIP'}</button>
                            ) : (
                                <button onClick={() => buyShip(s)} className="px-4 py-2 bg-yellow-600 text-white rounded font-bold">BUY {s.cost}</button>
                            )}
                        </div>
                    ))}
                </div>
                <div className="mt-8 bg-black/40 p-6 rounded-xl border border-white/10">
                    <h3 className="text-white font-bold mb-2">Blaster Upgrade</h3>
                    <div className="flex items-center gap-4">
                        <span className="text-gray-300">Level {blasterLvl}</span>
                        <button onClick={() => { if(coins>=1000){ setCoins(c=>c-1000); setBlasterLvl(l=>l+1); }}} className="px-4 py-1 bg-blue-600 text-white text-xs rounded font-bold">UPGRADE (1000)</button>
                    </div>
                </div>
                <button onClick={() => setGameState('START')} className="mt-8 px-8 py-3 bg-white text-black font-bold rounded">BACK</button>
            </div>
        )}

         {gameState === 'GAMEOVER' && (
             <div className="absolute inset-0 bg-red-900/80 flex flex-col items-center justify-center z-10 backdrop-blur-sm animate-in fade-in">
                 <h2 className="text-4xl font-bold text-white mb-4">MISSION FAILED</h2>
                 <p className="text-xl text-red-200 mb-8">Score: {score}</p>
                 <div className="flex gap-4">
                     <button onClick={initGame} className="px-6 py-3 bg-white text-black font-bold rounded">RETRY</button>
                     <button onClick={() => setGameState('START')} className="px-6 py-3 bg-black text-white font-bold rounded border border-white/20">MENU</button>
                 </div>
             </div>
        )}
    </div>
  );
};
