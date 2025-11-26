
import React, { useState, useEffect } from 'react';

interface Clue {
    num: number;
    dir: 'ACROSS' | 'DOWN';
    text: string;
    answer: string;
    r: number;
    c: number;
}

const PUZZLE_DATA: Clue[] = [
    { num: 1, dir: 'ACROSS', text: 'Brain of the computer', answer: 'CPU', r: 1, c: 1 },
    { num: 1, dir: 'DOWN', text: 'Programming language for web', answer: 'CSS', r: 1, c: 1 },
    { num: 2, dir: 'DOWN', text: 'Pixelated visual style', answer: 'RETRO', r: 0, c: 3 },
    { num: 3, dir: 'ACROSS', text: 'Internet connection type', answer: 'WIFI', r: 3, c: 0 },
    { num: 4, dir: 'ACROSS', text: 'Data storage unit', answer: 'BYTE', r: 5, c: 2 },
    { num: 5, dir: 'DOWN', text: 'Network security wall', answer: 'FIREWALL', r: 0, c: 6 },
    { num: 6, dir: 'ACROSS', text: 'Coding error', answer: 'BUG', r: 2, c: 5 },
];

const GRID_SIZE = 10;

export const NeonCrossword: React.FC = () => {
    const [grid, setGrid] = useState<string[][]>([]);
    const [userGrid, setUserGrid] = useState<string[][]>([]);
    const [selectedCell, setSelectedCell] = useState<{r:number, c:number} | null>(null);
    const [direction, setDirection] = useState<'ACROSS' | 'DOWN'>('ACROSS');
    const [coins, setCoins] = useState(250);
    const [win, setWin] = useState(false);
    const [purchasing, setPurchasing] = useState(false);

    useEffect(() => {
        const g = Array(GRID_SIZE).fill('').map(() => Array(GRID_SIZE).fill('#')); 
        const ug = Array(GRID_SIZE).fill('').map(() => Array(GRID_SIZE).fill('#'));
        
        PUZZLE_DATA.forEach(clue => {
            for(let i=0; i<clue.answer.length; i++) {
                const r = clue.r + (clue.dir === 'DOWN' ? i : 0);
                const c = clue.c + (clue.dir === 'ACROSS' ? i : 0);
                if (r < GRID_SIZE && c < GRID_SIZE) {
                    g[r][c] = clue.answer[i];
                    ug[r][c] = ''; 
                }
            }
        });
        setGrid(g);
        setUserGrid(ug);
    }, []);

    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (!selectedCell || win) return;
            
            if (e.key.length === 1 && e.key.match(/[a-zA-Z]/)) {
                const char = e.key.toUpperCase();
                const newUg = [...userGrid.map(row => [...row])];
                newUg[selectedCell.r][selectedCell.c] = char;
                setUserGrid(newUg);
                checkWin(newUg);

                // Move selection
                const dr = direction === 'ACROSS' ? 0 : 1;
                const dc = direction === 'ACROSS' ? 1 : 0;
                const nr = selectedCell.r + dr;
                const nc = selectedCell.c + dc;

                if (nr < GRID_SIZE && nc < GRID_SIZE && grid[nr][nc] !== '#') {
                    setSelectedCell({ r: nr, c: nc });
                }
            } else if (e.key === 'Backspace') {
                const newUg = [...userGrid.map(row => [...row])];
                newUg[selectedCell.r][selectedCell.c] = '';
                setUserGrid(newUg);
                // Move back
                const dr = direction === 'ACROSS' ? 0 : -1;
                const dc = direction === 'ACROSS' ? -1 : 0;
                const nr = selectedCell.r + dr;
                const nc = selectedCell.c + dc;

                if (nr >= 0 && nc >= 0 && grid[nr][nc] !== '#') {
                    setSelectedCell({ r: nr, c: nc });
                }
            } else if (e.key === ' ') {
                setDirection(prev => prev === 'ACROSS' ? 'DOWN' : 'ACROSS');
            } else if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) {
                let dr=0, dc=0;
                if (e.key==='ArrowUp') dr=-1;
                if (e.key==='ArrowDown') dr=1;
                if (e.key==='ArrowLeft') dc=-1;
                if (e.key==='ArrowRight') dc=1;
                
                const nr = selectedCell.r + dr;
                const nc = selectedCell.c + dc;
                if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) { // Allow moving over blocks
                    setSelectedCell({r: nr, c: nc});
                }
            }
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [selectedCell, userGrid, direction, win]);

    const checkWin = (ug: string[][]) => {
        let isFull = true;
        let isCorrect = true;
        for(let r=0; r<GRID_SIZE; r++) {
            for(let c=0; c<GRID_SIZE; c++) {
                if (grid[r][c] !== '#') {
                    if (ug[r][c] === '') isFull = false;
                    if (ug[r][c] !== grid[r][c]) isCorrect = false;
                }
            }
        }
        if (isFull && isCorrect) setWin(true);
    };

    const buyHint = (type: 'LETTER' | 'WORD') => {
        const cost = type === 'LETTER' ? 25 : 100;
        if (coins >= cost && selectedCell) {
            setCoins(c => c - cost);
            setPurchasing(true);
            setTimeout(() => setPurchasing(false), 500);

            const newUg = [...userGrid.map(row => [...row])];
            
            if (type === 'LETTER') {
                newUg[selectedCell.r][selectedCell.c] = grid[selectedCell.r][selectedCell.c];
            } else {
                // Find clue at current pos
                const clue = PUZZLE_DATA.find(c => {
                    // Crude check if current cell belongs to this clue
                    if (c.dir !== direction) return false;
                    if (direction === 'ACROSS') return c.r === selectedCell.r && selectedCell.c >= c.c && selectedCell.c < c.c + c.answer.length;
                    else return c.c === selectedCell.c && selectedCell.r >= c.r && selectedCell.r < c.r + c.answer.length;
                });

                if (clue) {
                    for(let i=0; i<clue.answer.length; i++) {
                        const r = clue.r + (clue.dir === 'DOWN' ? i : 0);
                        const c = clue.c + (clue.dir === 'ACROSS' ? i : 0);
                        newUg[r][c] = clue.answer[i];
                    }
                }
            }
            
            setUserGrid(newUg);
            checkWin(newUg);
        }
    };

    return (
        <div className="w-full h-full bg-slate-950 flex gap-8 p-4 md:p-8 overflow-hidden">
            {/* PUZZLE AREA */}
            <div className="flex-1 flex flex-col items-center justify-center relative">
                <div className="absolute top-0 w-full flex justify-between items-center mb-4 z-10">
                     <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400 italic tracking-tighter">NET_CROSS</h1>
                     <div className="bg-black/50 px-4 py-2 rounded-full border border-emerald-500/30 text-emerald-400 font-mono font-bold">
                         LEVEL 1: ORIGIN
                     </div>
                </div>

                <div className="bg-black/80 p-6 rounded-2xl shadow-[0_0_50px_rgba(16,185,129,0.1)] border border-emerald-900/50 relative">
                    {/* Grid */}
                    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)` }}>
                        {userGrid.map((row, r) => row.map((cell, c) => {
                            const isBlock = grid[r][c] === '#';
                            const isSelected = selectedCell?.r === r && selectedCell?.c === c;
                            const num = PUZZLE_DATA.find(cl => cl.r === r && cl.c === c)?.num;
                            const isActiveWord = selectedCell && !isBlock && (
                                (direction === 'ACROSS' && r === selectedCell.r) || 
                                (direction === 'DOWN' && c === selectedCell.c)
                            );

                            return (
                                <div 
                                    key={`${r}-${c}`}
                                    onClick={() => {
                                        if (isSelected) setDirection(prev => prev === 'ACROSS' ? 'DOWN' : 'ACROSS');
                                        setSelectedCell({r,c});
                                    }}
                                    className={`
                                        w-8 h-8 md:w-12 md:h-12 relative flex items-center justify-center text-lg md:text-2xl font-black uppercase select-none rounded-md transition-all
                                        ${isBlock ? 
                                            'bg-slate-900/50 border border-slate-800 opacity-50' // Better block style
                                            : 
                                            'bg-emerald-900/20 border border-emerald-500/30 text-emerald-100 cursor-pointer hover:bg-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]'
                                        }
                                        ${isSelected ? 'bg-yellow-400 text-black border-yellow-400 scale-110 z-10 shadow-[0_0_20px_rgba(250,204,21,0.5)]' : ''}
                                        ${!isSelected && isActiveWord && !isBlock ? 'bg-emerald-500/20 border-emerald-400/50' : ''}
                                    `}
                                >
                                    {/* Block Pattern (Circuit lines instead of #) */}
                                    {isBlock && (
                                        <div className="w-full h-full opacity-10 bg-[repeating-linear-gradient(45deg,#000,#000_2px,transparent_2px,transparent_4px)]"></div>
                                    )}

                                    {/* Clue Number */}
                                    {num && <span className="absolute top-0.5 left-1 text-[8px] md:text-[10px] text-emerald-400 font-mono leading-none">{num}</span>}
                                    
                                    {/* User Input */}
                                    {cell}
                                </div>
                            );
                        }))}
                    </div>
                </div>
            </div>

            {/* SIDEBAR / SHOP */}
            <div className="w-80 flex flex-col gap-4 bg-slate-900 border-l border-white/5 p-6 shadow-2xl z-20">
                {/* Wallet */}
                <div className="bg-gradient-to-br from-indigo-900 to-purple-900 p-4 rounded-2xl border border-white/10 shadow-lg">
                    <div className="flex justify-between items-center">
                        <span className="text-indigo-200 text-xs font-bold uppercase">Balance</span>
                        <button className="text-[10px] bg-white/10 px-2 py-1 rounded hover:bg-white/20">+ ADD</button>
                    </div>
                    <div className={`text-3xl font-mono font-bold text-white mt-2 transition-colors ${purchasing ? 'text-red-400' : ''}`}>
                        {coins} <span className="text-lg text-purple-300">tokens</span>
                    </div>
                </div>

                {/* Powerups */}
                <div className="grid grid-cols-2 gap-3">
                    <button 
                        onClick={() => buyHint('LETTER')}
                        className="bg-slate-800 p-3 rounded-xl border border-slate-700 hover:border-emerald-500 hover:bg-emerald-900/20 transition-all group text-left"
                    >
                        <div className="text-2xl mb-1 group-hover:scale-110 transition-transform">💡</div>
                        <div className="text-xs font-bold text-white">REVEAL LETTER</div>
                        <div className="text-xs text-emerald-400 font-mono">25 T</div>
                    </button>
                    <button 
                        onClick={() => buyHint('WORD')}
                        className="bg-slate-800 p-3 rounded-xl border border-slate-700 hover:border-yellow-500 hover:bg-yellow-900/20 transition-all group text-left"
                    >
                        <div className="text-2xl mb-1 group-hover:scale-110 transition-transform">⚡</div>
                        <div className="text-xs font-bold text-white">SOLVE WORD</div>
                        <div className="text-xs text-yellow-400 font-mono">100 T</div>
                    </button>
                </div>

                {/* Clues List */}
                <div className="flex-1 bg-black/30 rounded-xl border border-white/5 overflow-hidden flex flex-col">
                    <div className="bg-white/5 p-3 text-xs font-bold text-gray-400 uppercase tracking-widest">ACTIVE DECRYPTION KEYS</div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                        <div>
                            <h4 className="text-xs text-emerald-500 font-bold uppercase mb-2 flex items-center gap-2">
                                <span className="w-2 h-2 bg-emerald-500 rounded-full"></span> ACROSS
                            </h4>
                            <ul className="space-y-3 text-sm text-gray-300 font-medium">
                                {PUZZLE_DATA.filter(c => c.dir === 'ACROSS').map(cl => (
                                    <li key={cl.num} 
                                        onClick={() => { setSelectedCell({r: cl.r, c: cl.c}); setDirection('ACROSS'); }}
                                        className={`cursor-pointer transition-colors hover:text-white ${selectedCell && direction==='ACROSS' && selectedCell.r===cl.r ? 'text-yellow-400' : ''}`}
                                    >
                                        <span className="font-mono text-gray-500 mr-2">[{cl.num}]</span>{cl.text}
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div>
                            <h4 className="text-xs text-blue-500 font-bold uppercase mb-2 flex items-center gap-2">
                                <span className="w-2 h-2 bg-blue-500 rounded-full"></span> DOWN
                            </h4>
                            <ul className="space-y-3 text-sm text-gray-300 font-medium">
                                {PUZZLE_DATA.filter(c => c.dir === 'DOWN').map(cl => (
                                    <li key={cl.num} 
                                        onClick={() => { setSelectedCell({r: cl.r, c: cl.c}); setDirection('DOWN'); }}
                                        className={`cursor-pointer transition-colors hover:text-white ${selectedCell && direction==='DOWN' && selectedCell.c===cl.c ? 'text-yellow-400' : ''}`}
                                    >
                                        <span className="font-mono text-gray-500 mr-2">[{cl.num}]</span>{cl.text}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

            {win && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-50 animate-in zoom-in">
                    <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400 mb-4 italic">SYSTEM HACKED</h1>
                    <p className="text-gray-400 mb-8">DECRYPTION COMPLETE</p>
                    <button onClick={() => window.location.reload()} className="px-10 py-4 bg-white text-black font-black text-xl rounded-full hover:scale-105 transition-transform shadow-[0_0_30px_white]">
                        NEXT NODE
                    </button>
                </div>
            )}
        </div>
    );
};
