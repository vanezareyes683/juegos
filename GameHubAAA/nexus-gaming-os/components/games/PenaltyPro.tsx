
import React, { useState, useRef, useEffect } from 'react';

const COUNTRIES = [
    { id: 'EC', name: 'Ecuador', colors: ['#FFD100', '#0033A0', '#EF3340'], flag: '🇪🇨' },
    { id: 'ES', name: 'Spain', colors: ['#AA151B', '#F1BF00'], flag: '🇪🇸' },
    { id: 'JP', name: 'Japan', colors: ['#00008B', '#FFFFFF'], flag: '🇯🇵' },
    { id: 'BR', name: 'Brazil', colors: ['#FFDF00', '#009C3B'], flag: '🇧🇷' },
    { id: 'AR', name: 'Argentina', colors: ['#75AADB', '#FFFFFF'], flag: '🇦🇷' },
    { id: 'DE', name: 'Germany', colors: ['#FFFFFF', '#000000'], flag: '🇩🇪' },
];

export const PenaltyPro: React.FC = () => {
    const [phase, setPhase] = useState<'SELECT' | 'GAME' | 'GOAL' | 'MISS' | 'WIN'>('SELECT');
    const [playerCountry, setPlayerCountry] = useState(COUNTRIES[0]);
    const [opponentCountry, setOpponentCountry] = useState(COUNTRIES[1]);
    
    const [score, setScore] = useState({ p: 0, cpu: 0 });
    const [round, setRound] = useState(1);
    
    // Shot Mechanics
    const [aimX, setAimX] = useState(50); // 0-100
    const [aimY, setAimY] = useState(50); // 0-100
    const [power, setPower] = useState(50);
    const [curve, setCurve] = useState(0);
    
    const [shotStep, setShotStep] = useState<'AIM' | 'POWER' | 'SHOOTING' | 'DONE'>('AIM');
    const [ballPos, setBallPos] = useState({ x: 50, y: 90, scale: 1 });
    const [keeperPos, setKeeperPos] = useState({ x: 50, y: 35, dive: 'IDLE' }); // y fixed mostly
    
    const canvasRef = useRef<HTMLDivElement>(null);

    // --- GAME LOOP & LOGIC ---

    const selectCountry = (c: typeof COUNTRIES[0]) => {
        setPlayerCountry(c);
        // Random opponent
        const opp = COUNTRIES.filter(x => x.id !== c.id)[Math.floor(Math.random() * (COUNTRIES.length - 1))];
        setOpponentCountry(opp);
        setPhase('GAME');
        resetRound();
    };

    const resetRound = () => {
        setBallPos({ x: 50, y: 90, scale: 1 });
        setKeeperPos({ x: 50, y: 35, dive: 'IDLE' });
        setShotStep('AIM');
        setAimX(50); setAimY(50); setPower(0);
    };

    // Mouse interactions for aiming
    const handleInteraction = (e: React.MouseEvent) => {
        if (phase !== 'GAME') return;
        
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;

        if (shotStep === 'AIM') {
            setAimX(x);
            setAimY(y);
            setShotStep('POWER');
        } else if (shotStep === 'POWER') {
            // Click to lock power bar logic handled by separate click or holding? 
            // Let's make it simpler: 2nd click confirms shot params and shoots
            shoot(x, y);
        }
    };

    const shoot = (finalX: number, finalY: number) => {
        setShotStep('SHOOTING');
        
        // Keeper Logic
        const keeperDiveDir = Math.random() > 0.5 ? 1 : -1; // Simple AI
        const keeperLuck = Math.random();
        
        // Animation Loop
        let t = 0;
        const interval = setInterval(() => {
            t += 0.05;
            
            // Move Ball
            setBallPos(prev => ({
                x: 50 + (aimX - 50) * t,
                y: 90 - (90 - aimY) * t,
                scale: 1 - (0.5 * t)
            }));

            // Move Keeper
            if (t > 0.2) {
                setKeeperPos(prev => ({
                    ...prev,
                    x: 50 + (keeperDiveDir * 30 * (t-0.2)),
                    dive: keeperDiveDir === 1 ? 'RIGHT' : 'LEFT'
                }));
            }

            if (t >= 1) {
                clearInterval(interval);
                resolveShot(keeperDiveDir, keeperLuck);
            }
        }, 16);
    };

    const resolveShot = (kDir: number, kLuck: number) => {
        setShotStep('DONE');
        
        // Goal Check
        // Target area is roughly 20 < x < 80 and 10 < y < 40
        const isOnTarget = aimX > 20 && aimX < 80 && aimY > 15 && aimY < 45;
        
        // Save check
        // If keeper dove roughly towards ball X
        const ballSide = aimX > 50 ? 1 : -1;
        const keeperSave = (ballSide === kDir) && kLuck > 0.3 && isOnTarget; // 30% chance to miss save even if correct dir

        if (isOnTarget && !keeperSave) {
            setPhase('GOAL');
            setScore(s => ({ ...s, p: s.p + 1 }));
        } else {
            setPhase('MISS');
        }
        
        setTimeout(() => {
            if (round < 5) {
                setRound(r => r + 1);
                setPhase('GAME');
                resetRound();
            } else {
                setPhase('WIN'); // Or lose logic
            }
        }, 2000);
    };

    return (
        <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center">
            {phase === 'SELECT' && (
                <div className="w-full max-w-4xl bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 shadow-2xl">
                    <h1 className="text-4xl font-black text-white mb-8 text-center uppercase italic">World Penalty Pro</h1>
                    <div className="grid grid-cols-3 gap-4">
                        {COUNTRIES.map(c => (
                            <button 
                                key={c.id}
                                onClick={() => selectCountry(c)}
                                className="h-32 rounded-xl flex flex-col items-center justify-center gap-2 transition-transform hover:scale-105 border-4 border-transparent hover:border-white bg-gradient-to-br from-black/50 to-transparent"
                                style={{ boxShadow: `0 4px 0 ${c.colors[0]}` }}
                            >
                                <span className="text-5xl">{c.flag}</span>
                                <span className="text-white font-bold uppercase">{c.name}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {(phase === 'GAME' || phase === 'GOAL' || phase === 'MISS') && (
                <div className="relative w-full h-full overflow-hidden flex flex-col">
                    
                    {/* SCOREBOARD */}
                    <div className="bg-black/80 h-20 flex items-center justify-between px-12 border-b-4 border-blue-600 z-20">
                        <div className="flex items-center gap-4">
                            <span className="text-4xl">{playerCountry.flag}</span>
                            <span className="text-3xl font-black text-white">{score.p}</span>
                        </div>
                        <div className="text-gray-400 font-mono font-bold">ROUND {round}/5</div>
                        <div className="flex items-center gap-4">
                            <span className="text-3xl font-black text-white">{score.cpu}</span>
                            <span className="text-4xl">{opponentCountry.flag}</span>
                        </div>
                    </div>

                    {/* STADIUM SCENE */}
                    <div 
                        ref={canvasRef}
                        onClick={handleInteraction}
                        className="flex-1 relative bg-[url('https://www.transparenttextures.com/patterns/grass.png')] bg-green-700 cursor-crosshair perspective-1000"
                    >
                        {/* Field Lines */}
                        <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-green-800 to-green-600 transform-style-3d rotate-x-60"></div>
                        <div className="absolute top-[20%] left-[20%] right-[20%] h-[40%] border-x-4 border-t-4 border-white/80 opacity-80"></div> {/* Goal Area */}

                        {/* GOAL POST */}
                        <div className="absolute top-[15%] left-[20%] right-[20%] h-[30%] border-x-8 border-t-8 border-white shadow-2xl flex justify-center overflow-visible">
                            {/* Net pattern */}
                            <div className="absolute inset-0 opacity-30 bg-[url('https://www.transparenttextures.com/patterns/diagmonds-light.png')]"></div>
                            
                            {/* KEEPER */}
                            <div 
                                className="absolute w-24 h-40 bg-yellow-400 transition-transform duration-100 flex flex-col items-center justify-center border-2 border-black shadow-lg"
                                style={{ 
                                    left: `${keeperPos.x}%`, 
                                    top: '50%', 
                                    transform: `translate(-50%, -50%) rotate(${keeperPos.dive === 'LEFT' ? -45 : keeperPos.dive === 'RIGHT' ? 45 : 0}deg)` 
                                }}
                            >
                                <div className="text-xs font-bold">GK</div>
                                {/* Simple Jersey */}
                                <div className="w-full h-2 bg-black mt-2"></div>
                            </div>
                        </div>

                        {/* BALL */}
                        <div 
                            className="absolute w-10 h-10 bg-white rounded-full shadow-xl flex items-center justify-center text-[8px] border border-gray-300 transition-none"
                            style={{ 
                                left: `${ballPos.x}%`, 
                                top: `${ballPos.y}%`, 
                                transform: `translate(-50%, -50%) scale(${ballPos.scale})` 
                            }}
                        >
                            ⚽
                        </div>

                        {/* TARGET RETICLE (During Aim) */}
                        {shotStep === 'AIM' && (
                            <div className="absolute w-16 h-16 border-2 border-dashed border-white rounded-full animate-spin" style={{ left: `${aimX}%`, top: `${aimY}%`, transform: 'translate(-50%, -50%)' }}>
                                <div className="absolute inset-0 m-auto w-2 h-2 bg-red-500 rounded-full"></div>
                            </div>
                        )}

                        {/* Feedback Text */}
                        {(phase === 'GOAL' || phase === 'MISS') && (
                            <div className="absolute inset-0 flex items-center justify-center z-30">
                                <h1 className={`text-8xl font-black italic transform -skew-x-12 drop-shadow-2xl animate-bounce ${phase === 'GOAL' ? 'text-yellow-400' : 'text-red-500'}`}>
                                    {phase === 'GOAL' ? 'GOOOAL!' : 'MISSED!'}
                                </h1>
                            </div>
                        )}
                    </div>

                    {/* POWER BAR */}
                    <div className="absolute bottom-10 right-10 w-8 h-48 bg-black/50 border-2 border-white rounded-full overflow-hidden">
                        <div className="w-full bg-gradient-to-t from-green-500 via-yellow-500 to-red-500 absolute bottom-0" style={{ height: `${shotStep === 'POWER' ? (Date.now() % 100) : power}%` }}></div>
                    </div>

                    <div className="absolute bottom-10 left-10 text-white font-bold bg-black/50 p-4 rounded-xl">
                        <div>Step: {shotStep}</div>
                        <div className="text-xs text-gray-300">1. Aim Mouse</div>
                        <div className="text-xs text-gray-300">2. Click to Shoot</div>
                    </div>
                </div>
            )}

            {phase === 'WIN' && (
                <div className="text-center">
                    <div className="text-6xl mb-4">🏆</div>
                    <h1 className="text-5xl font-black text-white mb-4">MATCH OVER</h1>
                    <p className="text-2xl text-gray-300">Final Score: {score.p} - {score.cpu}</p>
                    <button onClick={() => setPhase('SELECT')} className="mt-8 px-8 py-4 bg-blue-600 text-white font-bold rounded-xl">PLAY AGAIN</button>
                </div>
            )}
        </div>
    );
};
