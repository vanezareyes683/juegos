
import React, { useState, useEffect } from 'react';
import { ConnectivityMenu } from '../ConnectivityMenu';

interface Props {
    coins: number;
    setCoins: React.Dispatch<React.SetStateAction<number>>;
}

const SKINS = {
    NEON: { X: 'text-fuchsia-500 shadow-[0_0_20px_#d946ef]', O: 'text-yellow-400 shadow-[0_0_20px_#facc15]', bg: 'bg-black', border: 'border-white/10' },
    FIRE: { X: 'text-red-600 shadow-[0_0_20px_#dc2626]', O: 'text-orange-500 shadow-[0_0_20px_#f97316]', bg: 'bg-stone-900', border: 'border-red-900' },
    CYBER: { X: 'text-cyan-400 shadow-[0_0_20px_#22d3ee]', O: 'text-green-400 shadow-[0_0_20px_#4ade80]', bg: 'bg-slate-900', border: 'border-cyan-900' }
};

export const TicTacToe: React.FC<Props> = ({ coins, setCoins }) => {
    const [boardSize, setBoardSize] = useState(3);
    const [board, setBoard] = useState<(string|null)[]>(Array(9).fill(null));
    const [turn, setTurn] = useState<'X' | 'O'>('X');
    const [mode, setMode] = useState<'PVP' | 'CPU_EASY' | 'CPU_HARD' | 'MULTI'>('CPU_HARD');
    const [gameState, setGameState] = useState<'MENU' | 'CONNECT' | 'PLAYING' | 'WIN' | 'DRAW' | 'SHOP'>('MENU');
    const [winner, setWinner] = useState<string | null>(null);
    const [scores, setScores] = useState({ X: 0, O: 0 });
    const [skin, setSkin] = useState<keyof typeof SKINS>('NEON');
    const [ownedSkins, setOwnedSkins] = useState<string[]>(['NEON']);
    const [mySymbol, setMySymbol] = useState<'X' | 'O'>('X');
    const [isAiThinking, setIsAiThinking] = useState(false);

    useEffect(() => {
        setBoard(Array(boardSize * boardSize).fill(null));
        setTurn('X');
    }, [boardSize]);

    useEffect(() => {
        if (gameState === 'PLAYING' && mode.startsWith('CPU') && turn === 'O' && !winner && !isAiThinking) {
            setIsAiThinking(true);
            const timer = setTimeout(() => {
                makeAiMove();
                setIsAiThinking(false);
            }, 800); // Delay for realism
            return () => clearTimeout(timer);
        }
    }, [turn, gameState, mode, winner]);

    const handleCellClick = (idx: number) => {
        if (gameState !== 'PLAYING' || board[idx] || winner) return;
        if (mode === 'MULTI' && turn !== mySymbol) return;
        if (mode.startsWith('CPU') && turn === 'O') return; // Wait for AI
        playMove(idx);
    };

    const playMove = (idx: number) => {
        const newBoard = [...board];
        newBoard[idx] = turn;
        setBoard(newBoard);

        if (checkWin(newBoard, turn)) {
            setGameState('WIN');
            setWinner(turn);
            setScores(s => ({ ...s, [turn]: s[turn] + 1 }));
            if (turn === 'X' || mode === 'PVP' || (mode === 'MULTI' && turn === mySymbol)) {
                setCoins(c => c + 20); // Reward
            }
        } else if (!newBoard.includes(null)) {
            setGameState('DRAW');
            setCoins(c => c + 5); // Draw Reward
        } else {
            setTurn(turn === 'X' ? 'O' : 'X');
        }
    };

    const makeAiMove = () => {
        let move = -1;
        const available = board.map((v, i) => v === null ? i : -1).filter(i => i !== -1);
        
        if (available.length === 0) return;

        if (mode === 'CPU_EASY' || Math.random() > 0.8) {
            move = available[Math.floor(Math.random() * available.length)];
        } else {
            // Heuristic for hard mode
            if (boardSize === 3) {
                move = getBestMoveMinimax([...board]);
            } else {
                // For 5x5, prioritized logic
                const winMove = findWinningMove(board, 'O');
                const blockMove = findWinningMove(board, 'X');
                if (winMove !== -1) move = winMove;
                else if (blockMove !== -1) move = blockMove;
                else move = available[Math.floor(Math.random() * available.length)];
            }
        }
        
        if (move !== -1) playMove(move);
    };

    const findWinningMove = (squares: (string|null)[], player: string) => {
        const available = squares.map((v, i) => v === null ? i : -1).filter(i => i !== -1);
        for (let i of available) {
            const temp = [...squares];
            temp[i] = player;
            if (checkWin(temp, player)) return i;
        }
        return -1;
    };

    const checkWin = (squares: (string|null)[], player: string) => {
        const size = boardSize;
        const winLen = size === 3 ? 3 : 4; // 4 in a row for 5x5 to make it playable

        const checkLine = (startR: number, startC: number, dr: number, dc: number) => {
            let count = 0;
            for (let k=0; k<winLen; k++) {
                const r = startR + k*dr;
                const c = startC + k*dc;
                if (r>=0 && r<size && c>=0 && c<size && squares[r*size+c] === player) count++;
                else break;
            }
            return count === winLen;
        };

        for (let r=0; r<size; r++) {
            for (let c=0; c<size; c++) {
                if (squares[r*size+c] === player) {
                    if (checkLine(r, c, 0, 1)) return true; // Horizontal
                    if (checkLine(r, c, 1, 0)) return true; // Vertical
                    if (checkLine(r, c, 1, 1)) return true; // Diag BR
                    if (checkLine(r, c, 1, -1)) return true; // Diag BL
                }
            }
        }
        return false;
    };

    const getBestMoveMinimax = (squares: (string|null)[]) => {
        let bestScore = -Infinity;
        let move = -1;
        for (let i = 0; i < 9; i++) {
            if (!squares[i]) {
                squares[i] = 'O';
                let score = minimax(squares, 0, false);
                squares[i] = null;
                if (score > bestScore) {
                    bestScore = score;
                    move = i;
                }
            }
        }
        return move;
    };

    const minimax = (squares: (string|null)[], depth: number, isMaximizing: boolean) => {
        if (checkWin(squares, 'O')) return 10 - depth;
        if (checkWin(squares, 'X')) return depth - 10;
        if (!squares.includes(null)) return 0;

        if (isMaximizing) {
            let bestScore = -Infinity;
            for (let i = 0; i < 9; i++) {
                if (!squares[i]) {
                    squares[i] = 'O';
                    let score = minimax(squares, depth + 1, false);
                    squares[i] = null;
                    bestScore = Math.max(score, bestScore);
                }
            }
            return bestScore;
        } else {
            let bestScore = Infinity;
            for (let i = 0; i < 9; i++) {
                if (!squares[i]) {
                    squares[i] = 'X';
                    let score = minimax(squares, depth + 1, true);
                    squares[i] = null;
                    bestScore = Math.min(score, bestScore);
                }
            }
            return bestScore;
        }
    };

    const resetGame = () => {
        setBoard(Array(boardSize * boardSize).fill(null));
        setTurn('X');
        setGameState('PLAYING');
        setWinner(null);
    };

    const buySkin = (s: string, cost: number) => {
        if (coins >= cost) {
            setCoins(c => c - cost);
            setOwnedSkins(prev => [...prev, s]);
        }
    };

    const currentTheme = SKINS[skin];

    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-black text-white relative">
            {/* HUD */}
            <div className="absolute top-4 left-4 text-yellow-400 font-bold text-xl">{coins} 🪙</div>
            <div className="mb-4 text-center">
                <h1 className="text-5xl font-black text-cyan-400 mb-2 italic tracking-tighter">NEON TAC TOE</h1>
                <div className="flex gap-4 justify-center text-xl font-bold">
                    <div className={currentTheme.X}>X: {scores.X}</div>
                    <div className={currentTheme.O}>O: {scores.O}</div>
                </div>
            </div>

            {gameState === 'MENU' && (
                <div className="flex flex-col gap-4 w-64 animate-in zoom-in">
                     <div className="flex gap-2 justify-center mb-2">
                         <button onClick={() => setBoardSize(3)} className={`px-3 py-1 border rounded ${boardSize===3?'bg-white text-black':'text-gray-500'}`}>3x3</button>
                         <button onClick={() => setBoardSize(5)} className={`px-3 py-1 border rounded ${boardSize===5?'bg-white text-black':'text-gray-500'}`}>5x5</button>
                     </div>
                     <button onClick={() => { setMode('PVP'); resetGame(); }} className="py-3 bg-blue-600 rounded font-bold">PLAYER VS PLAYER</button>
                     <button onClick={() => { setMode('CPU_EASY'); resetGame(); }} className="py-3 bg-green-600 rounded font-bold">VS CPU (EASY)</button>
                     <button onClick={() => { setMode('CPU_HARD'); resetGame(); }} className="py-3 bg-red-600 rounded font-bold">VS CPU (HARD)</button>
                     <button onClick={() => setGameState('CONNECT')} className="py-3 bg-cyan-600 rounded font-bold">MULTIPLAYER</button>
                     <button onClick={() => setGameState('SHOP')} className="py-3 bg-purple-600 rounded font-bold">SKIN SHOP</button>
                </div>
            )}

            {gameState === 'CONNECT' && (
                <ConnectivityMenu onBack={() => setGameState('MENU')} onConnect={(role) => {
                    setMode('MULTI');
                    setMySymbol(role === 'HOST' ? 'X' : 'O');
                    resetGame();
                }} />
            )}

            {gameState === 'SHOP' && (
                <div className="bg-slate-900 p-8 rounded-xl border border-white/10 w-full max-w-md">
                    <h2 className="text-3xl font-bold mb-6">THEME SHOP</h2>
                    <div className="space-y-4">
                        {Object.keys(SKINS).map(s => (
                            <div key={s} className="flex justify-between items-center bg-white/5 p-3 rounded">
                                <span className="font-bold">{s}</span>
                                {ownedSkins.includes(s) ? (
                                    <button onClick={() => setSkin(s as any)} className={`px-4 py-1 rounded font-bold text-xs ${skin === s ? 'bg-green-500 text-white' : 'bg-gray-700'}`}>
                                        {skin === s ? 'EQUIPPED' : 'EQUIP'}
                                    </button>
                                ) : (
                                    <button onClick={() => buySkin(s, 200)} className="px-4 py-1 bg-yellow-600 text-white rounded font-bold text-xs">BUY 200</button>
                                )}
                            </div>
                        ))}
                    </div>
                    <button onClick={() => setGameState('MENU')} className="mt-6 w-full py-3 bg-gray-700 font-bold rounded">BACK</button>
                </div>
            )}

            {(gameState === 'PLAYING' || gameState === 'WIN' || gameState === 'DRAW') && (
                <>
                    <div className="mb-2 text-gray-400 text-sm font-bold">
                        {isAiThinking ? 'CPU Thinking...' : `${turn}'s TURN`}
                    </div>
                    <div 
                        className={`grid gap-2 p-4 rounded-xl border-4 shadow-2xl ${currentTheme.bg} ${currentTheme.border}`}
                        style={{ gridTemplateColumns: `repeat(${boardSize}, 1fr)` }}
                    >
                        {board.map((cell, i) => (
                            <div 
                                key={i} 
                                onClick={() => handleCellClick(i)}
                                className={`
                                    w-16 h-16 md:w-20 md:h-20 bg-white/5 rounded flex items-center justify-center font-black cursor-pointer hover:bg-white/10 transition-all
                                    ${cell === 'X' ? currentTheme.X : cell === 'O' ? currentTheme.O : ''}
                                    ${boardSize > 3 ? 'text-4xl' : 'text-6xl'}
                                `}
                            >
                                {cell}
                            </div>
                        ))}
                    </div>

                    {(gameState === 'WIN' || gameState === 'DRAW') && (
                        <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-10 animate-in zoom-in">
                            <h2 className="text-6xl font-black mb-4 text-white">
                                {gameState === 'DRAW' ? 'DRAW!' : `${winner} WINS!`}
                            </h2>
                            <div className="flex gap-4">
                                <button onClick={resetGame} className="px-8 py-3 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform">REMATCH</button>
                                <button onClick={() => setGameState('MENU')} className="px-8 py-3 bg-gray-700 text-white font-bold rounded-full">MENU</button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};
