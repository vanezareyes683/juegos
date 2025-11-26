
import React, { useState, useEffect } from 'react';

const WORD_LIST = {
    TECH: ['ALGORITHM', 'ENCRYPTION', 'MAINFRAME', 'PROTOCOL', 'BANDWIDTH'],
    SPACE: ['NEBULA', 'ASTEROID', 'GALAXY', 'HORIZON', 'GRAVITY'],
    RETRO: ['ARCADE', 'CASSETTE', 'VINYL', 'DISCO', 'SYNTHWAVE'],
    MOVIES: ['MATRIX', 'BLADERUNNER', 'TRON', 'TERMINATOR', 'ALIEN']
};

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split('');

export const Hangman: React.FC = () => {
    const [category, setCategory] = useState<keyof typeof WORD_LIST>('TECH');
    const [word, setWord] = useState('');
    const [guessed, setGuessed] = useState<string[]>([]);
    const [fails, setFails] = useState(0);
    const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'WIN' | 'LOSE'>('MENU');
    const [coins, setCoins] = useState(100);

    const initGame = (cat: keyof typeof WORD_LIST) => {
        const list = WORD_LIST[cat];
        const w = list[Math.floor(Math.random() * list.length)];
        setWord(w);
        setCategory(cat);
        setGuessed([]);
        setFails(0);
        setGameState('PLAYING');
    };

    const guess = (char: string) => {
        if (gameState !== 'PLAYING' || guessed.includes(char)) return;
        
        setGuessed(prev => [...prev, char]);
        
        if (!word.includes(char)) {
            const newFails = fails + 1;
            setFails(newFails);
            if (newFails >= 6) setGameState('LOSE');
        } else {
            // Check win
            const isWin = word.split('').every(c => guessed.includes(c) || c === char);
            if (isWin) {
                setGameState('WIN');
                setCoins(c => c + 50);
            }
        }
    };

    const buyHint = () => {
        if (coins >= 30) {
            setCoins(c => c - 30);
            // Reveal one random unguessed letter
            const unguessed = word.split('').filter(c => !guessed.includes(c));
            if (unguessed.length > 0) {
                const char = unguessed[Math.floor(Math.random() * unguessed.length)];
                guess(char);
            }
        }
    };

    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 font-mono text-white">
            {gameState === 'MENU' && (
                <div className="flex flex-col gap-6 animate-in zoom-in">
                    <h1 className="text-6xl font-black text-cyan-400 mb-4 glitch-text">CYBER HANGMAN</h1>
                    <div className="grid grid-cols-2 gap-4">
                        {Object.keys(WORD_LIST).map(cat => (
                            <button 
                                key={cat}
                                onClick={() => initGame(cat as any)}
                                className="px-8 py-4 bg-slate-800 border border-cyan-500/30 hover:bg-cyan-900/50 rounded-xl text-xl font-bold transition-all hover:scale-105"
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {gameState !== 'MENU' && (
                <div className="w-full max-w-4xl flex flex-col items-center">
                    {/* VISUALS */}
                    <div className="relative w-64 h-64 mb-8 border-4 border-slate-700 bg-black rounded-xl flex items-center justify-center shadow-[0_0_30px_rgba(0,0,0,0.5)]">
                        {/* Simple SVG Hangman or Progress Bar */}
                        <div className="text-center">
                            <div className={`text-6xl ${fails > 4 ? 'text-red-500 animate-pulse' : 'text-green-500'}`}>
                                {6 - fails}
                            </div>
                            <div className="text-xs text-gray-500 mt-2">ATTEMPTS LEFT</div>
                        </div>
                        {/* Visual Glitch overlays based on fails could go here */}
                        <div className="absolute bottom-0 left-0 h-2 bg-red-600 transition-all" style={{ width: `${(fails/6)*100}%` }}></div>
                    </div>

                    {/* WORD DISPLAY */}
                    <div className="flex gap-2 mb-8">
                        {word.split('').map((char, i) => (
                            <div key={i} className={`w-12 h-16 border-b-4 ${guessed.includes(char) ? 'border-cyan-500' : 'border-gray-600'} flex items-center justify-center text-4xl font-black`}>
                                {guessed.includes(char) || gameState === 'LOSE' ? char : ''}
                            </div>
                        ))}
                    </div>

                    {/* KEYBOARD */}
                    <div className="flex flex-wrap justify-center gap-2 max-w-2xl mb-8">
                        {ALPHABET.map(char => (
                            <button 
                                key={char}
                                onClick={() => guess(char)}
                                disabled={guessed.includes(char) || gameState !== 'PLAYING'}
                                className={`w-10 h-12 rounded font-bold transition-all
                                    ${guessed.includes(char) 
                                        ? (word.includes(char) ? 'bg-green-600 text-black' : 'bg-red-900/30 text-red-500 border border-red-900') 
                                        : 'bg-slate-700 hover:bg-cyan-600 text-white hover:scale-110'}
                                `}
                            >
                                {char}
                            </button>
                        ))}
                    </div>

                    {/* FOOTER */}
                    <div className="flex gap-4 items-center">
                        <div className="text-yellow-400 font-bold text-xl">{coins} 🪙</div>
                        <button onClick={buyHint} disabled={gameState !== 'PLAYING' || coins < 30} className="px-4 py-2 bg-purple-600 rounded font-bold disabled:opacity-50">
                            HINT (30)
                        </button>
                        {(gameState === 'WIN' || gameState === 'LOSE') && (
                            <button onClick={() => setGameState('MENU')} className="px-6 py-2 bg-white text-black font-bold rounded hover:scale-105">
                                MENU
                            </button>
                        )}
                    </div>
                    
                    {gameState === 'WIN' && <div className="mt-4 text-4xl font-black text-green-400 animate-bounce">ACCESS GRANTED</div>}
                    {gameState === 'LOSE' && <div className="mt-4 text-4xl font-black text-red-500 animate-pulse">SYSTEM LOCKED</div>}
                </div>
            )}
        </div>
    );
};
