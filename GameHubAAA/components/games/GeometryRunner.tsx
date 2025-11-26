
import React, { useRef, useEffect, useState, useCallback } from 'react';

const SKINS = [
    { id: 'CUBE', name: 'Square', color: '#10b981', cost: 0 },
    { id: 'NEON', name: 'Neon Edge', color: '#06b6d4', cost: 200 },
    { id: 'FIRE', name: 'Magma', color: '#ef4444', cost: 500 },
];

interface Props {
    coins: number;
    setCoins: React.Dispatch<React.SetStateAction<number>>;
}

export const GeometryRunner: React.FC<Props> = ({ coins, setCoins }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'GAMEOVER' | 'SHOP'>('MENU');
  const [score, setScore] = useState(0);
  const [currentSkin, setCurrentSkin] = useState(SKINS[0]);
  
  // Constants
  const GRAVITY = 0.7;
  const FLY_GRAVITY = 0.3;
  const JUMP_FORCE = -13; 
  const FLY_FORCE = -4;

  const playerRef = useRef({ x: 100, y: 200, dy: 0, w: 30, h: 30, grounded: false, rotation: 0, mode: 'CUBE' });
  const obstaclesRef = useRef<{x: number, y: number, w: number, h: number, type: 'BLOCK' | 'SPIKE'}[]>([]);
  const speedRef = useRef(6);
  const progressRef = useRef(0);
  const reqRef = useRef(0);

  useEffect(() => {
      const handleKey = (e: KeyboardEvent) => {
          if (e.key === 'ArrowUp' || e.key === ' ') action();
      };
      window.addEventListener('keydown', handleKey);
      return () => window.removeEventListener('keydown', handleKey);
  }, [gameState]);

  const action = useCallback(() => {
    if (gameState === 'MENU' || gameState === 'GAMEOVER') {
        startGame();
    } else {
        const p = playerRef.current;
        if (p.mode === 'CUBE' && p.grounded) {
            p.dy = JUMP_FORCE;
            p.grounded = false;
        } else if (p.mode === 'SHIP') {
            p.dy = FLY_FORCE;
        }
    }
  }, [gameState]);

  const startGame = () => {
    playerRef.current = { x: 100, y: 300, dy: 0, w: 30, h: 30, grounded: true, rotation: 0, mode: 'CUBE' };
    obstaclesRef.current = [];
    setScore(0);
    speedRef.current = 6;
    progressRef.current = 0;
    setGameState('PLAYING');
    animate();
  };

  const animate = () => {
      if (gameState !== 'PLAYING') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Logic
      const p = playerRef.current;
      
      if (progressRef.current > 50 && progressRef.current < 51) {
          p.mode = 'SHIP';
          p.y = 200;
          p.dy = 0;
      }
      
      p.dy += p.mode === 'CUBE' ? GRAVITY : FLY_GRAVITY;
      p.y += p.dy;

      const groundY = canvas.height - 50;
      if (p.y > groundY - p.h) {
          p.y = groundY - p.h;
          p.dy = 0;
          p.grounded = true;
          p.rotation = Math.round(p.rotation / (Math.PI/2)) * (Math.PI/2);
      } else {
          p.grounded = false;
          if (p.mode === 'CUBE') p.rotation += 0.1;
          else p.rotation = p.dy * 0.1;
      }

      if (p.mode === 'SHIP' && p.y < 0) { p.y = 0; p.dy = 0; }

      progressRef.current += 0.05;
      setScore(Math.floor(progressRef.current * 10));

      if (Math.random() < 0.02) {
          const yPos = p.mode === 'SHIP' ? Math.random() * (groundY - 100) : groundY;
          obstaclesRef.current.push({
              x: canvas.width + 50,
              y: p.mode === 'SHIP' ? yPos : yPos - (Math.random() > 0.5 ? 30 : 0),
              w: 30, h: 30,
              type: Math.random() > 0.5 ? 'SPIKE' : 'BLOCK'
          });
      }

      // Render
      ctx.fillStyle = '#111827';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      
      ctx.strokeStyle = '#1f2937';
      const offset = (Date.now() / 5) % 40;
      for(let x=-offset; x<canvas.width; x+=40) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,canvas.height); ctx.stroke(); }

      ctx.fillStyle = p.mode === 'SHIP' ? '#ec4899' : '#6366f1';
      ctx.fillRect(0, groundY, canvas.width, 50);

      for (let i = obstaclesRef.current.length - 1; i >= 0; i--) {
          const o = obstaclesRef.current[i];
          o.x -= speedRef.current;
          ctx.fillStyle = o.type === 'SPIKE' ? '#ef4444' : '#fbbf24';
          if (o.type === 'SPIKE') {
              ctx.beginPath(); ctx.moveTo(o.x, o.y+30); ctx.lineTo(o.x+15, o.y); ctx.lineTo(o.x+30, o.y+30); ctx.fill();
          } else {
              ctx.fillRect(o.x, o.y, o.w, o.h);
          }

          if (p.x < o.x + o.w - 5 && p.x + p.w > o.x + 5 && p.y < o.y + o.h - 5 && p.y + p.h > o.y + 5) {
              setGameState('GAMEOVER');
          }
          if (o.x < -50) obstaclesRef.current.splice(i, 1);
      }

      ctx.save();
      ctx.translate(p.x + p.w/2, p.y + p.h/2);
      ctx.rotate(p.rotation);
      ctx.fillStyle = currentSkin.color;
      ctx.shadowBlur = 15; ctx.shadowColor = currentSkin.color;
      if (p.mode === 'CUBE') ctx.fillRect(-15, -15, 30, 30);
      else {
          ctx.beginPath(); ctx.moveTo(15,0); ctx.lineTo(-10, 10); ctx.lineTo(-10, -10); ctx.fill();
      }
      ctx.restore();

      ctx.fillStyle = '#fff';
      ctx.font = '20px Arial';
      ctx.fillText(`SCORE: ${score}`, 20, 30);

      reqRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
      return () => cancelAnimationFrame(reqRef.current);
  }, []);

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-black">
        <canvas ref={canvasRef} width={800} height={400} className="bg-gray-900 rounded-xl border-4 border-white/10" />
        
        {gameState === 'MENU' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white z-10">
                <h1 className="text-5xl font-black mb-4">GEOMETRY RUNNER</h1>
                <button onClick={startGame} className="px-8 py-3 bg-white text-black font-bold rounded mb-4">START</button>
                <button onClick={() => setGameState('SHOP')} className="px-8 py-3 bg-purple-600 text-white font-bold rounded">SKINS</button>
            </div>
        )}

        {gameState === 'SHOP' && (
            <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center z-20">
                <h2 className="text-3xl text-white font-bold mb-4">SKIN SHOP ({coins} 🪙)</h2>
                <div className="flex gap-4">
                    {SKINS.map(s => (
                        <div key={s.id} onClick={() => setCurrentSkin(s)} className={`p-4 border-2 cursor-pointer ${currentSkin.id===s.id?'border-green-500':'border-gray-600'}`}>
                            <div className="w-10 h-10 mb-2" style={{backgroundColor: s.color}}></div>
                            <div className="text-white text-xs">{s.name}</div>
                        </div>
                    ))}
                </div>
                <button onClick={() => setGameState('MENU')} className="mt-8 px-6 py-2 bg-white text-black font-bold rounded">BACK</button>
            </div>
        )}

        {gameState === 'GAMEOVER' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/80 text-white z-10">
                <h1 className="text-4xl font-black">CRASHED</h1>
                <button onClick={startGame} className="mt-4 px-4 py-2 bg-white text-black rounded">RETRY</button>
            </div>
        )}
    </div>
  );
};
