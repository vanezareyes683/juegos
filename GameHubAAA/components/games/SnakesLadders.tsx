
import React, { useState, useEffect, useRef } from 'react';

// --- CONFIG ---
const BOARD_SIZE = 10; // 10x10 = 100 squares
// Special Tiles
const TILES: Record<number, { type: 'LADDER' | 'DRAGON' | 'SKULL' | 'PIT', dest?: number }> = {
    // Ladders (Up)
    3: { type: 'LADDER', dest: 22 },
    6: { type: 'LADDER', dest: 25 },
    20: { type: 'LADDER', dest: 59 },
    57: { type: 'LADDER', dest: 96 },
    // Dragons (Down)
    26: { type: 'DRAGON', dest: 10 },
    50: { type: 'DRAGON', dest: 5 },
    80: { type: 'DRAGON', dest: 45 },
    98: { type: 'DRAGON', dest: 2 }, // Big fall
    // Pits (Skip turn - logic simplified to move back 5)
    43: { type: 'PIT', dest: 38 },
    // Skulls (Reset or big damage)
    95: { type: 'SKULL', dest: 1 },
};

export const SnakesLadders: React.FC = () => {
    const [players, setPlayers] = useState([
        { id: 0, name: 'P1', pos: 1, color: '#22d3ee', avatar: '😎' },
        { id: 1, name: 'CPU', pos: 1, color: '#f472b6', avatar: '🤖' }
    ]);
    const [turn, setTurn] = useState(0);
    const [dice, setDice] = useState<number | null>(null);
    const [rolling, setRolling] = useState(false);
    const [log, setLog] = useState<string[]>(['Game Start!']);
    
    // Powerups
    const [coins, setCoins] = useState(200);
    const [shield, setShield] = useState(false);

    // --- LOGIC ---
    const rollDice = () => {
        if (rolling) return;
        setRolling(true);
        
        let count = 0;
        const interval = setInterval(() => {
            setDice(Math.ceil(Math.random() * 6));
            count++;
            if (count > 10) {
                clearInterval(interval);
                const val = Math.ceil(Math.random() * 6);
                setDice(val);
                setRolling(false);
                movePlayer(val);
            }
        }, 50);
    };

    const movePlayer = (steps: number) => {
        const p = players[turn];
        let nextPos = p.pos + steps;
        if (nextPos > 100) nextPos = 100 - (nextPos - 100); // Bounce back

        addLog(`${p.name} rolled ${steps}. Moved to ${nextPos}.`);

        // Check Special Tile
        const special = TILES[nextPos];
        if (special) {
            if (special.type === 'DRAGON' && shield && turn === 0) {
                addLog(`Shield blocked Dragon!`);
                setShield(false);
            } else {
                setTimeout(() => {
                    let finalDest = special.dest || nextPos; // Should always have dest
                    addLog(`${special.type}! Moving to ${finalDest}`);
                    updatePos(turn, finalDest);
                    checkWin(finalDest);
                    if (!checkWin(finalDest)) nextTurn();
                }, 1000);
                updatePos(turn, nextPos); // Move visually to trigger tile first
                return;
            }
        }
        
        updatePos(turn, nextPos);
        if (!checkWin(nextPos)) nextTurn();
    };

    const updatePos = (pId: number, pos: number) => {
        setPlayers(prev => prev.map(p => p.id === pId ? { ...p, pos } : p));
    };

    const checkWin = (pos: number) => {
        if (pos === 100) {
            addLog(`${players[turn].name} WINS!`);
            return true;
        }
        return false;
    };

    const nextTurn = () => {
        setTimeout(() => {
            const next = (turn + 1) % players.length;
            setTurn(next);
            setDice(null);
            
            if (next === 1) { // Bot
                setTimeout(rollDice, 1000);
            }
        }, 500);
    };

    const addLog = (msg: string) => setLog(prev => [msg, ...prev].slice(0, 5));

    const buyShield = () => {
        if (coins >= 50 && !shield) {
            setCoins(c => c - 50);
            setShield(true);
        }
    };

    // --- RENDER ---
    return (
        <div className="w-full h-full flex flex-col md:flex-row bg-slate-900 p-4 gap-4">
            {/* BOARD */}
            <div className="flex-1 aspect-square max-h-[80vh] bg-slate-800 rounded-xl border-4 border-slate-700 relative grid grid-cols-10 grid-rows-10 gap-0.5 p-1 shadow-2xl">
                {Array.from({length: 100}, (_, i) => {
                    // Calculate board numbers (zigzag)
                    const row = Math.floor(i / 10);
                    const col = i % 10;
                    // Row 0 is top (100-91), Row 9 is bottom (1-10)
                    // Actual board usually starts bottom left.
                    // Let's map i (0-99) to board number logic
                    const y = 9 - row;
                    let x = col;
                    if (y % 2 === 1) x = 9 - col; // Zigzag
                    const num = (y * 10) + x + 1;
                    
                    const tile = TILES[num];

                    return (
                        <div key={i} className={`relative flex items-center justify-center text-xs font-bold rounded-sm
                            ${(x+y)%2===0 ? 'bg-slate-700/50' : 'bg-slate-600/50'}
                            ${tile?.type === 'LADDER' ? 'bg-green-900/50' : ''}
                            ${tile?.type === 'DRAGON' ? 'bg-red-900/50' : ''}
                        `}>
                            <span className="opacity-30 absolute top-0 left-1">{num}</span>
                            {tile?.type === 'LADDER' && <span className="text-2xl">🪜</span>}
                            {tile?.type === 'DRAGON' && <span className="text-2xl">🐉</span>}
                            {tile?.type === 'SKULL' && <span className="text-2xl">💀</span>}
                            
                            {/* Players */}
                            <div className="absolute flex gap-1">
                                {players.map(p => p.pos === num && (
                                    <div key={p.id} className="w-6 h-6 rounded-full border-2 border-white shadow-lg flex items-center justify-center text-xs bg-black" style={{backgroundColor: p.color}}>
                                        {p.avatar}
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* SIDEBAR */}
            <div className="w-full md:w-80 flex flex-col gap-4">
                <div className="bg-black/40 p-4 rounded-xl border border-white/10">
                    <h1 className="text-2xl font-black text-emerald-400 mb-4 italic">DRAGONS & LADDERS</h1>
                    
                    <div className="flex justify-between items-center mb-4 bg-slate-800 p-2 rounded">
                        <div className={`font-bold ${turn===0?'text-cyan-400 animate-pulse':''}`}>YOU</div>
                        <div className="text-2xl font-black bg-white text-black w-12 h-12 flex items-center justify-center rounded-lg">
                            {rolling ? <span className="animate-spin">🎲</span> : (dice || '-')}
                        </div>
                        <div className={`font-bold ${turn===1?'text-pink-400 animate-pulse':''}`}>CPU</div>
                    </div>
                    
                    <button 
                        onClick={rollDice} 
                        disabled={turn !== 0 || rolling}
                        className="w-full py-3 bg-blue-600 text-white font-bold rounded-lg shadow-lg disabled:opacity-50 hover:scale-105 transition-transform"
                    >
                        ROLL DICE
                    </button>
                </div>

                <div className="bg-black/40 p-4 rounded-xl border border-white/10 flex-1 flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                        <span className="text-yellow-400 font-bold">{coins} 🪙</span>
                        <button 
                            onClick={buyShield}
                            disabled={shield || coins < 50}
                            className={`px-3 py-1 rounded text-xs font-bold border ${shield ? 'bg-green-600 text-white' : 'border-emerald-500 text-emerald-400'}`}
                        >
                            {shield ? 'ACTIVE' : 'BUY SHIELD (50)'}
                        </button>
                    </div>
                    
                    <div className="flex-1 bg-slate-900 rounded p-2 overflow-y-auto font-mono text-xs text-gray-400 space-y-1 h-32">
                        {log.map((l, i) => <div key={i}>&gt; {l}</div>)}
                    </div>
                </div>
            </div>
        </div>
    );
};
