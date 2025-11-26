
import React, { useState, useEffect } from 'react';

interface Question {
    q: string;
    options: string[]; // 4 options
    ans: number; // 0-3
}

const QUESTIONS: Question[] = [
    { q: "In a criminal trial, who has the burden of proof?", options: ["The Defendant", "The Judge", "The Prosecution", "The Jury"], ans: 2 },
    { q: "What is the supreme law of the United States?", options: ["The Declaration of Independence", "The Constitution", "The Bill of Rights", "The Federalist Papers"], ans: 1 },
    { q: "Miranda Rights must be read when?", options: ["During a traffic stop", "Before arrest", "During custodial interrogation", "At trial"], ans: 2 },
    { q: "Which amendment protects against unreasonable searches?", options: ["First", "Second", "Fourth", "Fifth"], ans: 2 },
    { q: "What is a 'Tort'?", options: ["A criminal act", "A civil wrong", "A type of contract", "A delicious pastry"], ans: 1 },
    { q: "What does 'Pro Bono' mean?", options: ["For the public good (Free)", "Professional Bonus", "Against Good", "Proven Innocence"], ans: 0 },
    { q: "How many justices are on the Supreme Court?", options: ["7", "9", "11", "12"], ans: 1 },
    { q: "What is 'Habeas Corpus'?", options: ["Right to a lawyer", "Right to silence", "Protection against unlawful detention", "Dead body evidence"], ans: 2 },
    { q: "Who is the plaintiff in a criminal case?", options: ["The Victim", "The Government", "The Police", "The Accused"], ans: 1 },
    { q: "What is 'Double Jeopardy'?", options: ["Two judges", "Tried twice for same crime", "Double sentence", "Winning twice"], ans: 1 },
    { q: "A 'Hung Jury' results in?", options: ["Acquittal", "Mistrial", "Conviction", "Dismissal"], ans: 1 },
    { q: "What standard of proof is used in civil cases?", options: ["Beyond reasonable doubt", "Preponderance of evidence", "Clear and convincing", "Absolute certainty"], ans: 1 },
    { q: "The right to remain silent comes from which Amendment?", options: ["4th", "5th", "6th", "8th"], ans: 1 },
    { q: "What is 'Perjury'?", options: ["Lying under oath", "Stealing", "Forging documents", " bribing a judge"], ans: 0 },
    { q: "The 'Exclusionary Rule' prevents using what?", options: ["Hearsay", "Illegally obtained evidence", "Character witnesses", "Expert testimony"], ans: 1 },
];

const LADDER = [
    100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000
];

interface Props {
    coins: number;
    setCoins: React.Dispatch<React.SetStateAction<number>>;
}

