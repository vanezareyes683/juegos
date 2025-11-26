
import React, { useState, useEffect } from 'react';

const GRID_SIZE = 8;
const GEMS = ['💎', '🔥', '⚡', '💧', '🍀', '🟣'];

interface Props {
    coins: number;
    setCoins: React.Dispatch<React.SetStateAction<number>>;
}

export const MatchThree: React.FC<Props> = ({ coins, setCoins }) => {
    const [grid, setGrid] = useState<string[][]>([]);
    const [score, setScore] = useState(0);
    const [selected, setSelected] = useState<{r:number, c:number} | null>(null);
    const [gameState, setGameState] = useState<'BOOT' | 'PLAYING'>('BOOT');
    const [boosters, setBoosters] = useState({ bomb: 1, shuffle: 1 });
    const [activeBooster, setActiveBooster] = useState<'NONE' | 'BOMB'>('NONE');

    useEffect(() => {
        initGame();
        setTimeout(() => setGameState('PLAYING'), 1500);
    }, []);

    const initGame = () => {
        const newGrid = [];
        for (let r = 0; r < GRID_SIZE; r++) {
            const row = [];
            for (let c = 0; c < GRID_SIZE; c++) {
                row.push(GEMS[Math.floor(Math.random() * GEMS.length)]);
            }
            newGrid.push(row);
        }
        setGrid(newGrid);
        setScore(0);
    };

    const handleClick = (r: number, c: number) => {
        if (gameState !== 'PLAYING') return;

        if (activeBooster === 'BOMB') {
            useBomb(r, c);
            return;
        }

        if (!selected) {
            setSelected({r, c});
        } else {
            const dr = Math.abs(selected.r - r);
            const dc = Math.abs(selected.c - c);
            
            if ((dr === 1 && dc === 0) || (dr === 0 && dc === 1)) {
                swapAndCheck(selected.r, selected.c, r, c);
            }
            setSelected(null);
        }
    };

    const useBomb = (r: number, c: number) => {
        if (boosters.bomb > 0) {
            setBoosters(b => ({...b, bomb: b.bomb - 1}));
            setActiveBooster('NONE');
            // Explode 3x3
            const matches = [];
            for(let i=-1; i<=1; i++) {
                for(let j=-1; j<=1; j++) {
                    if (r+i >=0 && r+i < GRID_SIZE && c+j >=0 && c+j < GRID_SIZE) {
                        matches.push({r: r+i, c: c+j});
                    }
                }
            }
            processMatches(grid, matches);
        }
    };

    const shuffleGrid = () => {
        if (boosters.shuffle > 0) {
            setBoosters(b => ({...b, shuffle: b.shuffle - 1}));
            const flat = grid.flat().sort(() => Math.random() - 0.5);
            const newGrid = [];
            for(let r=0; r<GRID_SIZE; r++) {
                newGrid.push(flat.slice(r*GRID_SIZE, (r+1)*GRID_SIZE));
            }
            setGrid(newGrid);
        }
    };

    const swapAndCheck = (r1: number, c1: number, r2: number, c2: number) => {
        const newGrid = [...grid.map(row => [...row])];
        const temp = newGrid[r1][c1];
        newGrid[r1][c1] = newGrid[r2][c2];
        newGrid[r2][c2] = temp;
        
        const matches = findMatches(newGrid);
        
        if (matches.length > 0) {
            processMatches(newGrid, matches);
        } else {
            // Invalid swap visualization usually here, skipping for brevity
        }
    };

    const findMatches = (currentGrid: string[][]) => {
        const matchedSet = new Set<string>();
        
        for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE - 2; c++) {
                const gem = currentGrid[r][c];
                if (gem && gem === currentGrid[r][c+1] && gem === currentGrid[r][c+2]) {
                    matchedSet.add(`${r},${c}`);
                    matchedSet.add(`${r},${c+1}`);
                    matchedSet.add(`${r},${c+2}`);
                }
            }
        }
        for (let r = 0; r < GRID_SIZE - 2; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
                const gem = currentGrid[r][c];
                if (gem && gem === currentGrid[r+1][c] && gem === currentGrid[r+2][c]) {
                    matchedSet.add(`${r},${c}`);
                    matchedSet.add(`${r+1},${c}`);
                    matchedSet.add(`${r+2},${c}`);
                }
            }
        }
        return Array.from(matchedSet).map(s => {
            const [r, c] = s.split(',').map(Number);
            return {r, c};
        });
    };

    const processMatches = (currentGrid: string[][], matches: {r:number, c:number}[]) => {
        matches.forEach(m => { currentGrid[m.r][m.c] = ''; });
        setScore(s => s + matches.length * 100);
        setCoins(c => c + Math.floor(matches.length/3));

        // Gravity
        for (let c = 0; c < GRID_SIZE; c++) {
            let emptySlots = 0;
            for (let r = GRID_SIZE - 1; r >= 0; r--) {
                if (currentGrid[r][c] === '') {
                    emptySlots++;
                } else if (emptySlots > 0) {
                    currentGrid[r + emptySlots][c] = currentGrid[r][c];
                    currentGrid[r][c] = '';
                }
            }
            for (let r = 0; r < emptySlots; r++) {
                currentGrid[r][c] = GEMS[Math.floor(Math.random() * GEMS.length)];
            }
        }

        setGrid([...currentGrid]);
        
        setTimeout(() => {
            const newMatches = findMatches(currentGrid);
            if (newMatches.length > 0) {
                processMatches(currentGrid, newMatches);
            }
        }, 300);
    };

    const buyBooster = (type: 'bomb'|'shuffle', cost: number) => {
        if (coins >= cost) {
            setCoins(c => c - cost);
            setBoosters(b => ({...b, [type]: b[type] + 1}));
        }
    };

    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 relative">
             {gameState === 'BOOT' ? (
                 <div className="flex flex-col items-center animate-pulse">
                     <h1 className="text-4xl font-bold text-pink-500 mb-4">SWEET DIMENSION</h1>
                     <div className="text-xs font-mono text-pink-300">INITIALIZING SUGAR MATRIX...</div>
                 </div>
             ) : (
                <>
                    <div className="mb-4 flex justify-between w-full max-w-md px-4">
                        <div className="text-3xl font-black text-pink-500 drop-shadow-lg">SCORE: {score}</div>
                        <div className="text-xl font-bold text-yellow-400">{coins} 🪙</div>
                    </div>

                    <div className="bg-black/50 p-4 rounded-xl border border-pink-500/30 shadow-2xl relative">
                        {grid.map((row, r) => (
                            <div key={r} className="flex">
                                {row.map((gem, c) => (
                                    <div 
                                        key={`${r}-${c}`}
                                        onClick={() => handleClick(r, c)}
                                        className={`w-10 h-10 md:w-12 md:h-12 flex items-center justify-center text-2xl md:text-3xl cursor-pointer transition-all duration-200 border border-transparent
                                            ${selected?.r === r && selected?.c === c ? 'bg-pink-500/20 border-pink-500 scale-110' : 'hover:bg-white/5'}
                                            ${gem === '' ? 'scale-0 opacity-0' : 'scale-100 opacity-100'}
                                        `}
                                    >
                                        {gem}
                                    </div>
                                ))}
                            </div>
                        ))}
                        {activeBooster === 'BOMB' && <div className="absolute inset-0 pointer-events-none border-4 border-red-500 animate-pulse rounded-xl"></div>}
                    </div>

                    <div className="mt-6 flex gap-4">
                        <div className="flex flex-col items-center">
                            <button onClick={() => setActiveBooster(b => b==='BOMB'?'NONE':'BOMB')} disabled={boosters.bomb===0} className={`w-12 h-12 rounded-full bg-gray-800 text-2xl border ${activeBooster==='BOMB'?'border-red-500':'border-gray-600'}`}>💣</button>
                            <span className="text-xs text-white mt-1">x{boosters.bomb}</span>
                            <button onClick={() => buyBooster('bomb', 50)} className="text-[10px] bg-yellow-600 px-2 rounded mt-1">Buy 50</button>
                        </div>
                        <div className="flex flex-col items-center">
                            <button onClick={shuffleGrid} disabled={boosters.shuffle===0} className="w-12 h-12 rounded-full bg-gray-800 text-2xl border border-gray-600">🔄</button>
                            <span className="text-xs text-white mt-1">x{boosters.shuffle}</span>
                            <button onClick={() => buyBooster('shuffle', 50)} className="text-[10px] bg-yellow-600 px-2 rounded mt-1">Buy 50</button>
                        </div>
                    </div>
                </>
             )}
        </div>
    );
};
