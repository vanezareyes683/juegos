
import React, { useState, useEffect, useRef } from 'react';

const CATEGORIES = {
    TECH: ['REACT', 'LINUX', 'PIXEL', 'CYBER', 'DATA', 'CODE', 'CLOUD', 'WIFI', 'JAVA', 'NODE'],
    ANIMALS: ['LION', 'TIGER', 'BEAR', 'WOLF', 'EAGLE', 'SHARK', 'WHALE', 'PANDA', 'SNAKE', 'CAT'],
    FOOD: ['PIZZA', 'TACO', 'SUSHI', 'PASTA', 'STEAK', 'BURGER', 'APPLE', 'BREAD', 'CAKE', 'CORN'],
    COUNTRIES: ['SPAIN', 'JAPAN', 'BRAZIL', 'CHILE', 'CHINA', 'ITALY', 'INDIA', 'EGYPT', 'PERU', 'USA']
};

const GRID_SIZE = 12;

interface Cell {
    char: string;
    selected: boolean;
    found: boolean;
    highlightColor?: string;
}

export const WordSearch: React.FC = () => {
    const [category, setCategory] = useState<keyof typeof CATEGORIES>('TECH');
    const [grid, setGrid] = useState<Cell[][]>([]);
    const [words, setWords] = useState<string[]>([]);
    const [foundWords, setFoundWords] = useState<string[]>([]);
    const [isSelecting, setIsSelecting] = useState(false);
    const [selectionStart, setSelectionStart] = useState<{r: number, c: number} | null>(null);
    const [currentSelection, setCurrentSelection] = useState<{r: number, c: number}[]>([]);
    const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'WIN'>('MENU');
    const [time, setTime] = useState(0);

    // Init
    useEffect(() => {
        let interval: any;
        if (gameState === 'PLAYING') {
            interval = setInterval(() => setTime(t => t + 1), 1000);
        }
        return () => clearInterval(interval);
    }, [gameState]);

    const generateGrid = (cat: keyof typeof CATEGORIES) => {
        // Initialize empty grid
        const newGrid: Cell[][] = Array(GRID_SIZE).fill(null).map(() => 
            Array(GRID_SIZE).fill(null).map(() => ({ char: '', selected: false, found: false }))
        );
        
        const wordList = CATEGORIES[cat];
        const placedWords: string[] = [];

        // Simple Placement Logic
        wordList.forEach(word => {
            let placed = false;
            let attempts = 0;
            while (!placed && attempts < 100) {
                const dir = Math.floor(Math.random() * 3); // 0: Horiz, 1: Vert, 2: Diag
                const r = Math.floor(Math.random() * GRID_SIZE);
                const c = Math.floor(Math.random() * GRID_SIZE);
                
                if (canPlace(newGrid, word, r, c, dir)) {
                    placeWord(newGrid, word, r, c, dir);
                    placedWords.push(word);
                    placed = true;
                }
                attempts++;
            }
        });

        // Fill empty
        const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
                if (newGrid[r][c].char === '') {
                    newGrid[r][c].char = alphabet[Math.floor(Math.random() * alphabet.length)];
                }
            }
        }

        setGrid(newGrid);
        setWords(placedWords);
        setFoundWords([]);
        setGameState('PLAYING');
        setTime(0);
    };

    const canPlace = (g: Cell[][], word: string, r: number, c: number, dir: number) => {
        if (dir === 0) { // Horizontal
            if (c + word.length > GRID_SIZE) return false;
            for (let i = 0; i < word.length; i++) {
                if (g[r][c + i].char !== '' && g[r][c + i].char !== word[i]) return false;
            }
        } else if (dir === 1) { // Vertical
            if (r + word.length > GRID_SIZE) return false;
            for (let i = 0; i < word.length; i++) {
                if (g[r + i][c].char !== '' && g[r + i][c].char !== word[i]) return false;
            }
        } else { // Diagonal
            if (r + word.length > GRID_SIZE || c + word.length > GRID_SIZE) return false;
            for (let i = 0; i < word.length; i++) {
                if (g[r + i][c + i].char !== '' && g[r + i][c + i].char !== word[i]) return false;
            }
        }
        return true;
    };

    const placeWord = (g: Cell[][], word: string, r: number, c: number, dir: number) => {
        for (let i = 0; i < word.length; i++) {
            if (dir === 0) g[r][c + i].char = word[i];
            else if (dir === 1) g[r + i][c].char = word[i];
            else g[r + i][c + i].char = word[i];
        }
    };

    // --- INTERACTION ---
    const handleDown = (r: number, c: number) => {
        setIsSelecting(true);
        setSelectionStart({r, c});
        setCurrentSelection([{r, c}]);
    };

    const handleEnter = (r: number, c: number) => {
        if (!isSelecting || !selectionStart) return;
        
        // Determine valid line (Horiz, Vert, Diag)
        const start = selectionStart;
        const diffR = r - start.r;
        const diffC = c - start.c;

        const newSelection = [];
        const steps = Math.max(Math.abs(diffR), Math.abs(diffC));
        
        // Strict axis locking
        let dr = 0;
        let dc = 0;

        if (diffR === 0) dc = diffC > 0 ? 1 : -1; // Horizontal
        else if (diffC === 0) dr = diffR > 0 ? 1 : -1; // Vertical
        else if (Math.abs(diffR) === Math.abs(diffC)) { // Diagonal
             dr = diffR > 0 ? 1 : -1;
             dc = diffC > 0 ? 1 : -1;
        } else {
            return; // Invalid movement
        }

        for (let i = 0; i <= steps; i++) {
            newSelection.push({ r: start.r + (dr * i), c: start.c + (dc * i) });
        }
        setCurrentSelection(newSelection);
    };

    const handleUp = () => {
        if (!isSelecting) return;
        setIsSelecting(false);
        
        // Check word
        const selectedWord = currentSelection.map(pos => grid[pos.r][pos.c].char).join('');
        const reverseWord = selectedWord.split('').reverse().join('');
        
        if ((words.includes(selectedWord) && !foundWords.includes(selectedWord)) || 
            (words.includes(reverseWord) && !foundWords.includes(reverseWord))) {
            
            const wordFound = words.includes(selectedWord) ? selectedWord : reverseWord;
            setFoundWords(prev => [...prev, wordFound]);
            
            // Mark grid permanently
            const newGrid = [...grid];
            currentSelection.forEach(pos => {
                newGrid[pos.r][pos.c].found = true;
                newGrid[pos.r][pos.c].highlightColor = '#22c55e';
            });
            setGrid(newGrid);

            if (foundWords.length + 1 === words.length) {
                setGameState('WIN');
            }
        }
        
        setCurrentSelection([]);
        setSelectionStart(null);
    };

    // Render Helpers
    const isCellSelected = (r: number, c: number) => {
        return currentSelection.some(pos => pos.r === r && pos.c === c);
    };

    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-indigo-950 text-white select-none" onMouseUp={handleUp} onTouchEnd={handleUp}>
            {gameState === 'MENU' && (
                <div className="flex flex-col items-center gap-6 animate-in zoom-in">
                    <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-200 drop-shadow-lg">WORD HUNT PRO</h1>
                    <div className="grid grid-cols-2 gap-4">
                        {Object.keys(CATEGORIES).map(cat => (
                            <button 
                                key={cat}
                                onClick={() => { setCategory(cat as any); generateGrid(cat as any); }}
                                className="px-8 py-4 bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl font-bold text-xl transition-all hover:scale-105"
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {gameState === 'PLAYING' && (
                <div className="flex gap-8 items-start">
                    {/* GRID */}
                    <div className="bg-black/40 p-4 rounded-xl border-4 border-indigo-500/50 shadow-2xl touch-none">
                        {grid.map((row, r) => (
                            <div key={r} className="flex">
                                {row.map((cell, c) => (
                                    <div 
                                        key={`${r}-${c}`}
                                        onMouseDown={() => handleDown(r, c)}
                                        onMouseEnter={() => handleEnter(r, c)}
                                        // Touch Support simulation
                                        onTouchStart={(e) => { e.preventDefault(); handleDown(r,c); }}
                                        
                                        className={`
                                            w-8 h-8 md:w-10 md:h-10 flex items-center justify-center font-bold text-lg cursor-pointer transition-colors duration-150
                                            ${cell.found ? 'bg-green-600 text-white' : ''}
                                            ${isCellSelected(r, c) ? 'bg-yellow-400 text-black scale-110 shadow-lg z-10' : ''}
                                            ${!cell.found && !isCellSelected(r, c) ? 'hover:bg-white/10' : ''}
                                        `}
                                    >
                                        {cell.char}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>

                    {/* SIDEBAR */}
                    <div className="flex flex-col gap-4">
                        <div className="bg-indigo-900 p-4 rounded-xl border border-indigo-500/30">
                            <div className="text-xs font-bold text-indigo-300 uppercase mb-1">CATEGORY</div>
                            <div className="text-xl font-black">{category}</div>
                            <div className="mt-2 text-3xl font-mono">{Math.floor(time / 60)}:{String(time % 60).padStart(2, '0')}</div>
                        </div>
                        
                        <div className="bg-black/20 p-4 rounded-xl border border-white/5 min-w-[150px]">
                            <h3 className="font-bold border-b border-white/10 pb-2 mb-2">WORDS</h3>
                            <ul className="space-y-1 text-sm">
                                {words.map(w => (
                                    <li key={w} className={`flex items-center gap-2 ${foundWords.includes(w) ? 'text-green-400 line-through opacity-50' : 'text-white'}`}>
                                        {foundWords.includes(w) && '✓'} {w}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            {gameState === 'WIN' && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20 animate-in fade-in">
                    <h1 className="text-6xl font-black text-green-400 mb-4">COMPLETE!</h1>
                    <p className="text-2xl text-white mb-8">Time: {time}s</p>
                    <button onClick={() => setGameState('MENU')} className="px-8 py-3 bg-white text-black font-bold rounded hover:bg-gray-200">
                        PLAY AGAIN
                    </button>
                </div>
            )}
        </div>
    );
};
