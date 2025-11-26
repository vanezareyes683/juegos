
import React, { useRef, useEffect, useState } from 'react';

interface Props {
    coins: number;
    setCoins: React.Dispatch<React.SetStateAction<number>>;
}

interface PowerUp { x: number; y: number; type: 'WIDE' | 'MULTI' | 'LASER'; active: boolean; }

export const CyberBricks: React.FC<Props> = ({ coins, setCoins }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'GAMEOVER' | 'WIN' | 'SHOP'>('START');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  
  // Upgrades
  const [upgrades, setUpgrades] = useState({ width: 1, laser: false });

  const reqRef = useRef<number>(0);
  
  // Game State Refs
  const paddleRef = useRef({ x: 0, width: 100, height: 10, color: '#22d3ee' });
  const ballsRef = useRef<{x: number, y: number, dx: number, dy: number, radius: number, active: boolean}[]>([]);
  const bricksRef = useRef<{x: number, y: number, status: number, color: string}[]>([]);
  const powerupsRef = useRef<PowerUp[]>([]);

  // Constants
  const BRICK_ROW_COUNT = 5;
  const BRICK_COL_COUNT = 8;
  const BRICK_PADDING = 10;
  const BRICK_OFFSET_TOP = 50;
  const BRICK_OFFSET_LEFT = 35;
  const BRICK_HEIGHT = 20;

  const initGame = (lvl: number) => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    
    const w = 100 + (upgrades.width * 20);
    paddleRef.current = { x: (canvas.width - w) / 2, width: w, height: 10, color: '#22d3ee' };
    
    // Reset Balls
    ballsRef.current = [{ 
        x: canvas.width / 2, 
        y: canvas.height - 30, 
        dx: 4 * (Math.random() > 0.5 ? 1 : -1), 
        dy: -4, 
        radius: 6, 
        active: true
    }];

    powerupsRef.current = [];

    const bricks = [];
    const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6'];
    const brickWidth = (canvas.width - (BRICK_OFFSET_LEFT * 2) - (BRICK_PADDING * (BRICK_COL_COUNT - 1))) / BRICK_COL_COUNT;

    // Level Layouts
    for(let r=0; r<BRICK_ROW_COUNT; r++) {
        for(let c=0; c<BRICK_COL_COUNT; c++) {
            let exists = true;
            if (lvl === 2) exists = (r + c) % 2 === 0; // Checkerboard
            if (lvl === 3) exists = r !== 2 || c === 0 || c === 7; // Tunnel

            if (exists) {
                bricks.push({
                    x: (c * (brickWidth + BRICK_PADDING)) + BRICK_OFFSET_LEFT,
                    y: (r * (BRICK_HEIGHT + BRICK_PADDING)) + BRICK_OFFSET_TOP,
                    status: 1,
                    color: colors[r % colors.length]
                });
            }
        }
    }
    bricksRef.current = bricks;
    if (lvl === 1) setLives(3);
    if (lvl === 1) setScore(0);
  };

  const update = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Bricks
    const brickWidth = (canvas.width - (BRICK_OFFSET_LEFT * 2) - (BRICK_PADDING * (BRICK_COL_COUNT - 1))) / BRICK_COL_COUNT;
    let activeBricks = 0;

    bricksRef.current.forEach(b => {
        if (b.status === 1) {
            activeBricks++;
            ctx.fillStyle = b.color;
            ctx.shadowColor = b.color;
            ctx.shadowBlur = 10;
            ctx.fillRect(b.x, b.y, brickWidth, BRICK_HEIGHT);
            ctx.shadowBlur = 0;
        }
    });

    if (activeBricks === 0 && gameState === 'PLAYING') {
        if (level < 3) {
            setLevel(l => l + 1);
            initGame(level + 1);
        } else {
            setGameState('WIN');
        }
    }

    if (gameState === 'PLAYING') {
        const paddle = paddleRef.current;

        // Balls
        let ballsActive = 0;
        ballsRef.current.forEach(ball => {
            if (!ball.active) return;
            ballsActive++;

            ball.x += ball.dx;
            ball.y += ball.dy;

            // Wall Collision
            if (ball.x + ball.dx > canvas.width - ball.radius || ball.x + ball.dx < ball.radius) {
                ball.dx = -ball.dx;
            }
            if (ball.y + ball.dy < ball.radius) {
                ball.dy = -ball.dy;
            } else if (ball.y + ball.dy > canvas.height - ball.radius) {
                if (ball.x > paddle.x && ball.x < paddle.x + paddle.width) {
                    // Paddle Hit
                    ball.dy = -Math.abs(ball.dy);
                    const hitPoint = ball.x - (paddle.x + paddle.width / 2);
                    ball.dx = hitPoint * 0.3; 
                } else {
                    ball.active = false;
                }
            }

            // Brick Collision
            bricksRef.current.forEach(b => {
                if (b.status === 1) {
                    if (ball.x > b.x && ball.x < b.x + brickWidth && ball.y > b.y && ball.y < b.y + BRICK_HEIGHT) {
                        ball.dy = -ball.dy;
                        b.status = 0;
                        setScore(prev => prev + 100);
                        setCoins(c => c + 1);
                        // Spawn Powerup?
                        if (Math.random() < 0.1) {
                            powerupsRef.current.push({
                                x: b.x + brickWidth/2, y: b.y, 
                                type: Math.random() > 0.5 ? 'WIDE' : 'MULTI',
                                active: true
                            });
                        }
                    }
                }
            });
        });

        if (ballsActive === 0) {
            setLives(prev => {
                const newLives = prev - 1;
                if (newLives === 0) setGameState('GAMEOVER');
                else {
                    // Reset 1 ball
                    ballsRef.current = [{ x: canvas.width / 2, y: canvas.height - 30, dx: 4, dy: -4, radius: 6, active: true }];
                    paddleRef.current.x = (canvas.width - paddleRef.current.width) / 2;
                }
                return newLives;
            });
        }

        // Powerups
        for (let i=powerupsRef.current.length-1; i>=0; i--) {
            const p = powerupsRef.current[i];
            p.y += 2;
            if (p.y > canvas.height) {
                powerupsRef.current.splice(i, 1);
            } else if (p.active && p.y > canvas.height - 30 && p.x > paddle.x && p.x < paddle.x + paddle.width) {
                // Collect
                if (p.type === 'WIDE') paddle.width += 20;
                if (p.type === 'MULTI') {
                    ballsRef.current.push({ ...ballsRef.current[0], dx: -3, active: true });
                    ballsRef.current.push({ ...ballsRef.current[0], dx: 3, active: true });
                }
                powerupsRef.current.splice(i, 1);
            }
        }

        // Draw Balls
        ctx.fillStyle = '#fff';
        ballsRef.current.forEach(ball => {
            if (!ball.active) return;
            ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2); ctx.fill();
        });

        // Draw Powerups
        powerupsRef.current.forEach(p => {
            ctx.fillStyle = p.type === 'WIDE' ? '#3b82f6' : '#facc15';
            ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = '#000';
            ctx.font = '10px Arial'; ctx.textAlign = 'center';
            ctx.fillText(p.type[0], p.x, p.y+3);
        });

        // Draw Paddle
        ctx.fillStyle = paddle.color;
        ctx.shadowColor = paddle.color;
        ctx.shadowBlur = 15;
        ctx.fillRect(paddle.x, canvas.height - paddle.height - 10, paddle.width, paddle.height);
        ctx.shadowBlur = 0;
        
        if (upgrades.laser) {
            ctx.strokeStyle = 'rgba(255,0,0,0.3)';
            ctx.setLineDash([5, 5]);
            ctx.beginPath(); ctx.moveTo(paddle.x + paddle.width/2, canvas.height-20); ctx.lineTo(paddle.x+paddle.width/2, 0); ctx.stroke();
            ctx.setLineDash([]);
        }
    }

    reqRef.current = requestAnimationFrame(update);
  };

  useEffect(() => {
    reqRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(reqRef.current);
  }, [gameState]);

  // Mouse Control
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
        if (!canvasRef.current) return;
        const rect = canvasRef.current.getBoundingClientRect();
        const relativeX = (e.clientX - rect.left) * (canvasRef.current.width / rect.width);
        if (relativeX > 0 && relativeX < canvasRef.current.width) {
            paddleRef.current.x = relativeX - paddleRef.current.width / 2;
        }
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const buyUpgrade = (type: 'WIDTH' | 'LASER', cost: number) => {
      if (coins >= cost) {
          setCoins(c => c - cost);
          if (type === 'WIDTH') setUpgrades(u => ({ ...u, width: u.width + 1 }));
          if (type === 'LASER') setUpgrades(u => ({ ...u, laser: true }));
      }
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-gray-900">
        <canvas 
            ref={canvasRef} 
            width={800} 
            height={500} 
            className="bg-black border border-blue-500/30 rounded-xl shadow-2xl max-w-full max-h-full"
        />
        
        <div className="absolute top-4 left-8 text-blue-400 font-mono font-bold text-xl">SCORE: {score}</div>
        <div className="absolute top-4 right-8 text-red-400 font-mono font-bold text-xl">LIVES: {lives}</div>
        <div className="absolute top-4 left-1/2 -translate-x-1/2 text-yellow-400 font-bold">LEVEL {level}</div>

        {gameState === 'START' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-10 animate-in zoom-in">
                <h2 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300 mb-6 italic">CYBER BRICKS</h2>
                <div className="flex gap-4">
                    <button onClick={() => { initGame(1); setGameState('PLAYING'); }} className="px-10 py-4 bg-blue-600 text-white rounded-xl font-bold text-2xl hover:scale-105">PLAY</button>
                    <button onClick={() => setGameState('SHOP')} className="px-10 py-4 bg-purple-600 text-white rounded-xl font-bold text-2xl hover:scale-105">SHOP</button>
                </div>
            </div>
        )}

        {gameState === 'SHOP' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 z-20 p-8">
                <h2 className="text-4xl font-black text-white mb-8">UPGRADE PADDLE ({coins} 🪙)</h2>
                <div className="grid grid-cols-2 gap-8">
                    <div className="bg-gray-800 p-6 rounded-xl border border-white/10 text-center">
                        <h3 className="text-xl text-white font-bold mb-2">WIDER PADDLE</h3>
                        <p className="text-gray-400 mb-4">Level {upgrades.width}</p>
                        <button onClick={() => buyUpgrade('WIDTH', 200)} className="bg-yellow-600 text-white px-6 py-2 rounded font-bold">BUY (200)</button>
                    </div>
                    <div className="bg-gray-800 p-6 rounded-xl border border-white/10 text-center">
                        <h3 className="text-xl text-white font-bold mb-2">LASER SIGHT</h3>
                        <p className="text-gray-400 mb-4">{upgrades.laser ? 'OWNED' : 'Aim Assist'}</p>
                        <button onClick={() => buyUpgrade('LASER', 500)} disabled={upgrades.laser} className="bg-yellow-600 text-white px-6 py-2 rounded font-bold disabled:opacity-50">
                            {upgrades.laser ? 'ACTIVE' : 'BUY (500)'}
                        </button>
                    </div>
                </div>
                <button onClick={() => setGameState('START')} className="mt-8 px-8 py-3 bg-white text-black font-bold rounded">BACK</button>
            </div>
        )}

        {(gameState === 'GAMEOVER' || gameState === 'WIN') && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/90 z-10">
                 <div className="text-center">
                    <h2 className={`text-6xl font-bold mb-4 ${gameState === 'WIN' ? 'text-green-500' : 'text-red-500'}`}>
                        {gameState === 'WIN' ? 'SYSTEM CLEARED' : 'GAME OVER'}
                    </h2>
                    <p className="text-white mb-8 text-2xl">Final Score: {score}</p>
                    <button onClick={() => setGameState('START')} className="px-8 py-3 bg-white text-black font-bold rounded text-xl">MENU</button>
                </div>
            </div>
        )}
    </div>
  );
};
