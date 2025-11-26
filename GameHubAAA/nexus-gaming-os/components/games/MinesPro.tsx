
import React, { useState, useEffect } from 'react';

const DIFFICULTIES = {
    EASY: { rows: 9, cols: 9, mines: 10, label: 'L1: SECURITY' },
    MEDIUM: { rows: 16, cols: 16, mines: 40, label: 'L2: FIREWALL' },
    HARD: { rows: 16, cols: 30, mines: 99, label: 'L3: MAINFRAME' },
};

interface Cell {
    x: number;
    y: number;
    isMine: boolean;
    isRevealed: boolean;
    isFlagged: boolean;
    neighborCount: number;
}

interface Props {
    coins: number;
    setCoins: React.Dispatch<React.SetStateAction<number>>;
}

export const MinesPro: React.FC<Props> = ({ coins, setCoins }) => {
    const [difficulty, setDifficulty] = useState<keyof typeof DIFFICULTIES>('EASY');
    const [grid, setGrid] = useState<Cell[][]>([]);
    const [gameState, setGameState] = useState<'PLAYING' | 'WON' | 'LOST'>('PLAYING');
    const [minesLeft, setMinesLeft] = useState(0);
    
    // Economy & Tools
    const [tools, setTools] = useState({ scan: 1, shield: 0 });
    const [shieldActive, setShieldActive] = useState(false);
    
    const [isFirstClick, setIsFirstClick] = useState(true);

    useEffect(() => {
        initGame();
    }, [difficulty]);

    const initGame = () => {
        const config = DIFFICULTIES[difficulty];
        const g: Cell[][] = [];
        for(let y=0; y<config.rows; y++) {
            const row: Cell[] = [];
            for(let x=0; x<config.cols; x++) {
                row.push({ x, y, isMine: false, isRevealed: false, isFlagged: false, neighborCount: 0 });
            }
            g.push(row);
        }
        setGrid(g);
        setMinesLeft(config.mines);
        setGameState('PLAYING');
        setShieldActive(false);
        setIsFirstClick(true);
    };

    const placeMines = (initialGrid: Cell[][], safeX: number, safeY: number) => {
        const config = DIFFICULTIES[difficulty];
        let minesPlaced = 0;
        while(minesPlaced < config.mines) {
            const x = Math.floor(Math.random() * config.cols);
            const y = Math.floor(Math.random() * config.rows);
            
            if (Math.abs(x - safeX) <= 1 && Math.abs(y - safeY) <= 1) continue;
            if(!initialGrid[y][x].isMine) {
                initialGrid[y][x].isMine = true;
                minesPlaced++;
            }
        }
        // Calc neighbors
        for(let y=0; y<config.rows; y++) {
            for(let x=0; x<config.cols; x++) {
                if(!initialGrid[y][x].isMine) {
                    let count = 0;
                    for(let dy=-1; dy<=1; dy++) {
                        for(let dx=-1; dx<=1; dx++) {
                            const ny = y + dy;
                            const nx = x + dx;
                            if(ny >= 0 && ny < config.rows && nx >= 0 && nx < config.cols && initialGrid[ny][nx].isMine) {
                                count++;
                            }
                        }
                    }
                    initialGrid[y][x].neighborCount = count;
                }
            }
        }
        return initialGrid;
    };

    const revealCell = (x: number, y: number) => {
        if(gameState !== 'PLAYING' || grid[y][x].isRevealed || grid[y][x].isFlagged) return;

        let currentGrid = [...grid.map(row => [...row])];

        if (isFirstClick) {
            currentGrid = placeMines(currentGrid, x, y);
            setIsFirstClick(false);
        }

        const cell = currentGrid[y][x];

        if(cell.isMine) {
            if (shieldActive) {
                setShieldActive(false);
                currentGrid[y][x].isFlagged = true; // Mark it found
                setMinesLeft(prev => prev - 1);
                setGrid(currentGrid);
                // Visual feedback handled by render
            } else {
                setGameState('LOST');
                revealAllMines(currentGrid);
                setGrid(currentGrid);
            }
            return;
        }

        // Flood Fill
        const queue = [cell];
        cell.isRevealed = true;
        // Coin reward for revealing safe cells
        setCoins(c => c + 1); 
        
        while(queue.length > 0) {
            const current = queue.shift()!;
            if(current.neighborCount === 0) {
                for(let dy=-1; dy<=1; dy++) {
                    for(let dx=-1; dx<=1; dx++) {
                        const ny = current.y + dy;
                        const nx = current.x + dx;
                        if(ny >= 0 && ny < DIFFICULTIES[difficulty].rows && nx >= 0 && nx < DIFFICULTIES[difficulty].cols) {
                            const neighbor = currentGrid[ny][nx];
                            if(!neighbor.isRevealed && !neighbor.isFlagged) {
                                neighbor.isRevealed = true;
                                queue.push(neighbor);
                                setCoins(c => c + 1);
                            }
                        }
                    }
                }
            }
        }

        setGrid(currentGrid);
        checkWin(currentGrid);
    };

    const toggleFlag = (e: React.MouseEvent, x: number, y: number) => {
        e.preventDefault();
        if(gameState !== 'PLAYING' || grid[y][x].isRevealed) return;
        const newGrid = [...grid.map(row => [...row])];
        newGrid[y][x].isFlagged = !newGrid[y][x].isFlagged;
        setGrid(newGrid);
        setMinesLeft(prev => newGrid[y][x].isFlagged ? prev - 1 : prev + 1);
    };

    const revealAllMines = (grid: Cell[][]) => {
        grid.forEach(row => row.forEach(cell => { if(cell.isMine) cell.isRevealed = true; }));
    };

    const checkWin = (grid: Cell[][]) => {
        let unrevealedSafe = 0;
        grid.forEach(row => row.forEach(cell => { if(!cell.isMine && !cell.isRevealed) unrevealedSafe++; }));
        if(unrevealedSafe === 0) {
            setGameState('WON');
            setCoins(c => c + 500); // Win Bonus
        }
    };

    const buyTool = (type: 'scan' | 'shield', price: number) => {
        if (coins >= price) {
            setCoins(c => c - price);
            setTools(prev => ({ ...prev, [type]: prev[type] + 1 }));
        }
    };

    const useScanner = () => {
        if (tools.scan > 0 && !isFirstClick) {
            // Find safe unrevealed
            const safeUnrevealed = [];
            grid.forEach(row => row.forEach(cell => { if (!cell.isMine && !cell.isRevealed) safeUnrevealed.push(cell); }));
            if (safeUnrevealed.length > 0) {
                const rand = safeUnrevealed[Math.floor(Math.random() * safeUnrevealed.length)];
                // @ts-ignore
                revealCell(rand.x, rand.y);
                setTools(prev => ({ ...prev, scan: prev.scan - 1 }));
            }
        }
    };

    return (
        <div className="w-full h-full flex flex-col bg-gray-900 font-mono relative overflow-hidden">
            
            {/* HEADER / SHOP */}
            <div className="flex-none bg-black/50 border-b border-white/10 p-4 flex flex-wrap gap-4 justify-between items-center z-20">
                <div className="flex items-center gap-4">
                    <div className="flex flex-col">
                         <span className="text-xs text-red-500 font-bold">THREATS</span>
                         <span className="text-2xl text-white font-black">{minesLeft.toString().padStart(3, '0')}</span>
                    </div>
                    <div className="h-8 w-px bg-white/10"></div>
                    <div className="flex gap-2">
                         {Object.entries(DIFFICULTIES).map(([key, conf]) => (
                             <button 
                                key={key} 
                                onClick={() => setDifficulty(key as any)}
                                className={`px-3 py-1 rounded text-xs font-bold border ${difficulty===key ? 'bg-red-500/20 border-red-500 text-red-400' : 'bg-transparent border-gray-600 text-gray-500'}`}
                             >
                                 {conf.label}
                             </button>
                         ))}
                    </div>
                </div>

                {/* SHOP */}
                <div className="flex items-center gap-6 bg-slate-800 p-2 rounded-xl border border-white/5">
                    <div className="text-yellow-400 font-bold text-xl px-2">{coins} 🪙</div>
                    
                    <div className="flex gap-2">
                        <button 
                            onClick={() => buyTool('scan', 100)} 
                            disabled={coins < 100}
                            className="flex flex-col items-center px-3 py-1 bg-black/30 rounded hover:bg-white/5 disabled:opacity-30"
                        >
                            <span className="text-lg">📡</span>
                            <span className="text-[8px] text-green-400">BUY (100)</span>
                        </button>
                        <button 
                            onClick={() => buyTool('shield', 250)}
                            disabled={coins < 250} 
                            className="flex flex-col items-center px-3 py-1 bg-black/30 rounded hover:bg-white/5 disabled:opacity-30"
                        >
                            <span className="text-lg">🛡️</span>
                            <span className="text-[8px] text-blue-400">BUY (250)</span>
                        </button>
                    </div>

                    <div className="h-8 w-px bg-white/10"></div>

                    <div className="flex gap-2">
                         <button onClick={useScanner} disabled={tools.scan===0} className="bg-green-900/50 border border-green-500/30 text-green-200 px-3 py-1 rounded text-xs font-bold">
                             SCAN: {tools.scan}
                         </button>
                         <button onClick={() => !shieldActive && tools.shield > 0 && (setShieldActive(true), setTools(t=>({...t, shield: t.shield-1})))} 
                            disabled={shieldActive || tools.shield===0}
                            className={`border px-3 py-1 rounded text-xs font-bold transition-all ${shieldActive ? 'bg-blue-500 text-white border-blue-400 animate-pulse' : 'bg-blue-900/50 border-blue-500/30 text-blue-200'}`}
                         >
                             SHIELD: {tools.shield}
                         </button>
                    </div>
                </div>
            </div>

            {/* GAME BOARD */}
            <div className="flex-1 overflow-auto p-4 flex items-center justify-center relative bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]">
                <div 
                    className="relative bg-black border-4 border-gray-700 rounded shadow-2xl"
                    onContextMenu={(e) => e.preventDefault()}
                >
                    {/* Grid Render */}
                    <div 
                        className="grid bg-gray-800 gap-px border border-gray-800"
                        style={{ gridTemplateColumns: `repeat(${DIFFICULTIES[difficulty].cols}, 1fr)` }}
                    >
                        {grid.map((row, y) => row.map((cell, x) => (
                            <div
                                key={`${x}-${y}`}
                                onClick={() => revealCell(x, y)}
                                onContextMenu={(e) => toggleFlag(e, x, y)}
                                className={`
                                    w-8 h-8 md:w-10 md:h-10 flex items-center justify-center text-sm md:text-lg font-black cursor-pointer select-none transition-colors duration-75
                                    ${cell.isRevealed 
                                        ? (cell.isMine ? 'bg-red-600 animate-pulse' : 'bg-gray-900') 
                                        : 'bg-gray-700 hover:bg-gray-600 active:bg-gray-500'
                                    }
                                `}
                            >
                                {cell.isRevealed ? (
                                    cell.isMine ? '☣️' : (cell.neighborCount > 0 ? (
                                        <span style={{
                                            color: ['transparent', '#3b82f6', '#22c55e', '#ef4444', '#a855f7', '#f59e0b', '#06b6d4', '#fff', '#fff'][cell.neighborCount],
                                            textShadow: `0 0 5px ${['transparent', '#3b82f6', '#22c55e', '#ef4444', '#a855f7', '#f59e0b', '#06b6d4', '#fff', '#fff'][cell.neighborCount]}`
                                        }}>
                                            {cell.neighborCount}
                                        </span>
                                    ) : '')
                                ) : (
                                    cell.isFlagged ? '🚩' : ''
                                )}
                            </div>
                        )))}
                    </div>
                </div>
            </div>

            {/* RESULT OVERLAY */}
            {gameState !== 'PLAYING' && (
                <div className="absolute inset-0 z-50 bg-black/90 flex flex-col items-center justify-center backdrop-blur-md animate-in zoom-in">
                     <h1 className={`text-7xl font-black mb-4 italic ${gameState==='WON'?'text-green-500':'text-red-600'}`}>
                         {gameState === 'WON' ? 'SECURE' : 'BREACHED'}
                     </h1>
                     <p className="text-gray-400 text-xl mb-8">SYSTEM INTEGRITY: {gameState==='WON'?'100%':'0%'}</p>
                     <button onClick={initGame} className="px-10 py-4 bg-white text-black font-bold text-xl rounded hover:scale-105 transition-transform">
                         REBOOT SYSTEM
                     </button>
                </div>
            )}
        </div>
    );
};
