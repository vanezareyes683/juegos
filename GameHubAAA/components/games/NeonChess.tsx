
import React, { useState, useEffect } from 'react';
import { ConnectivityMenu } from '../ConnectivityMenu';

// Types
type PieceType = 'P' | 'R' | 'N' | 'B' | 'Q' | 'K';
type PieceColor = 'W' | 'B';
interface Piece { type: PieceType; color: PieceColor; moved?: boolean; }

const PIECE_SYMBOLS: Record<string, string> = {
    'W-P': '♙', 'W-R': '♖', 'W-N': '♘', 'W-B': '♗', 'W-Q': '♕', 'W-K': '♔',
    'B-P': '♟', 'B-R': '♜', 'B-N': '♞', 'B-B': '♝', 'B-Q': '♛', 'B-K': '♚'
};

export const NeonChess: React.FC = () => {
    const [view, setView] = useState<'MENU' | 'CONNECT' | 'GAME'>('MENU');
    const [difficulty, setDifficulty] = useState<'EASY' | 'MEDIUM' | 'HARD'>('MEDIUM');
    const [board, setBoard] = useState<(Piece | null)[][]>([]);
    const [turn, setTurn] = useState<PieceColor>('W');
    const [selected, setSelected] = useState<{r: number, c: number} | null>(null);
    const [validMoves, setValidMoves] = useState<{r: number, c: number}[]>([]);
    const [isMultiplayer, setIsMultiplayer] = useState(false);
    const [myColor, setMyColor] = useState<PieceColor>('W');

    useEffect(() => {
        initGame();
    }, []);

    // AI Effect
    useEffect(() => {
        if (view === 'GAME' && !isMultiplayer && turn === 'B') {
            const timer = setTimeout(makeAiMove, 500);
            return () => clearTimeout(timer);
        }
    }, [turn, view, isMultiplayer]);

    const initGame = () => {
        const newBoard: (Piece | null)[][] = Array(8).fill(null).map(() => Array(8).fill(null));
        for(let i=0; i<8; i++) { newBoard[1][i] = { type: 'P', color: 'B' }; newBoard[6][i] = { type: 'P', color: 'W' }; }
        const rowOrder: PieceType[] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
        rowOrder.forEach((type, i) => { newBoard[0][i] = { type, color: 'B' }; newBoard[7][i] = { type, color: 'W' }; });
        setBoard(newBoard);
        setTurn('W');
        setSelected(null);
        setValidMoves([]);
    };

    const makeAiMove = () => {
        // AI Logic based on Difficulty
        const moves: {r:number, c:number, tr:number, tc:number, score: number}[] = [];
        
        for(let r=0; r<8; r++) {
            for(let c=0; c<8; c++) {
                const p = board[r][c];
                if (p && p.color === 'B') {
                    // Generate Moves
                    if (p.type === 'P' && r < 7) {
                        if (!board[r+1][c]) addMoveIfValid(r, c, r+1, c, moves);
                        if (c>0 && board[r+1][c-1]?.color === 'W') addMoveIfValid(r, c, r+1, c-1, moves);
                        if (c<7 && board[r+1][c+1]?.color === 'W') addMoveIfValid(r, c, r+1, c+1, moves);
                    }
                    const directions = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
                    directions.forEach(([dr, dc]) => {
                        // Simplified move gen: just check immediate squares for non-sliding pieces roughly
                        let tr = r+dr, tc = c+dc;
                        if (tr>=0 && tr<8 && tc>=0 && tc<8) {
                            if (!board[tr][tc] || board[tr][tc]?.color === 'W') {
                                addMoveIfValid(r, c, tr, tc, moves);
                            }
                        }
                    });
                }
            }
        }

        if (moves.length > 0) {
            // Sort by score descending
            moves.sort((a,b) => b.score - a.score);
            
            let move;
            if (difficulty === 'EASY') {
                // 50% chance to pick a random move instead of best
                if (Math.random() > 0.5) move = moves[Math.floor(Math.random() * moves.length)];
                else move = moves[0];
            } else if (difficulty === 'MEDIUM') {
                // Pick from top 3
                move = moves[Math.floor(Math.random() * Math.min(3, moves.length))];
            } else {
                // Pick best
                move = moves[0];
            }
            
            if (move) executeMove(move.r, move.c, move.tr, move.tc);
        } else {
            setTurn('W'); // Pass turn if stuck (Simplified)
        }
    };

    const addMoveIfValid = (r: number, c: number, tr: number, tc: number, list: any[]) => {
        const target = board[tr][tc];
        let score = Math.random() * 5; // Base randomness for variety
        
        if (target) {
            const val = { P:10, N:30, B:30, R:50, Q:90, K:900 }[target.type] || 0;
            score += val * 10;
        }
        
        // Positional Logic (Advancing)
        if (board[r][c]?.type === 'P') score += tr; 

        // Center Control (Hard)
        if (difficulty === 'HARD' && tc > 2 && tc < 5 && tr > 2 && tr < 5) {
            score += 5;
        }

        list.push({r, c, tr, tc, score});
    };

    const executeMove = (r: number, c: number, tr: number, tc: number) => {
        const newBoard = board.map(row => [...row]);
        newBoard[tr][tc] = newBoard[r][c];
        newBoard[r][c] = null;
        setBoard(newBoard);
        setTurn(turn === 'W' ? 'B' : 'W');
    };

    const handleSquareClick = (r: number, c: number) => {
        if (isMultiplayer && turn !== myColor) return;
        if (!isMultiplayer && turn === 'B') return; 
        
        if (selected && validMoves.some(m => m.r === r && m.c === c)) {
            executeMove(selected.r, selected.c, r, c);
            setSelected(null);
            setValidMoves([]);
            return;
        }

        const piece = board[r][c];
        if (piece && piece.color === turn) {
            setSelected({r, c});
            // Dummy valid moves for UI feedback
            const moves = [];
            for(let dr=-2; dr<=2; dr++) {
                for(let dc=-2; dc<=2; dc++) {
                    const tr = r+dr, tc = c+dc;
                    if (tr>=0 && tr<8 && tc>=0 && tc<8) moves.push({r:tr, c:tc});
                }
            }
            setValidMoves(moves);
        } else {
            setSelected(null);
            setValidMoves([]);
        }
    };

    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-black p-4">
            {view === 'MENU' && (
                <div className="flex flex-col gap-4 text-center bg-slate-900 p-8 rounded-2xl border border-white/10">
                    <h1 className="text-5xl font-black text-blue-500 mb-4">NEON CHESS</h1>
                    
                    <div className="flex gap-2 justify-center mb-4 bg-black/50 p-2 rounded-lg">
                        <span className="text-xs font-bold text-gray-400 self-center mr-2">DIFFICULTY:</span>
                        {['EASY', 'MEDIUM', 'HARD'].map(d => (
                            <button key={d} onClick={() => setDifficulty(d as any)} className={`px-3 py-1 border rounded text-xs font-bold ${difficulty===d?'bg-white text-black':'text-gray-400 border-gray-600'}`}>{d}</button>
                        ))}
                    </div>

                    <button onClick={() => { setIsMultiplayer(false); setView('GAME'); }} className="bg-gray-800 text-white py-3 px-8 rounded-xl font-bold hover:bg-gray-700 border border-white/20">VS CPU</button>
                    <button onClick={() => setView('CONNECT')} className="bg-blue-600 text-white py-3 px-8 rounded-xl font-bold hover:bg-blue-500 shadow-lg">MULTIPLAYER</button>
                </div>
            )}

            {view === 'CONNECT' && (
                <ConnectivityMenu onBack={() => setView('MENU')} onConnect={(mode) => {
                    setIsMultiplayer(true);
                    setMyColor(mode === 'HOST' ? 'W' : 'B');
                    setView('GAME');
                }} />
            )}

            {view === 'GAME' && (
                <div className="flex flex-col items-center">
                    <div className="mb-6 flex justify-between w-full max-w-[600px] px-4 text-white font-bold bg-slate-900 p-3 rounded-xl border border-white/10">
                        <div className="flex flex-col">
                            <span className="text-xs text-gray-500">MODE</span>
                            <span>{isMultiplayer ? 'ONLINE' : difficulty}</span>
                        </div>
                        <div className="flex flex-col items-end">
                            <span className="text-xs text-gray-500">TURN</span>
                            <span className={`text-xl ${turn==='W'?'text-white':'text-blue-400'}`}>{turn === 'W' ? 'WHITE' : 'BLACK'}</span>
                        </div>
                    </div>
                    
                    <div className={`relative border-[12px] border-slate-800 rounded-lg shadow-2xl ${myColor === 'B' ? 'rotate-180' : ''}`}>
                        {board.map((row, r) => (
                            <div key={r} className="flex">
                                {row.map((cell, c) => (
                                    <div 
                                        key={c} 
                                        onClick={() => handleSquareClick(r, c)}
                                        className={`
                                            w-10 h-10 md:w-16 md:h-16 flex items-center justify-center text-4xl cursor-pointer relative transition-colors
                                            ${(r+c)%2===1 ? 'bg-slate-800' : 'bg-slate-900'} 
                                            ${selected?.r===r && selected.c===c ? 'bg-blue-900 ring-2 ring-inset ring-blue-400' : ''} 
                                            ${myColor === 'B' ? 'rotate-180' : ''}
                                        `}
                                    >
                                        {validMoves.some(m => m.r===r && m.c===c) && (
                                            <div className="absolute w-3 h-3 bg-green-500/50 rounded-full"></div>
                                        )}
                                        
                                        {cell && <span className={`drop-shadow-lg select-none ${cell.color === 'W' ? 'text-white' : 'text-blue-500'}`}>{PIECE_SYMBOLS[`${cell.color}-${cell.type}`]}</span>}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                    
                    <button onClick={() => setView('MENU')} className="mt-8 text-gray-500 hover:text-white font-bold bg-white/5 px-6 py-2 rounded-full">EXIT GAME</button>
                </div>
            )}
        </div>
    );
};
