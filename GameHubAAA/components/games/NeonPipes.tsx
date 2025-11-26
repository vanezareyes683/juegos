
import React, { useState, useEffect, useRef } from 'react';

// Types
type PipeType = 'STRAIGHT' | 'CORNER' | 'T' | 'CROSS' | 'START' | 'END' | 'EMPTY';
interface Cell {
    x: number; y: number;
    type: PipeType;
    rot: number; // 0, 90, 180, 270
    filled: boolean;
    filledDirs: number[]; // which directions are filled
}

const GRID_W = 8;
const GRID_H = 8;

export const NeonPipes: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'FLOWING' | 'WIN' | 'LOSE'>('START');
    const [level, setLevel] = useState(1);
    const [timeLeft, setTimeLeft] = useState(30); // Time until auto flow

    // Game Logic
    const grid = useRef<Cell[][]>([]);
    const startPos = useRef({ x: 0, y: 0 });
    const endPos = useRef({ x: 7, y: 7 });
    
    // Flow State
    const flowHead = useRef<{x: number, y: number, dir: number} | null>(null); // Dir: 0=Up, 1=Right, 2=Down, 3=Left
    const flowProgress = useRef(0); // 0 to 1 within a cell
    const reqRef = useRef(0);

    useEffect(() => {
        initLevel();
    }, [level]);

    useEffect(() => {
        if (gameState === 'PLAYING' && timeLeft > 0) {
            const t = setTimeout(() => setTimeLeft(tl => tl - 1), 1000);
            return () => clearTimeout(t);
        } else if (gameState === 'PLAYING' && timeLeft === 0) {
            startFlow();
        }
    }, [timeLeft, gameState]);

    const initLevel = () => {
        const g: Cell[][] = [];
        // Generate grid
        for(let y=0; y<GRID_H; y++) {
            const row: Cell[] = [];
            for(let x=0; x<GRID_W; x++) {
                // Random pipe type
                const r = Math.random();
                let type: PipeType = 'STRAIGHT';
                if (r > 0.6) type = 'CORNER';
                else if (r > 0.9) type = 'T';
                else if (r > 0.98) type = 'CROSS';

                row.push({
                    x, y, type,
                    rot: Math.floor(Math.random() * 4) * 90,
                    filled: false, filledDirs: []
                });
            }
            g.push(row);
        }

        // Set Start/End
        startPos.current = { x: 0, y: Math.floor(Math.random() * GRID_H) };
        endPos.current = { x: GRID_W-1, y: Math.floor(Math.random() * GRID_H) };
        
        g[startPos.current.y][startPos.current.x] = { ...g[startPos.current.y][startPos.current.x], type: 'START', rot: 90, filled: true }; // Points Right
        g[endPos.current.y][endPos.current.x] = { ...g[endPos.current.y][endPos.current.x], type: 'END', rot: 270 }; // Expects Left

        grid.current = g;
        setTimeLeft(30 - (level * 2)); // Harder
        setGameState('PLAYING');
        
        requestAnimationFrame(render);
    };

    const startFlow = () => {
        setGameState('FLOWING');
        flowHead.current = { x: startPos.current.x, y: startPos.current.y, dir: 1 }; // Start moving Right
        flowProgress.current = 0;
        requestAnimationFrame(updateFlow);
    };

    const rotatePipe = (x: number, y: number) => {
        if (gameState !== 'PLAYING') return;
        const cell = grid.current[y][x];
        if (cell.type === 'START' || cell.type === 'END') return;
        cell.rot = (cell.rot + 90) % 360;
        // Visual feedback only needed (state mutation works for ref)
    };

    // --- LOGIC ---
    // Directions: 0: Up, 1: Right, 2: Down, 3: Left
    // Connections [N, E, S, W]
    const getConnections = (type: PipeType, rot: number): boolean[] => {
        // Base connections for rot 0
        let base = [false, false, false, false];
        if (type === 'STRAIGHT') base = [true, false, true, false]; // N-S
        if (type === 'CORNER') base = [true, true, false, false]; // N-E
        if (type === 'T') base = [false, true, true, true]; // E-S-W
        if (type === 'CROSS') base = [true, true, true, true];
        if (type === 'START') base = [false, true, false, false];
        if (type === 'END') base = [false, false, false, true];

        // Rotate
        const shifts = rot / 90;
        const rotated = [false, false, false, false];
        for(let i=0; i<4; i++) {
            rotated[(i + shifts) % 4] = base[i];
        }
        return rotated;
    };

    const updateFlow = () => {
        if (gameState !== 'FLOWING' || !flowHead.current) return;

        flowProgress.current += 0.05; // Speed
        if (flowProgress.current >= 1) {
            // Move to next cell
            const head = flowHead.current;
            
            // Current Cell
            const curr = grid.current[head.y][head.x];
            
            // Find exit direction
            // We entered from `(head.dir + 2) % 4`. We need to leave via valid connection
            // Actually flowHead.dir is the direction we are MOVING TO
            // So we calculate next coordinates
            let nextX = head.x;
            let nextY = head.y;
            if (head.dir === 0) nextY--;
            if (head.dir === 1) nextX++;
            if (head.dir === 2) nextY++;
            if (head.dir === 3) nextX--;

            // Check bounds
            if (nextX < 0 || nextX >= GRID_W || nextY < 0 || nextY >= GRID_H) {
                setGameState('LOSE');
                return;
            }

            const nextCell = grid.current[nextY][nextX];
            
            // Check if Next Cell connects BACK to Current
            const nextConns = getConnections(nextCell.type, nextCell.rot);
            const entryDir = (head.dir + 2) % 4; // If moving Right (1), entry is Left (3)

            if (!nextConns[entryDir]) {
                setGameState('LOSE'); // Blocked
                return;
            }

            // Valid Move
            nextCell.filled = true;
            // Find exit from Next Cell
            // Straight: In 3 -> Out 1
            // Corner: In 3 (Left) -> Check openings. e.g. if N-W corner, Out 0 (Up)
            // T/Cross: Needs logic to pick path (Go straight if possible, else turn?)
            // SIMPLIFICATION: Follow track.
            // If connection count > 2 (T/Cross), assume flow straight if possible, else turn CW?
            // Better: The current flow direction determines ENTRY. We need to find EXIT.
            
            const validExits = [];
            for(let i=0; i<4; i++) {
                if (i !== entryDir && nextConns[i]) validExits.push(i);
            }

            if (validExits.length === 0) {
                if (nextCell.type === 'END') setGameState('WIN');
                else setGameState('LOSE'); // Dead end
                return;
            }

            // Pick exit. Prioritize straight
            let exitDir = validExits[0];
            if (validExits.includes(head.dir)) exitDir = head.dir; // Keep going straight
            
            flowHead.current = { x: nextX, y: nextY, dir: exitDir };
            flowProgress.current = 0;
        }

        requestAnimationFrame(updateFlow);
    };

    // --- RENDER ---
    const render = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Background
        ctx.fillStyle = '#111827';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Grid
        const CELL = 60;
        const OFFSET_X = 160;
        const OFFSET_Y = 60;

        grid.current.forEach(row => row.forEach(cell => {
            const cx = OFFSET_X + cell.x * CELL + CELL/2;
            const cy = OFFSET_Y + cell.y * CELL + CELL/2;

            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(cell.rot * Math.PI / 180);

            // Draw Pipe Shape
            ctx.fillStyle = '#374151'; // Pipe Color
            ctx.strokeStyle = '#4b5563';
            ctx.lineWidth = 2;
            
            // Base block for connectors
            const drawArm = (angle: number) => {
                ctx.save();
                ctx.rotate(angle);
                ctx.fillRect(-10, -CELL/2, 20, CELL/2);
                ctx.strokeRect(-10, -CELL/2, 20, CELL/2);
                ctx.restore();
            }

            if (cell.type === 'STRAIGHT') {
                drawArm(0); drawArm(Math.PI); // N-S relative to rot
            } else if (cell.type === 'CORNER') {
                drawArm(0); drawArm(Math.PI/2); // N-E
            } else if (cell.type === 'T') {
                drawArm(Math.PI/2); drawArm(Math.PI); drawArm(-Math.PI/2); // E-S-W
            } else if (cell.type === 'CROSS') {
                drawArm(0); drawArm(Math.PI/2); drawArm(Math.PI); drawArm(-Math.PI/2);
            } else if (cell.type === 'START') {
                drawArm(Math.PI/2);
                ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(0,0,15,0,Math.PI*2); ctx.fill();
            } else if (cell.type === 'END') {
                drawArm(-Math.PI/2);
                ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0,0,15,0,Math.PI*2); ctx.fill();
            }
            
            // Center hub
            if (cell.type !== 'STRAIGHT') {
                ctx.fillStyle = '#374151'; ctx.beginPath(); ctx.arc(0,0,12,0,Math.PI*2); ctx.fill(); ctx.stroke();
            }

            // FILL (Blue Liquid)
            if (cell.filled) {
                ctx.fillStyle = '#06b6d4';
                ctx.shadowColor = '#06b6d4'; ctx.shadowBlur = 10;
                
                // If this is head, only fill partial
                const isHead = flowHead.current && flowHead.current.x === cell.x && flowHead.current.y === cell.y;
                // Fill center
                ctx.beginPath(); ctx.arc(0,0,8,0,Math.PI*2); ctx.fill();

                // If fully passed, fill outgoing paths. 
                // Simplified visual: Just light up whole pipe if passed. 
                // If head, try to animate direction.
                if (!isHead) {
                    // Fill based on type
                    if (cell.type === 'STRAIGHT') ctx.fillRect(-5, -CELL/2, 10, CELL);
                    // Corner N-E
                    if (cell.type === 'CORNER') { ctx.fillRect(-5, -CELL/2, 10, CELL/2); ctx.fillRect(0, -5, CELL/2, 10); }
                    // T-Shape
                    if (cell.type === 'T') { ctx.fillRect(0, -5, CELL/2, 10); ctx.fillRect(-5, 0, 10, CELL/2); ctx.fillRect(-CELL/2, -5, CELL/2, 10); }
                } else if (gameState === 'FLOWING') {
                    // Animate head
                    // Head direction relative to cell rotation
                    // This is complex to render perfectly generic.
                    // Just pulse the head cell for MVP
                    ctx.fillStyle = '#fff';
                    ctx.beginPath(); ctx.arc(0,0, 10 * flowProgress.current, 0, Math.PI*2); ctx.fill();
                }
                ctx.shadowBlur = 0;
            }

            ctx.restore();
        }));

        requestAnimationFrame(render);
    };

    const handleCanvasClick = (e: React.MouseEvent) => {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        const x = e.clientX - rect.left - 160;
        const y = e.clientY - rect.top - 60;
        
        const cx = Math.floor(x / 60);
        const cy = Math.floor(y / 60);
        
        if (cx >= 0 && cx < GRID_W && cy >= 0 && cy < GRID_H) {
            rotatePipe(cx, cy);
        }
    };

    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gray-900 font-mono">
            <div className="flex justify-between w-full max-w-3xl mb-4">
                <div className="bg-black/50 px-4 py-2 rounded text-cyan-400 font-bold border border-cyan-500/30">LEVEL {level}</div>
                <div className={`bg-black/50 px-4 py-2 rounded font-bold border ${timeLeft < 10 ? 'text-red-500 border-red-500 animate-pulse' : 'text-white border-white/20'}`}>
                    TIME: {timeLeft}s
                </div>
                <button onClick={startFlow} disabled={gameState!=='PLAYING'} className="bg-green-600 text-white px-6 rounded font-bold hover:scale-105 transition-transform disabled:opacity-50">START FLOW</button>
            </div>

            <canvas 
                ref={canvasRef} 
                width={800} 
                height={600} 
                onClick={handleCanvasClick}
                className="bg-black rounded-xl shadow-2xl border-4 border-slate-700 cursor-pointer"
            />

            {gameState === 'LOSE' && (
                <div className="absolute inset-0 bg-red-900/80 flex flex-col items-center justify-center backdrop-blur-sm z-10">
                    <h1 className="text-6xl font-black text-white mb-4">SYSTEM OVERHEAT</h1>
                    <button onClick={initLevel} className="px-8 py-3 bg-white text-red-900 font-bold rounded">RETRY</button>
                </div>
            )}
            {gameState === 'WIN' && (
                <div className="absolute inset-0 bg-green-900/80 flex flex-col items-center justify-center backdrop-blur-sm z-10">
                    <h1 className="text-6xl font-black text-white mb-4">FLOW STABLE</h1>
                    <button onClick={() => setLevel(l => l+1)} className="px-8 py-3 bg-white text-green-900 font-bold rounded">NEXT SECTOR</button>
                </div>
            )}
        </div>
    );
};
