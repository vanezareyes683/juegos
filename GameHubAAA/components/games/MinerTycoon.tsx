
import React, { useState, useEffect } from 'react';

export const MinerTycoon: React.FC = () => {
    const [depth, setDepth] = useState(0);
    const [money, setMoney] = useState(0);
    const [drillPower, setDrillPower] = useState(1);
    const [autoMiners, setAutoMiners] = useState(0);

    const UPGRADE_COST = Math.floor(10 * Math.pow(1.5, drillPower));
    const AUTOMINER_COST = Math.floor(50 * Math.pow(1.2, autoMiners));

    // Auto Mine Loop
    useEffect(() => {
        const interval = setInterval(() => {
            if (autoMiners > 0) {
                setDepth(d => d + autoMiners);
                setMoney(m => m + (autoMiners * 2));
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [autoMiners]);

    const mine = () => {
        setDepth(d => d + drillPower);
        setMoney(m => m + (drillPower * 5)); // Money per click based on power
    };

    const upgradeDrill = () => {
        if (money >= UPGRADE_COST) {
            setMoney(m => m - UPGRADE_COST);
            setDrillPower(p => p + 1);
        }
    };

    const buyAutoMiner = () => {
        if (money >= AUTOMINER_COST) {
            setMoney(m => m - AUTOMINER_COST);
            setAutoMiners(a => a + 1);
        }
    };

    return (
        <div className="w-full h-full bg-amber-950 flex flex-col items-center relative overflow-hidden">
            {/* Background Layers */}
            <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/rocky-wall.png')]"></div>
            
            <div className="z-10 flex flex-col items-center w-full max-w-md mt-10">
                <div className="bg-black/60 backdrop-blur-md p-6 rounded-2xl border border-amber-600/30 shadow-2xl w-full text-center">
                    <h2 className="text-3xl font-black text-amber-500 mb-2">DEEP DRILL CORP</h2>
                    <div className="text-5xl font-mono text-green-400 mb-4">${money}</div>
                    <div className="text-xl text-gray-400 font-mono mb-6">DEPTH: {depth}m</div>

                    <button 
                        onClick={mine}
                        className="w-full h-24 bg-gradient-to-b from-red-600 to-red-800 rounded-xl shadow-[0_5px_0_#7f1d1d] active:shadow-none active:translate-y-[5px] transition-all flex items-center justify-center gap-4 group"
                    >
                        <span className="text-4xl group-active:animate-spin">⚙️</span>
                        <span className="text-2xl font-black text-white">DRILL</span>
                    </button>
                </div>

                <div className="mt-8 w-full grid grid-cols-2 gap-4">
                    <button 
                        onClick={upgradeDrill}
                        disabled={money < UPGRADE_COST}
                        className="bg-slate-800 p-4 rounded-xl border border-white/10 hover:bg-slate-700 disabled:opacity-50 transition-all text-left"
                    >
                        <div className="text-xs text-gray-400 font-bold">UPGRADE BIT</div>
                        <div className="text-xl font-bold text-white">Lvl {drillPower}</div>
                        <div className="text-green-400 font-mono">${UPGRADE_COST}</div>
                    </button>

                    <button 
                        onClick={buyAutoMiner}
                        disabled={money < AUTOMINER_COST}
                        className="bg-slate-800 p-4 rounded-xl border border-white/10 hover:bg-slate-700 disabled:opacity-50 transition-all text-left"
                    >
                        <div className="text-xs text-gray-400 font-bold">AUTO MINER</div>
                        <div className="text-xl font-bold text-white">Count: {autoMiners}</div>
                        <div className="text-green-400 font-mono">${AUTOMINER_COST}</div>
                    </button>
                </div>
            </div>
        </div>
    );
};
