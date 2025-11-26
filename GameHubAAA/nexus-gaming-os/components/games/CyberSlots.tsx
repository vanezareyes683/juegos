
import React, { useState, useEffect, useRef } from 'react';

const SYMBOLS = ['🍒', '🍋', '🍇', '🔔', '💎', '7️⃣'];
const WEIGHTS = [40, 30, 15, 10, 4, 1]; // Probabilities

export const CyberSlots: React.FC = () => {
    const [reels, setReels] = useState([0, 0, 0]);
    const [spinning, setSpinning] = useState(false);
    const [balance, setBalance] = useState(1000);
    const [bet, setBet] = useState(10);
    const [message, setMessage] = useState('');
    const [autoSpin, setAutoSpin] = useState(false);

    // Visual Refs
    const reelRefs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];

    useEffect(() => {
        if (autoSpin && !spinning && balance >= bet) {
            const timer = setTimeout(spin, 1000);
            return () => clearTimeout(timer);
        } else if (autoSpin && balance < bet) {
            setAutoSpin(false);
        }
    }, [autoSpin, spinning, balance, bet]);

    const getRandomSymbol = () => {
        const rand = Math.random() * 100;
        let sum = 0;
        for (let i = 0; i < WEIGHTS.length; i++) {
            sum += WEIGHTS[i];
            if (rand < sum) return i;
        }
        return 0;
    };

    const spin = () => {
        if (spinning || balance < bet) return;
        setBalance(b => b - bet);
        setSpinning(true);
        setMessage('');

        // Determine Outcome immediately (Server-side simulation)
        const outcomes = [getRandomSymbol(), getRandomSymbol(), getRandomSymbol()];

        // Animation
        reelRefs.forEach((ref, i) => {
            if (ref.current) {
                // Reset transition
                ref.current.style.transition = 'none';
                ref.current.style.transform = `translateY(0)`;
                
                // Force reflow
                void ref.current.offsetHeight;

                // Animate to specific position
                // We simulate spinning by moving a long strip. 
                // Since we use React state for final render, we'll just use CSS animation class for blur/motion
                // and then set state after delay.
            }
        });

        // Simulate delay per reel
        setTimeout(() => {
            setReels([outcomes[0], 0, 0]);
        }, 1000);
        setTimeout(() => {
            setReels([outcomes[0], outcomes[1], 0]);
        }, 1500);
        setTimeout(() => {
            setReels(outcomes);
            setSpinning(false);
            checkWin(outcomes);
        }, 2000);
    };

    const checkWin = (outcome: number[]) => {
        if (outcome[0] === outcome[1] && outcome[1] === outcome[2]) {
            const symbol = outcome[0];
            let multi = 0;
            if (symbol === 5) multi = 100; // 777
            else if (symbol === 4) multi = 50; // Diamond
            else if (symbol === 3) multi = 20; // Bell
            else multi = 10; // Fruits
            
            const win = bet * multi;
            setBalance(b => b + win);
            setMessage(`JACKPOT! +$${win}`);
        } else if (outcome[0] === outcome[1] || outcome[1] === outcome[2] || outcome[0] === outcome[2]) {
            // Pair
            const win = bet * 2;
            setBalance(b => b + win);
            setMessage(`SMALL WIN +$${win}`);
        }
    };

    const getSymbolChar = (idx: number) => SYMBOLS[idx];

    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-black relative overflow-hidden">
            {/* Background FX */}
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20 animate-pulse"></div>
            
            <div className="z-10 w-full max-w-2xl bg-slate-900/90 p-8 rounded-3xl border-4 border-fuchsia-500 shadow-[0_0_100px_rgba(217,70,239,0.3)] flex flex-col gap-8">
                
                {/* Header */}
                <div className="flex justify-between items-center bg-black/50 p-4 rounded-xl border border-fuchsia-500/30">
                    <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-cyan-400 italic">CYBER SLOTS</h1>
                    <div className="text-3xl font-mono text-yellow-400 font-bold">${balance}</div>
                </div>

                {/* Reels */}
                <div className="flex gap-4 justify-center h-64 bg-black rounded-xl border-2 border-slate-700 p-4 relative overflow-hidden">
                    {/* Payline */}
                    <div className="absolute top-1/2 left-0 w-full h-1 bg-red-600 z-20 opacity-50 pointer-events-none"></div>

                    {reels.map((val, i) => (
                        <div key={i} className="flex-1 bg-slate-800 rounded-lg border border-slate-600 flex flex-col items-center justify-center overflow-hidden relative">
                            <div className={`text-8xl transition-transform duration-200 ${spinning && i >= (spinning ? 1 : 3) ? 'animate-spin-slow blur-sm' : ''}`}>
                                {spinning && (i === 2 || (i === 1 && reels[1] === 0)) ? '🎰' : getSymbolChar(val)}
                            </div>
                            {/* Shadow Gradient */}
                            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/60 pointer-events-none"></div>
                        </div>
                    ))}
                </div>

                {/* Controls */}
                <div className="flex flex-col gap-4">
                    <div className="flex justify-center gap-4">
                        <div className="bg-slate-800 px-4 py-2 rounded-lg border border-white/10">
                            <span className="text-xs text-gray-400 uppercase block">Bet</span>
                            <div className="flex items-center gap-2">
                                <button onClick={() => setBet(Math.max(10, bet-10))} className="text-red-400 font-bold">-</button>
                                <span className="text-xl font-bold text-white">${bet}</span>
                                <button onClick={() => setBet(bet+10)} className="text-green-400 font-bold">+</button>
                            </div>
                        </div>
                        
                        <div className="bg-slate-800 px-4 py-2 rounded-lg border border-white/10 flex-1 flex items-center justify-center">
                            <span className="text-xl font-bold text-cyan-400 animate-pulse">{message || 'GOOD LUCK'}</span>
                        </div>
                    </div>

                    <div className="flex gap-4">
                        <button 
                            onClick={() => setAutoSpin(!autoSpin)}
                            className={`flex-1 py-4 font-bold rounded-xl border-2 transition-all ${autoSpin ? 'bg-red-900 border-red-500 text-red-100' : 'bg-slate-800 border-slate-600 text-gray-400'}`}
                        >
                            {autoSpin ? 'STOP AUTO' : 'AUTO SPIN'}
                        </button>
                        <button 
                            onClick={spin} 
                            disabled={spinning || balance < bet}
                            className="flex-[2] py-4 bg-gradient-to-b from-yellow-400 to-orange-600 text-black font-black text-3xl rounded-xl shadow-[0_5px_0_#b45309] active:translate-y-[5px] active:shadow-none disabled:opacity-50 disabled:translate-y-0"
                        >
                            SPIN
                        </button>
                        <button 
                            onClick={() => setBet(balance)}
                            className="flex-1 py-4 bg-slate-800 border-2 border-yellow-500 text-yellow-400 font-bold rounded-xl hover:bg-slate-700"
                        >
                            MAX BET
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
