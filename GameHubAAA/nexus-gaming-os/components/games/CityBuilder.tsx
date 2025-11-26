
import React, { useState, useEffect } from 'react';

type TileType = 'EMPTY' | 'RESIDENTIAL' | 'COMMERCIAL' | 'POWER';
interface Tile { x: number; y: number; type: TileType; level: number; }

const COSTS = {
    RESIDENTIAL: 50,
    COMMERCIAL: 100,
    POWER: 200
};

export const CityBuilder: React.FC = () => {
    const [grid, setGrid] = useState<Tile[]>([]);
    const [money, setMoney] = useState(500);
    const [pop, setPop] = useState(0);
    const [power, setPower] = useState(10);
    const [selected, setSelected] = useState<TileType>('RESIDENTIAL');
    const GRID_SIZE = 8;

    useEffect(() => {
        const init = [];
        for(let y=0; y<GRID_SIZE; y++) {
            for(let x=0; x<GRID_SIZE; x++) {
                init.push({ x, y, type: 'EMPTY' as TileType, level: 1 });
            }
        }
        setGrid(init);
        
        // Game Loop
        const interval = setInterval(() => {
            setGrid(g => {
                let newMoney = 0;
                let newPop = 0;
                let powerUsage = 0;
                let powerGen = 0;

                g.forEach(t => {
                    if (t.type === 'RESIDENTIAL') {
                        newPop += 10 * t.level;
                        powerUsage += 1;
                    }
                    if (t.type === 'COMMERCIAL') {
                        newMoney += 5 * t.level;
                        powerUsage += 2;
                    }
                    if (t.type === 'POWER') {
                        powerGen += 20;
                    }
                });

                setMoney(m => m + newMoney);
                setPop(newPop);
                setPower(powerGen - powerUsage);
                return g;
            });
        }, 2000); // Tick every 2s

        return () => clearInterval(interval);
    }, []);

    const build = (index: number) => {
        if (grid[index].type !== 'EMPTY') return;
        if (selected === 'EMPTY') return;
        
        const cost = COSTS[selected as keyof typeof COSTS];
        if (money >= cost) {
            setMoney(m => m - cost);
            const newGrid = [...grid];
            newGrid[index] = { ...newGrid[index], type: selected };
            setGrid(newGrid);
        }
    };

    const getColor = (type: TileType) => {
        switch(type) {
            case 'RESIDENTIAL': return 'bg-green-500 shadow-[0_0_10px_#22c55e]';
            case 'COMMERCIAL': return 'bg-blue-500 shadow-[0_0_10px_#3b82f6]';
            case 'POWER': return 'bg-yellow-500 shadow-[0_0_10px_#eab308]';
            default: return 'bg-slate-800 hover:bg-slate-700';
        }
    };

    return (
        <div className="w-full h-full bg-slate-950 flex flex-col items-center p-4">
            <div className="w-full max-w-2xl flex justify-between bg-slate-900 p-4 rounded-xl border border-white/10 mb-6 shadow-lg">
                <div className="text-green-400 font-bold font-mono text-xl">${money}</div>
                <div className="text-blue-400 font-bold font-mono text-xl">Pop: {pop}</div>
                <div className={`${power >= 0 ? 'text-yellow-400' : 'text-red-500 animate-pulse'} font-bold font-mono text-xl`}>⚡ {power}</div>
            </div>

            <div className="grid grid-cols-8 gap-1 bg-slate-900 p-2 rounded-xl border border-white/10 shadow-2xl">
                {grid.map((tile, i) => (
                    <div 
                        key={i}
                        onClick={() => build(i)}
                        className={`w-10 h-10 md:w-14 md:h-14 rounded transition-all cursor-pointer border border-white/5 ${getColor(tile.type)} flex items-center justify-center text-xl`}
                    >
                        {tile.type === 'RESIDENTIAL' && '🏠'}
                        {tile.type === 'COMMERCIAL' && '🏢'}
                        {tile.type === 'POWER' && '🏭'}
                    </div>
                ))}
            </div>

            <div className="mt-8 flex gap-4">
                {(Object.keys(COSTS) as Array<keyof typeof COSTS>).map(type => (
                    <button 
                        key={type}
                        onClick={() => setSelected(type)}
                        className={`flex flex-col items-center p-3 rounded-xl border-2 transition-all ${selected === type ? 'border-white bg-white/10 scale-105' : 'border-transparent bg-slate-800 hover:bg-slate-700'}`}
                    >
                        <span className="font-bold text-xs text-white">{type}</span>
                        <span className="text-green-400 font-mono text-xs">${COSTS[type]}</span>
                    </button>
                ))}
            </div>
        </div>
    );
};
