
import React, { useRef, useEffect, useState } from 'react';

// 0=Empty, 1=Wall, 2=Pellet, 3=Power, 4=Door
const LEVEL_1 = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
    [1,3,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,3,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,2,1],
    [1,2,2,2,2,1,2,2,2,4,2,2,2,1,2,2,2,2,1],
    [1,1,1,1,2,1,1,1,0,0,0,1,1,1,2,1,1,1,1],
    [0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0],
    [1,1,1,1,2,1,0,1,1,0,1,1,0,1,2,1,1,1,1],
    [1,2,2,2,2,2,2,1,0,0,0,1,2,2,2,2,2,2,1],
    [1,2,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,2,1],
    [1,2,2,1,2,2,2,2,2,1,2,2,2,2,2,1,2,2,1],
    [1,1,2,1,2,1,1,1,2,1,2,1,1,1,2,1,2,1,1],
    [1,3,2,2,2,1,0,0,2,0,2,0,0,1,2,2,2,3,1],
    [1,2,1,1,1,1,0,1,1,1,1,1,0,1,1,1,1,2,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

const CELL = 24;
const SPEED = 0.1; // Cells per frame

export const PacEx: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [score, setScore] = useState(0);
    const [lives, setLives] = useState(3);
    const [gameState, setGameState] = useState<'PLAYING' | 'GAMEOVER' | 'WIN'>('PLAYING');
    
    // Logic State
    const mapRef = useRef<number[][]>([]);
    const pacman = useRef({ x: 9, y: 12, dirX: 0, dirY: 0, nextDirX: 0, nextDirY: 0, mouthOpen: 0, angle: 0 });
    const ghosts = useRef([
        { x: 9, y: 8, color: '#ff0000', dirX: 0, dirY: 0, state: 'CHASE' }, // Blinky
        { x: 9, y: 9, color: '#ffb8ff', dirX: 0, dirY: 0, state: 'SCATTER' }, // Pinky
        { x: 8, y: 9, color: '#00ffff', dirX: 0, dirY: 0, state: 'SCATTER' }, // Inky
        { x: 10, y: 9, color: '#ffb852', dirX: 0, dirY: 0, state: 'CHASE' }  // Clyde
    ]);
    const powerTimer = useRef(0);

    useEffect(() => {
        initGame();
    }, []);

    const initGame = () => {
        // Deep copy map
        mapRef.current = LEVEL_1.map(row => [...row]);
        resetPositions();
        setScore(0);
        setLives(3);
        setGameState('PLAYING');
    };

    const resetPositions = () => {
        pacman.current = { x: 9, y: 12, dirX: 0, dirY: 0, nextDirX: 0, nextDirY: 0, mouthOpen: 0, angle: 0 };
        ghosts.current = [
            { x: 9, y: 8, color: '#ff0000', dirX: 0, dirY: 0, state: 'CHASE' },
            { x: 8, y: 8, color: '#ffb8ff', dirX: 0, dirY: 0, state: 'SCATTER' },
            { x: 9, y: 7, color: '#00ffff', dirX: 0, dirY: 0, state: 'SCATTER' },
            { x: 10, y: 8, color: '#ffb852', dirX: 0, dirY: 0, state: 'CHASE' }
        ];
        powerTimer.current = 0;
    };

    const reqRef = useRef<number>(0);

    // --- HELPER: Collision Check ---
    const isWall = (x: number, y: number) => {
        const rY = Math.round(y);
        const rX = Math.round(x);
        if (rY < 0 || rY >= LEVEL_1.length || rX < 0 || rX >= LEVEL_1[0].length) return true;
        return mapRef.current[rY][rX] === 1;
    };

    const update = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Clear
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 1. Update Pacman
        const p = pacman.current;
        
        // Attempt turn if centered
        const centerX = Math.abs(p.x - Math.round(p.x)) < 0.1;
        const centerY = Math.abs(p.y - Math.round(p.y)) < 0.1;

        if (centerX && centerY) {
            // Snap to grid
            p.x = Math.round(p.x);
            p.y = Math.round(p.y);

            // Try changing direction
            if (p.nextDirX !== 0 || p.nextDirY !== 0) {
                if (!isWall(p.x + p.nextDirX, p.y + p.nextDirY)) {
                    p.dirX = p.nextDirX;
                    p.dirY = p.nextDirY;
                    p.nextDirX = 0; 
                    p.nextDirY = 0;
                }
            }

            // Stop if hitting wall
            if (isWall(p.x + p.dirX, p.y + p.dirY)) {
                p.dirX = 0;
                p.dirY = 0;
            }
        }

        p.x += p.dirX * SPEED;
        p.y += p.dirY * SPEED;

        // Eat pellets
        const rX = Math.round(p.x);
        const rY = Math.round(p.y);
        const cell = mapRef.current[rY]?.[rX];
        
        if (cell === 2) {
            mapRef.current[rY][rX] = 0;
            setScore(s => s + 10);
        } else if (cell === 3) {
            mapRef.current[rY][rX] = 0;
            setScore(s => s + 50);
            powerTimer.current = 600; // Frames
            ghosts.current.forEach(g => g.state = 'FLEE');
        }

        // 2. Update Ghosts
        if (powerTimer.current > 0) {
            powerTimer.current--;
            if (powerTimer.current === 0) {
                ghosts.current.forEach(g => g.state = 'CHASE');
            }
        }

        ghosts.current.forEach(g => {
            // Move Ghost
            // Simplified AI: At intersections, choose direction closest to target
            const gCenterX = Math.abs(g.x - Math.round(g.x)) < 0.1;
            const gCenterY = Math.abs(g.y - Math.round(g.y)) < 0.1;

            if (gCenterX && gCenterY) {
                g.x = Math.round(g.x);
                g.y = Math.round(g.y);

                const possibleDirs = [
                    {x:0, y:-1}, {x:0, y:1}, {x:-1, y:0}, {x:1, y:0}
                ].filter(d => {
                    // Don't reverse immediately (unless dead end)
                    if (d.x === -g.dirX && d.y === -g.dirY) return false;
                    return !isWall(g.x + d.x, g.y + d.y);
                });
                
                // If stuck, allow reverse
                if (possibleDirs.length === 0) possibleDirs.push({x: -g.dirX, y: -g.dirY});

                // Target
                let targetX = p.x;
                let targetY = p.y;
                if (g.state === 'FLEE') {
                    // Target opposite
                    targetX = LEVEL_1[0].length - p.x;
                    targetY = LEVEL_1.length - p.y;
                }

                // Choose best dir
                let bestDir = possibleDirs[0];
                let minDist = Infinity;

                possibleDirs.forEach(d => {
                    const dist = Math.hypot((g.x + d.x) - targetX, (g.y + d.y) - targetY);
                    if (dist < minDist) {
                        minDist = dist;
                        bestDir = d;
                    }
                });
                
                // Add Randomness
                if (Math.random() > 0.9 && possibleDirs.length > 1) {
                     bestDir = possibleDirs[Math.floor(Math.random() * possibleDirs.length)];
                }

                if (bestDir) {
                    g.dirX = bestDir.x;
                    g.dirY = bestDir.y;
                }
            }

            const moveSpeed = g.state === 'FLEE' ? SPEED * 0.6 : SPEED * 0.9;
            g.x += g.dirX * moveSpeed;
            g.y += g.dirY * moveSpeed;

            // Collision with Player
            const dist = Math.hypot(g.x - p.x, g.y - p.y);
            if (dist < 0.5) {
                if (g.state === 'FLEE') {
                    // Eat Ghost
                    g.x = 9; g.y = 9; // Respawn box
                    g.state = 'CHASE';
                    setScore(s => s + 200);
                } else {
                    // Die
                    setLives(l => {
                        const n = l - 1;
                        if (n <= 0) setGameState('GAMEOVER');
                        else resetPositions();
                        return n;
                    });
                }
            }
        });

        // 3. Draw Map
        mapRef.current.forEach((row, y) => {
            row.forEach((val, x) => {
                const px = x * CELL;
                const py = y * CELL;
                if (val === 1) {
                    ctx.strokeStyle = '#1e3a8a';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(px + 6, py + 6, CELL - 12, CELL - 12);
                    // Rounded corner effect simulation
                    ctx.fillStyle = '#1e3a8a'; // Corner dot
                    ctx.fillRect(px + 8, py + 8, 2, 2);
                } else if (val === 2) {
                    ctx.fillStyle = '#fbbf24';
                    ctx.fillRect(px + CELL/2 - 2, py + CELL/2 - 2, 4, 4);
                } else if (val === 3) {
                    ctx.fillStyle = '#fff';
                    ctx.beginPath();
                    ctx.arc(px + CELL/2, py + CELL/2, 6, 0, Math.PI*2);
                    ctx.fill();
                }
            });
        });

        // 4. Draw Ghosts
        ghosts.current.forEach(g => {
            const px = g.x * CELL;
            const py = g.y * CELL;
            ctx.fillStyle = g.state === 'FLEE' ? '#22d3ee' : g.color;
            if (powerTimer.current > 0 && powerTimer.current < 120 && Math.floor(Date.now() / 200) % 2 === 0 && g.state === 'FLEE') {
                ctx.fillStyle = '#fff'; // Flash ending
            }
            
            // Ghost Shape
            ctx.beginPath();
            ctx.arc(px + CELL/2, py + CELL/2 - 2, 9, Math.PI, 0);
            ctx.lineTo(px + CELL - 2, py + CELL - 2);
            ctx.lineTo(px + 2, py + CELL - 2);
            ctx.fill();
            
            // Eyes
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(px + 8, py + 10, 3, 0, Math.PI*2);
            ctx.arc(px + 16, py + 10, 3, 0, Math.PI*2);
            ctx.fill();
            ctx.fillStyle = '#000';
            ctx.beginPath(); // Pupils
            ctx.arc(px + 8 + g.dirX*2, py + 10 + g.dirY*2, 1.5, 0, Math.PI*2);
            ctx.arc(px + 16 + g.dirX*2, py + 10 + g.dirY*2, 1.5, 0, Math.PI*2);
            ctx.fill();
        });

        // 5. Draw Pacman
        const px = p.x * CELL + CELL/2;
        const py = p.y * CELL + CELL/2;
        const mouthSize = Math.abs(Math.sin(Date.now() / 100)) * 0.25 * Math.PI;
        
        // Calculate rotation angle based on dir
        let rot = 0;
        if (p.dirX === 1) rot = 0;
        else if (p.dirX === -1) rot = Math.PI;
        else if (p.dirY === 1) rot = Math.PI/2;
        else if (p.dirY === -1) rot = -Math.PI/2;

        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(px, py, 10, rot + mouthSize, rot + (Math.PI * 2) - mouthSize);
        ctx.lineTo(px, py);
        ctx.fill();

        reqRef.current = requestAnimationFrame(update);
    };

    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) e.preventDefault();
            if (e.key === 'ArrowUp') { pacman.current.nextDirX = 0; pacman.current.nextDirY = -1; }
            if (e.key === 'ArrowDown') { pacman.current.nextDirX = 0; pacman.current.nextDirY = 1; }
            if (e.key === 'ArrowLeft') { pacman.current.nextDirX = -1; pacman.current.nextDirY = 0; }
            if (e.key === 'ArrowRight') { pacman.current.nextDirX = 1; pacman.current.nextDirY = 0; }
        };
        window.addEventListener('keydown', handleKey);
        reqRef.current = requestAnimationFrame(update);
        return () => {
            window.removeEventListener('keydown', handleKey);
            cancelAnimationFrame(reqRef.current);
        }
    }, [gameState]);

    return (
        <div className="flex flex-col items-center justify-center w-full h-full bg-black">
            <div className="relative p-4 bg-nexus-900 rounded-2xl border border-blue-900 shadow-[0_0_50px_rgba(30,58,138,0.5)]">
                <div className="flex justify-between mb-2 font-mono text-xl font-bold uppercase">
                    <div className="text-yellow-400">Score: {score}</div>
                    <div className="text-red-500 flex gap-1">
                        {Array(lives).fill('❤').map((h,i) => <span key={i}>{h}</span>)}
                    </div>
                </div>
                <canvas 
                    ref={canvasRef} 
                    width={LEVEL_1[0].length * CELL} 
                    height={LEVEL_1.length * CELL} 
                    className="bg-black rounded shadow-inner" 
                />
                
                {gameState === 'GAMEOVER' && (
                    <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20 backdrop-blur-sm rounded-2xl">
                        <h2 className="text-5xl text-red-600 font-black mb-2 tracking-tighter animate-pulse">GAME OVER</h2>
                        <p className="text-gray-400 mb-8">Final Score: {score}</p>
                        <button onClick={initGame} className="px-8 py-3 bg-blue-600 text-white font-bold rounded hover:bg-blue-500 transition-colors">TRY AGAIN</button>
                    </div>
                )}
            </div>
             <div className="mt-4 text-xs text-gray-500 font-mono">
                CONTROLS: ARROW KEYS TO MOVE
            </div>
        </div>
    );
};
