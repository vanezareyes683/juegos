
import React, { useState, useEffect } from 'react';
import { ConnectivityMenu } from '../ConnectivityMenu';

interface Piece { color: 'RED' | 'CYAN'; isKing: boolean; }

export const NeonCheckers: React.FC = () => {
    const [view, setView] = useState<'MENU'|'CONNECT'|'GAME'>('MENU');
    const [difficulty, setDifficulty] = useState<'EASY'|'MEDIUM'|'HARD'>('MEDIUM');
    const [board, setBoard] = useState<(Piece|null)[][]>([]);
    const [turn, setTurn] = useState<'RED'|'CYAN'>('RED');

    useEffect(() => initGame(), []);

    const initGame = () => {
        const newBoard = Array(8).fill(null).map(() => Array(8).fill(null));
        for (let r=0; r<8; r++) {
            for (let c=0; c<8; c++) {
                if ((r+c)%2===1) {
                    if (r<3) newBoard[r][c] = {color: 'CYAN', isKing: false};
                    if (r>4) newBoard[r][c] = {color: 'RED', isKing: false};
                }
            }
        }
        setBoard(newBoard);
    };

    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-neutral-950">
            {view === 'MENU' && (
                <div className="flex flex-col gap-4 text-center bg-black/50 p-8 rounded-xl border border-white/10">
                    <h1 className="text-6xl font-black text-red-500 mb-4">CYBER CHECKERS</h1>
                    
                    <div className="flex gap-2 justify-center mb-4 bg-black/30 p-2 rounded">
                         <span className="text-xs font-bold text-gray-400 self-center mr-2">AI LEVEL:</span>
                         {['EASY', 'MEDIUM', 'HARD'].map(d => (
                             <button key={d} onClick={() => setDifficulty(d as any)} className={`px-3 py-1 border rounded text-xs font-bold ${difficulty===d?'bg-white text-black':'text-gray-400 border-gray-600'}`}>{d}</button>
                         ))}
                    </div>
                    
                    <button onClick={() => setView('GAME')} className="bg-red-600 text-white py-4 px-10 rounded-xl font-bold hover:bg-red-500">LOCAL VS CPU</button>
                    <button onClick={() => setView('CONNECT')} className="bg-cyan-600 text-white py-4 px-10 rounded-xl font-bold hover:bg-cyan-500">ONLINE</button>
                </div>
            )}

            {view === 'CONNECT' && <ConnectivityMenu onBack={() => setView('MENU')} onConnect={() => setView('GAME')} />}

            {view === 'GAME' && (
                <div className="flex flex-col items-center">
                    <div className="mb-4 text-white font-bold flex justify-between w-full max-w-[400px]">
                         <span>DIFFICULTY: {difficulty}</span>
                         <span className={turn==='RED'?'text-red-500':'text-cyan-500'}>{turn} TURN</span>
                    </div>
                    <div className="border-8 border-gray-700 rounded-lg bg-black relative shadow-2xl">
                        {board.map((row, r) => (
                            <div key={r} className="flex">
                                {row.map((cell, c) => (
                                    <div key={c} className={`w-12 h-12 md:w-16 md:h-16 flex items-center justify-center ${(r+c)%2===1 ? 'bg-gray-900' : 'bg-gray-800'}`}>
                                        {cell && (
                                            <div className={`w-8 h-8 md:w-12 md:h-12 rounded-full border-4 ${cell.color==='RED'?'bg-red-600 border-red-400':'bg-cyan-600 border-cyan-400'} shadow-lg flex items-center justify-center`}>
                                                {cell.isKing && <div className="text-black text-center font-bold text-xl">K</div>}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                    <button onClick={() => setView('MENU')} className="mt-8 text-gray-500 hover:text-white font-bold">EXIT MATCH</button>
                </div>
            )}
        </div>
    );
};
