
import React, { useRef, useEffect, useState } from 'react';

const NUMBERS = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const REDS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];

export const NeonRoulette: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [balance, setBalance] = useState(1000);
    const [bets, setBets] = useState<{type: string, val: number | string, amount: number}[]>([]);
    const [spinning, setSpinning] = useState(false);
    const [lastWin, setLastWin] = useState<number | null>(null);
    const [chipValue, setChipValue] = useState(10);
    
    const angleRef = useRef(0);
    const speedRef = useRef(0);
    const reqRef = useRef(0);

    // Draw Wheel Loop
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const render = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const CX = canvas.width / 2;
            const CY = canvas.height / 2;
            const RADIUS = 180;
            const sliceAngle = (Math.PI * 2) / NUMBERS.length;

            ctx.save();
            ctx.translate(CX, CY);
            ctx.rotate(angleRef.current);

            // Draw Slices
            NUMBERS.forEach((num, i) => {
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.arc(0, 0, RADIUS, i * sliceAngle, (i + 1) * sliceAngle);
                ctx.fillStyle = num === 0 ? '#22c55e' : REDS.includes(num) ? '#ef4444' : '#1f2937';
                ctx.fill();
                ctx.stroke();

                // Text
                ctx.save();
                ctx.rotate((i + 0.5) * sliceAngle);
                ctx.fillStyle = '#fff';
                ctx.font = '12px Arial';
                ctx.textAlign = 'right';
                ctx.fillText(num.toString(), RADIUS - 10, 5);
                ctx.restore();
            });
            
            // Center
            ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fillStyle = '#fbbf24'; ctx.fill();

            ctx.restore();

            // Ball
            // Simplified: Ball is static at top, wheel spins
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(CX, CY - RADIUS + 10, 6, 0, Math.PI*2);
            ctx.fill();

            // Pointer
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath(); ctx.moveTo(CX, CY - RADIUS - 10); ctx.lineTo(CX - 10, CY - RADIUS - 30); ctx.lineTo(CX + 10, CY - RADIUS - 30); ctx.fill();

            // Physics
            if (speedRef.current > 0) {
                angleRef.current += speedRef.current;
                speedRef.current *= 0.99;
                if (speedRef.current < 0.002) {
                    speedRef.current = 0;
                    resolveSpin();
                }
            }

            reqRef.current = requestAnimationFrame(render);
        };
        reqRef.current = requestAnimationFrame(render);

        return () => cancelAnimationFrame(reqRef.current);
    }, [spinning]);

    const spin = () => {
        if (spinning || bets.length === 0) return;
        setSpinning(true);
        setLastWin(null);
        speedRef.current = 0.5 + Math.random() * 0.5;
    };

    const resolveSpin = () => {
        setSpinning(false);
        // Calculate landing number
        // Ball is at -PI/2 (Top). 
        // We need to find which slice is at -PI/2
        // Normalized angle:
        let normalizedAngle = angleRef.current % (Math.PI * 2);
        if (normalizedAngle < 0) normalizedAngle += Math.PI * 2;
        
        // The wheel rotates clockwise. The slice under the top pointer is:
        // The index determines angle start. 
        // Pointer is at 270 deg (3PI/2). 
        // Angle of slice i is CurrentRotation + i*SliceAngle.
        // We want CurrentRotation + i*SliceAngle ~= 270 deg
        
        const sliceAngle = (Math.PI * 2) / NUMBERS.length;
        // Offset to align 0 at start? No, logic above draws 0 at 0 rad (Right)
        // Top is 270 deg or -90.
        
        // Simplified approach: Calculate index based on total rotation
        // Total rotation corresponds to passing numbers.
        // Index = (TotalAngle / SliceAngle) % 37 ? No because it rotates.
        
        // The index under the needle (Top)
        // Angle of top = 3 * PI / 2
        // We need index i such that (Angle + i * Slice) % 2PI is close to 3PI/2
        
        // Let's approximate:
        const steps = (Math.PI * 1.5 - normalizedAngle) / sliceAngle;
        let index = Math.floor(steps);
        while (index < 0) index += NUMBERS.length;
        index = index % NUMBERS.length;
        
        const winningNum = NUMBERS[index];
        setLastWin(winningNum);
        
        calculatePayout(winningNum);
    };

    const calculatePayout = (num: number) => {
        let winnings = 0;
        bets.forEach(bet => {
            if (bet.type === 'NUMBER' && bet.val === num) winnings += bet.amount * 36;
            if (bet.type === 'COLOR') {
                const isRed = REDS.includes(num);
                if (bet.val === 'RED' && isRed) winnings += bet.amount * 2;
                if (bet.val === 'BLACK' && !isRed && num !== 0) winnings += bet.amount * 2;
            }
            if (bet.type === 'PARITY' && num !== 0) {
                if (bet.val === 'EVEN' && num % 2 === 0) winnings += bet.amount * 2;
                if (bet.val === 'ODD' && num % 2 !== 0) winnings += bet.amount * 2;
            }
        });
        
        setBalance(b => b + winnings);
        if (winnings > 0) alert(`YOU WON $${winnings}!`);
        setBets([]);
    };

    const placeBet = (type: string, val: number | string) => {
        if (spinning || balance < chipValue) return;
        setBalance(b => b - chipValue);
        setBets(prev => [...prev, { type, val, amount: chipValue }]);
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-900 text-white overflow-hidden">
            <div className="flex-1 flex flex-col md:flex-row items-center justify-center p-4 gap-8">
                
                {/* WHEEL AREA */}
                <div className="relative">
                    <canvas ref={canvasRef} width={400} height={400} className="rounded-full shadow-[0_0_50px_rgba(34,197,94,0.2)]" />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-2xl font-black text-yellow-400 drop-shadow-lg">
                        {lastWin !== null ? lastWin : 'NEON'}
                    </div>
                </div>

                {/* BETTING TABLE */}
                <div className="bg-green-900/80 p-6 rounded-xl border-4 border-yellow-600/50 shadow-2xl max-w-md w-full">
                    <div className="flex justify-between items-center mb-4">
                        <div className="text-yellow-400 font-bold text-2xl">${balance}</div>
                        <div className="flex gap-2">
                            {[10, 50, 100].map(v => (
                                <button 
                                    key={v} 
                                    onClick={() => setChipValue(v)}
                                    className={`w-10 h-10 rounded-full border-2 flex items-center justify-center font-bold text-xs ${chipValue===v ? 'border-white scale-110' : 'border-transparent opacity-70'} ${v===10?'bg-red-600':v===50?'bg-blue-600':'bg-black'}`}
                                >
                                    {v}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Grid */}
                    <div className="grid grid-cols-3 gap-1 mb-4">
                         {/* 0 spans top */}
                         <button onClick={() => placeBet('NUMBER', 0)} className="col-span-3 bg-green-600 p-2 rounded hover:brightness-110 relative">
                             0
                             {bets.filter(b => b.type==='NUMBER' && b.val===0).length > 0 && <div className="absolute top-0 right-0 w-4 h-4 bg-yellow-400 rounded-full text-[8px] text-black flex items-center justify-center">{bets.filter(b => b.type==='NUMBER' && b.val===0).reduce((a,b)=>a+b.amount,0)}</div>}
                         </button>
                         
                         {/* Numbers 1-36 */}
                         {Array.from({length: 36}, (_, i) => i+1).map(n => (
                             <button 
                                key={n} 
                                onClick={() => placeBet('NUMBER', n)}
                                className={`p-3 font-bold relative ${REDS.includes(n) ? 'bg-red-600' : 'bg-gray-800'} hover:brightness-125`}
                             >
                                 {n}
                                 {bets.filter(b => b.type==='NUMBER' && b.val===n).length > 0 && <div className="absolute top-0 right-0 w-4 h-4 bg-yellow-400 rounded-full text-[8px] text-black flex items-center justify-center">{bets.filter(b => b.type==='NUMBER' && b.val===n).reduce((a,b)=>a+b.amount,0)}</div>}
                             </button>
                         ))}
                    </div>

                    {/* Side Bets */}
                    <div className="grid grid-cols-2 gap-2 mb-4">
                        <button onClick={() => placeBet('COLOR', 'RED')} className="bg-red-600 py-2 font-bold rounded relative">RED {bets.filter(b => b.val==='RED').length > 0 && '💰'}</button>
                        <button onClick={() => placeBet('COLOR', 'BLACK')} className="bg-gray-900 py-2 font-bold rounded relative">BLACK {bets.filter(b => b.val==='BLACK').length > 0 && '💰'}</button>
                        <button onClick={() => placeBet('PARITY', 'EVEN')} className="bg-blue-600 py-2 font-bold rounded relative">EVEN {bets.filter(b => b.val==='EVEN').length > 0 && '💰'}</button>
                        <button onClick={() => placeBet('PARITY', 'ODD')} className="bg-blue-600 py-2 font-bold rounded relative">ODD {bets.filter(b => b.val==='ODD').length > 0 && '💰'}</button>
                    </div>

                    <button 
                        onClick={spin} 
                        disabled={spinning || bets.length === 0}
                        className="w-full py-4 bg-yellow-500 text-black font-black text-2xl rounded-xl shadow-lg hover:scale-105 transition-transform disabled:opacity-50 disabled:scale-100"
                    >
                        {spinning ? 'SPINNING...' : 'SPIN'}
                    </button>
                </div>
            </div>
        </div>
    );
};
