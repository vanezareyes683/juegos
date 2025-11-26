
import React, { useState, useEffect } from 'react';

type Color = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange' | null;
const COLORS: Record<string, string> = {
    red: 'bg-red-500 shadow-[0_0_10px_#ef4444]',
    blue: 'bg-blue-500 shadow-[0_0_10px_#3b82f6]',
    green: 'bg-green-500 shadow-[0_0_10px_#22c55e]',
    yellow: 'bg-yellow-400 shadow-[0_0_10px_#facc15]',
    purple: 'bg-purple-500 shadow-[0_0_10px_#a855f7]',
    orange: 'bg-orange-500 shadow-[0_0_10px_#f97316]',
};

const LEVELS: Color[][][] = [
    // Level 1
    [
        ['red', 'blue', 'red', 'blue'],
        ['blue', 'red', 'blue', 'red'],
        [],
        []
    ],
    // Level 2
    [
        ['red', 'blue', 'green', 'red'],
        ['blue', 'red', 'green', 'blue'],
        ['green', 'red', 'blue', 'green'],
        [],
        []
    ],
    // Level 3 (Harder)
    [
        ['yellow', 'blue', 'green', 'red'],
        ['green', 'red', 'blue', 'yellow'],
        ['blue', 'yellow', 'red', 'green'],
        ['red', 'green', 'yellow', 'blue'],
        [],
        []
    ],
     // Level 4 (Expert)
     [
        ['purple', 'orange', 'green', 'red'],
        ['green', 'red', 'purple', 'orange'],
        ['orange', 'purple', 'red', 'green'],
        ['red', 'green', 'orange', 'purple'],
        [],
        [],
        []
    ]
];

export const ColorTube: React.FC = () => {
    const [level, setLevel] = useState(0);
    const [tubes, setTubes] = useState<Color[][]>(LEVELS[0]);
    const [selectedTube, setSelectedTube] = useState<number | null>(null);
    const [win, setWin] = useState(false);
    const [history, setHistory] = useState<Color[][][]>([]);

    // Reset when level changes
    useEffect(() => {
        if (level < LEVELS.length) {
            setTubes(JSON.parse(JSON.stringify(LEVELS[level])));
            setWin(false);
            setHistory([]);
            setSelectedTube(null);
        }
    }, [level]);

    const handleTubeClick = (index: number) => {
        if (win) return;

        if (selectedTube === null) {
            // Select source
            if (tubes[index].length > 0) setSelectedTube(index);
        } else {
            // Try to pour
            if (selectedTube === index) {
                setSelectedTube(null); // Deselect
                return;
            }

            const source = [...tubes[selectedTube]];
            const target = [...tubes[index]];
            
            if (source.length === 0) return;
            
            const colorToMove = source[source.length - 1];
            
            // Valid move? (Target empty OR same color on top, AND target has space)
            if (target.length < 4 && (target.length === 0 || target[target.length - 1] === colorToMove)) {
                // Save state for Undo
                setHistory(prev => [...prev, JSON.parse(JSON.stringify(tubes))]);

                source.pop();
                target.push(colorToMove);
                
                const newTubes = [...tubes];
                newTubes[selectedTube] = source;
                newTubes[index] = target;
                setTubes(newTubes);
                checkWin(newTubes);
            }
            setSelectedTube(null);
        }
    };

    const checkWin = (currentTubes: Color[][]) => {
        const isWin = currentTubes.every(t => t.length === 0 || (t.length === 4 && t.every(c => c === t[0])));
        if (isWin) setWin(true);
    };

    const undo = () => {
        if (history.length > 0) {
            const previous = history[history.length - 1];
            setTubes(previous);
            setHistory(prev => prev.slice(0, -1));
            setSelectedTube(null);
        }
    };

    const nextLevel = () => {
        if (level < LEVELS.length - 1) {
            setLevel(l => l + 1);
        } else {
            alert("All levels complete! Resetting.");
            setLevel(0);
        }
    };

    return (
        <div className="w-full h-full bg-gray-900 flex flex-col items-center justify-center p-8 relative">
            <div className="absolute top-4 left-4 text-gray-500 font-bold text-xl">LEVEL {level + 1}</div>
            <div className="absolute top-4 right-4 flex gap-2">
                 <button onClick={undo} disabled={history.length === 0} className="px-4 py-2 bg-gray-700 text-white rounded disabled:opacity-50">UNDO</button>
                 <button onClick={() => setLevel(l => l)} className="px-4 py-2 bg-red-900 text-white rounded">RESET</button>
            </div>

            <h2 className="text-3xl font-bold text-white mb-12 tracking-widest text-shadow-glow">COLOR TUBE MASTER</h2>
            
            <div className="flex flex-wrap justify-center gap-8 items-end">
                {tubes.map((tube, i) => (
                    <div 
                        key={i}
                        onClick={() => handleTubeClick(i)}
                        className={`w-14 h-52 border-4 rounded-b-2xl flex flex-col-reverse overflow-hidden cursor-pointer transition-all duration-300 relative bg-white/5
                            ${selectedTube === i ? 'translate-y-[-20px] border-white shadow-[0_0_25px_rgba(255,255,255,0.4)]' : 'border-white/30 hover:border-white/60'}
                        `}
                    >
                        {tube.map((color, j) => (
                            <div key={j} className={`w-full h-12 ${color ? COLORS[color] : ''} transition-all duration-500 animate-in slide-in-from-top-4`} />
                        ))}
                        {/* Glass Reflection */}
                        <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent pointer-events-none" />
                    </div>
                ))}
            </div>

            {win && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20 backdrop-blur-sm animate-in zoom-in duration-300">
                    <h2 className="text-6xl text-green-400 font-black mb-4 drop-shadow-xl">LEVEL COMPLETE!</h2>
                    <button onClick={nextLevel} className="px-10 py-4 bg-white text-black font-black text-xl rounded-full hover:scale-110 transition-transform shadow-[0_0_30px_white]">
                        {level < LEVELS.length - 1 ? 'NEXT LEVEL ▶' : 'REPLAY ALL ↺'}
                    </button>
                </div>
            )}
        </div>
    );
};