export const LawyerQuiz: React.FC<Props> = ({ coins, setCoins }) => {
    const [qIndex, setQIndex] = useState(0);
    const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'WIN' | 'LOSE'>('MENU');
    const [selected, setSelected] = useState<number | null>(null);
    const [revealed, setRevealed] = useState(false); // Show correct answer
    const [lifelines, setLifelines] = useState({ fifty: true, phone: true, audience: true });
    const [hiddenOptions, setHiddenOptions] = useState<number[]>([]); // Indices to hide (50:50)
    const [audienceGraph, setAudienceGraph] = useState<number[] | null>(null);
    const [phoneMsg, setPhoneMsg] = useState<string | null>(null);

    const currentQ = QUESTIONS[qIndex];

    const handleAnswer = (idx: number) => {
        if (selected !== null) return;
        setSelected(idx);
        
        // Dramatic pause
        setTimeout(() => {
            setRevealed(true);
            setTimeout(() => {
                if (idx === currentQ.ans) {
                    // Correct
                    if (qIndex < QUESTIONS.length - 1) {
                        setQIndex(qIndex + 1);
                        resetRound();
                    } else {
                        setGameState('WIN');
                        setCoins(c => c + 5000); // Big reward
                    }
                } else {
                    // Wrong
                    setGameState('LOSE');
                }
            }, 2000);
        }, 1500);
    };

    const resetRound = () => {
        setSelected(null);
        setRevealed(false);
        setHiddenOptions([]);
        setAudienceGraph(null);
        setPhoneMsg(null);
    };

    const useFifty = () => {
        if (!lifelines.fifty) return;
        setLifelines(prev => ({ ...prev, fifty: false }));
        const wrong = [0,1,2,3].filter(i => i !== currentQ.ans);
        // Hide 2 random wrong
        const toHide = wrong.sort(() => Math.random() - 0.5).slice(0, 2);
        setHiddenOptions(toHide);
    };

    const useAudience = () => {
        if (!lifelines.audience) return;
        setLifelines(prev => ({ ...prev, audience: false }));
        // Generate skewed stats
        const stats = [0,0,0,0];
        // Give correct answer high prob
        stats[currentQ.ans] = 40 + Math.random() * 40;
        let remain = 100 - stats[currentQ.ans];
        [0,1,2,3].forEach(i => {
            if (i !== currentQ.ans) {
                const val = Math.random() * remain;
                stats[i] = val;
                remain -= val;
            }
        });
        setAudienceGraph(stats);
    };

    const usePhone = () => {
        if (!lifelines.phone) return;
        setLifelines(prev => ({ ...prev, phone: false }));
        const confidence = Math.random();
        const answerChar = ['A','B','C','D'][currentQ.ans];
        if (confidence > 0.3) {
            setPhoneMsg(`Partner says: "I'm pretty sure it's ${answerChar}."`);
        } else {
            setPhoneMsg(`Partner says: "I have no idea, maybe ${['A','B','C','D'][Math.floor(Math.random()*4)]}?"`);
        }
    };

    return (
        <div className="w-full h-full bg-slate-900 flex flex-col items-center relative overflow-hidden font-sans text-white">
            {/* Studio Lights BG */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/50 via-slate-950 to-black z-0"></div>
            
            {gameState === 'MENU' && (
                <div className="z-10 flex flex-col items-center justify-center h-full gap-8 animate-in zoom-in">
                    <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 to-yellow-600 drop-shadow-lg text-center">
                        LEGAL EAGLE<br/><span className="text-4xl text-white">MILLIONAIRE</span>
                    </h1>
                    <button onClick={() => { setQIndex(0); setGameState('PLAYING'); setLifelines({fifty:true, phone:true, audience:true}); resetRound(); }} className="px-12 py-4 bg-blue-700 hover:bg-blue-600 border-2 border-blue-400 rounded-full text-xl font-bold shadow-[0_0_30px_#3b82f6]">
                        PLAY NOW
                    </button>
                </div>
            )}

            {gameState === 'PLAYING' && (
                <div className="z-10 w-full h-full flex flex-col p-4">
                    {/* Top Bar: Lifelines & Current Money */}
                    <div className="flex justify-between items-start mb-4">
                        <div className="flex gap-4">
                            <button onClick={useFifty} disabled={!lifelines.fifty} className={`w-16 h-10 rounded-full border-2 flex items-center justify-center font-bold ${lifelines.fifty ? 'bg-blue-900 border-blue-400 hover:bg-blue-800' : 'bg-gray-800 border-gray-600 text-gray-500 opacity-50'}`}>50:50</button>
                            <button onClick={usePhone} disabled={!lifelines.phone} className={`w-16 h-10 rounded-full border-2 flex items-center justify-center font-bold ${lifelines.phone ? 'bg-blue-900 border-blue-400 hover:bg-blue-800' : 'bg-gray-800 border-gray-600 text-gray-500 opacity-50'}`}>☎️</button>
                            <button onClick={useAudience} disabled={!lifelines.audience} className={`w-16 h-10 rounded-full border-2 flex items-center justify-center font-bold ${lifelines.audience ? 'bg-blue-900 border-blue-400 hover:bg-blue-800' : 'bg-gray-800 border-gray-600 text-gray-500 opacity-50'}`}>👥</button>
                        </div>
                        <div className="text-right">
                            <div className="text-yellow-400 font-black text-2xl">${LADDER[qIndex].toLocaleString()}</div>
                            <div className="text-xs text-gray-400">QUESTION {qIndex + 1} / 15</div>
                        </div>
                    </div>

                    {/* Popups */}
                    {audienceGraph && (
                        <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-black/90 p-4 rounded border border-blue-500 z-20 flex gap-2 items-end h-32">
                            {audienceGraph.map((val, i) => (
                                <div key={i} className="flex flex-col items-center">
                                    <div className="text-xs">{Math.floor(val)}%</div>
                                    <div className="w-8 bg-blue-500" style={{height: `${val}%`}}></div>
                                    <div className="text-xs font-bold mt-1">{['A','B','C','D'][i]}</div>
                                </div>
                            ))}
                        </div>
                    )}
                    {phoneMsg && (
                        <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-black/90 p-4 rounded border border-green-500 z-20 text-green-400 font-mono">
                            {phoneMsg}
                        </div>
                    )}

                    {/* Main Game Area */}
                    <div className="flex-1 flex flex-col justify-center items-center gap-8">
                        <div className="w-full max-w-4xl bg-black/80 border-2 border-white/30 rounded-2xl p-8 text-center shadow-2xl">
                            <h2 className="text-2xl md:text-3xl font-bold">{currentQ.q}</h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-4xl">
                            {currentQ.options.map((opt, i) => (
                                hiddenOptions.includes(i) ? (
                                    <div key={i} className="opacity-0 pointer-events-none"></div>
                                ) : (
                                    <button 
                                        key={i} 
                                        onClick={() => handleAnswer(i)}
                                        disabled={selected !== null}
                                        className={`
                                            relative p-4 rounded-full border-2 text-left pl-12 transition-all
                                            ${selected === i ? 'bg-yellow-600 border-yellow-400 text-black' : 'bg-black/60 border-blue-500/50 hover:bg-blue-900/50'}
                                            ${revealed && i === currentQ.ans ? 'bg-green-600 border-green-400 !text-white animate-pulse' : ''}
                                            ${revealed && selected === i && i !== currentQ.ans ? 'bg-red-600 border-red-400' : ''}
                                        `}
                                    >
                                        <span className="absolute left-4 font-bold text-yellow-500">{['A','B','C','D'][i]}:</span>
                                        <span className="font-bold">{opt}</span>
                                    </button>
                                )
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {(gameState === 'WIN' || gameState === 'LOSE') && (
                <div className="absolute inset-0 bg-black/90 z-50 flex flex-col items-center justify-center animate-in zoom-in">
                    <h1 className={`text-6xl font-black mb-4 ${gameState==='WIN'?'text-yellow-400':'text-blue-400'}`}>
                        {gameState === 'WIN' ? 'MILLIONAIRE!' : 'GAME OVER'}
                    </h1>
                    <p className="text-2xl text-white mb-8">You won: ${gameState === 'WIN' ? '1,000,000' : (qIndex > 0 ? LADDER[qIndex-1].toLocaleString() : '0')}</p>
                    <button onClick={() => setGameState('MENU')} className="px-8 py-3 bg-white text-black font-bold rounded-full">CONTINUE</button>
                </div>
            )}
        </div>
    );
};
