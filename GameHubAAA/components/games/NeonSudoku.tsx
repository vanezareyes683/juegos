
import React, { useState, useEffect } from 'react';

const INITIAL_BOARD = [
    [5,3,0,0,7,0,0,0,0],
    [6,0,0,1,9,5,0,0,0],
    [0,9,8,0,0,0,0,6,0],
    [8,0,0,0,6,0,0,0,3],
    [4,0,0,8,0,3,0,0,1],
    [7,0,0,0,2,0,0,0,6],
    [0,6,0,0,0,0,2,8,0],
    [0,0,0,4,1,9,0,0,5],
    [0,0,0,0,8,0,0,7,9]
];

const SOLUTION = [
    [5,3,4,6,7,8,9,1,2],
    [6,7,2,1,9,5,3,4,8],
    [1,9,8,3,4,2,5,6,7],
    [8,5,9,7,6,1,4,2,3],
    [4,2,6,8,5,3,7,9,1],
    [7,1,3,9,2,4,8,5,6],
    [9,6,1,5,3,7,2,8,4],
    [2,8,7,4,1,9,6,3,5],
    [3,4,5,2,8,6,1,7,9]
];

export const NeonSudoku: React.FC = () => {
    const [grid, setGrid] = useState<(number|null)[][]>([]);
    const [notes, setNotes] = useState<Set<number>[][]>([]);
    const [selected, setSelected] = useState<{r:number, c:number} | null>(null);
    const [mode, setMode] = useState<'INPUT' | 'NOTE'>('INPUT');
    const [theme, setTheme] = useState<'NEON' | 'PAPER'>('NEON');
    const [mistakes, setMistakes] = useState(0);
    
    useEffect(() => {
        // Deep copy
        const g = INITIAL_BOARD.map(r => r.map(c => c === 0 ? null : c));
        setGrid(g);
        
        // Init notes
        const n = Array(9).fill(null).map(() => Array(9).fill(null).map(() => new Set<number>()));
        setNotes(n);
    }, []);

    const handleNumberInput = (num: number) => {
        if (!selected) return;
        const { r, c } = selected;
        
        // Immutable check
        if (INITIAL_BOARD[r][c] !== 0) return;

        if (mode === 'INPUT') {
            // Validate
            if (num === SOLUTION[r][c]) {
                const newGrid = [...grid];
                newGrid[r] = [...newGrid[r]];
                newGrid[r][c] = num;
                setGrid(newGrid);
            } else {
                setMistakes(m => m + 1);
                // Shake effect handled by CSS ideally
            }
        } else {
            // Note mode
            const newNotes = [...notes];
            newNotes[r] = [...newNotes[r]];
            const cellNotes = new Set(newNotes[r][c]);
            if (cellNotes.has(num)) cellNotes.delete(num);
            else cellNotes.add(num);
            newNotes[r][c] = cellNotes;
            setNotes(newNotes);
        }
    };

    return (
        <div className={`w-full h-full flex flex-col items-center justify-center ${theme === 'NEON' ? 'bg-slate-900 text-white' : 'bg-gray-100 text-black'}`}>
            <div className="flex justify-between w-full max-w-md mb-4 px-4">
                <div className="font-bold text-xl">Mistakes: {mistakes}/3</div>
                <button onClick={() => setTheme(t => t === 'NEON' ? 'PAPER' : 'NEON')} className="text-xs border px-2 rounded">THEME</button>
            </div>

            <div className={`grid grid-cols-9 gap-px border-4 ${theme === 'NEON' ? 'border-cyan-500 bg-cyan-900' : 'border-black bg-black'}`}>
                {grid.map((row, r) => row.map((val, c) => {
                    const isInit = INITIAL_BOARD[r][c] !== 0;
                    const isSelected = selected?.r === r && selected?.c === c;
                    
                    // Borders for 3x3 blocks
                    const borderR = (c + 1) % 3 === 0 && c !== 8 ? 'border-r-2' : '';
                    const borderB = (r + 1) % 3 === 0 && r !== 8 ? 'border-b-2' : '';
                    
                    return (
                        <div 
                            key={`${r}-${c}`}
                            onClick={() => setSelected({r, c})}
                            className={`
                                w-8 h-8 md:w-12 md:h-12 flex items-center justify-center cursor-pointer relative
                                ${theme === 'NEON' ? 'bg-slate-800' : 'bg-white'}
                                ${isSelected ? 'bg-yellow-500/50' : ''}
                                ${borderR} ${borderB}
                                ${theme === 'NEON' ? 'border-cyan-700' : 'border-gray-400'}
                            `}
                        >
                            {val ? (
                                <span className={`text-xl font-bold ${isInit ? (theme==='NEON'?'text-gray-400':'text-black') : 'text-cyan-400'}`}>
                                    {val}
                                </span>
                            ) : (
                                <div className="grid grid-cols-3 w-full h-full p-0.5">
                                    {[1,2,3,4,5,6,7,8,9].map(n => (
                                        <div key={n} className="text-[8px] flex items-center justify-center text-gray-500">
                                            {notes[r]?.[c]?.has(n) ? n : ''}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    );
                }))}
            </div>

            <div className="mt-8 grid grid-cols-9 gap-2 w-full max-w-md px-4">
                {[1,2,3,4,5,6,7,8,9].map(n => (
                    <button 
                        key={n}
                        onClick={() => handleNumberInput(n)}
                        className="aspect-square bg-blue-600 rounded text-white font-bold text-xl hover:scale-105 transition-transform"
                    >
                        {n}
                    </button>
                ))}
            </div>

            <div className="mt-4 flex gap-4">
                <button 
                    onClick={() => setMode(m => m === 'INPUT' ? 'NOTE' : 'INPUT')}
                    className={`px-6 py-2 rounded font-bold ${mode === 'NOTE' ? 'bg-yellow-500 text-black' : 'bg-gray-700 text-white'}`}
                >
                    NOTES: {mode}
                </button>
            </div>
        </div>
    );
};