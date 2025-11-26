
import React, { useState, useEffect, useRef } from 'react';
import { ConnectivityMenu } from '../ConnectivityMenu';

// Types
type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';
interface Tetromino { shape: number[][]; color: string; type: PieceType; }

const TETROMINOS: Record<PieceType, Tetromino> = {
  I: { shape: [[0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0]], color: 'cyan', type: 'I' },
  O: { shape: [[1, 1], [1, 1]], color: 'yellow', type: 'O' },
  T: { shape: [[0, 1, 0], [1, 1, 1], [0, 0, 0]], color: 'purple', type: 'T' },
  S: { shape: [[0, 1, 1], [1, 1, 0], [0, 0, 0]], color: 'green', type: 'S' },
  Z: { shape: [[1, 1, 0], [0, 1, 1], [0, 0, 0]], color: 'red', type: 'Z' },
  J: { shape: [[0, 1, 0], [0, 1, 0], [1, 1, 0]], color: 'blue', type: 'J' },
  L: { shape: [[0, 1, 0], [0, 1, 0], [0, 1, 1]], color: 'orange', type: 'L' },
};

const COLS = 10;
const ROWS = 20;

const THEMES = {
    NEON: { name: 'Neon Ultra', bg: 'bg-slate-900', border: 'border-cyan-500/50', cell: 'shadow-[0_0_10px]' },
    RETRO: { name: 'GameBoy', bg: 'bg-[#9bbc0f]', border: 'border-[#0f380f]', cell: 'border-2 border-[#0f380f]' },
    GLASS: { name: 'Frosted', bg: 'bg-white/10 backdrop-blur', border: 'border-white/20', cell: 'bg-white/20' },
};

interface Props {
    coins: number;
    setCoins: React.Dispatch<React.SetStateAction<number>>;
}

export const NeonTetris: React.FC<Props> = ({ coins, setCoins }) => {
  const [mode, setMode] = useState<'MENU' | 'SOLO' | 'MULTI_LOCAL' | 'MULTI_ONLINE' | 'SHOP'>('MENU');
  const [theme, setTheme] = useState<keyof typeof THEMES>('NEON');
  
  // Game State P1
  const [board1, setBoard1] = useState(createBoard());
  const [score1, setScore1] = useState(0);
  const [piece1, setPiece1] = useState<any>(null);
  const [pos1, setPos1] = useState({ x: 3, y: 0 });
  
  // Game State P2 (AI or Network)
  const [board2, setBoard2] = useState(createBoard());
  const [score2, setScore2] = useState(0);
  const [piece2, setPiece2] = useState<any>(null);
  const [pos2, setPos2] = useState({ x: 3, y: 0 });

  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState<'P1'|'P2'|null>(null);

  // Refs
  const loopRef = useRef<any>(null);

  function createBoard() {
      return Array.from(Array(ROWS), () => Array(COLS).fill(0));
  }

  // --- GAME LOGIC ---
  const startGame = (gameMode: 'SOLO' | 'MULTI_LOCAL' | 'MULTI_ONLINE') => {
      setBoard1(createBoard());
      setBoard2(createBoard());
      setScore1(0); setScore2(0);
      setPiece1(getRandomPiece());
      setPiece2(getRandomPiece());
      setPos1({x: 3, y: 0});
      setPos2({x: 3, y: 0});
      setGameOver(false);
      setWinner(null);
      setMode(gameMode);
  };

  const getRandomPiece = () => {
      const keys = Object.keys(TETROMINOS);
      const rand = keys[Math.floor(Math.random() * keys.length)];
      return TETROMINOS[rand as PieceType];
  };

  // Loop
  useEffect(() => {
      if (mode === 'MENU' || mode === 'SHOP' || gameOver) {
          clearInterval(loopRef.current);
          return;
      }

      const speed = 800; // ms
      loopRef.current = setInterval(() => {
          updateGame();
      }, speed);

      return () => clearInterval(loopRef.current);
  }, [mode, gameOver, piece1, pos1, piece2, pos2, board1, board2]);

  const updateGame = () => {
      // Update P1
      if (!movePiece(1, 0, 1)) {
          lockPiece(1);
      }
      
      // Update P2 (AI simply drops for visual effect in this demo)
      if (mode.startsWith('MULTI')) {
          if (!movePiece(2, 0, 1)) {
             lockPiece(2);
          }
      }
  };

  const movePiece = (player: 1 | 2, dx: number, dy: number): boolean => {
      const p = player === 1 ? piece1 : piece2;
      const pos = player === 1 ? pos1 : pos2;
      const board = player === 1 ? board1 : board2;

      if (checkCollision(p.shape, { x: pos.x + dx, y: pos.y + dy }, board)) {
          return false;
      }
      
      if (player === 1) setPos1({ x: pos.x + dx, y: pos.y + dy });
      else setPos2({ x: pos.x + dx, y: pos.y + dy });
      return true;
  };

  const rotatePiece = (player: 1 | 2) => {
      const p = player === 1 ? piece1 : piece2;
      const pos = player === 1 ? pos1 : pos2;
      const board = player === 1 ? board1 : board2;

      const rotated = p.shape[0].map((_: any, i: number) => p.shape.map((row: any[]) => row[i]).reverse());
      if (!checkCollision(rotated, pos, board)) {
          if (player === 1) setPiece1({ ...p, shape: rotated });
          else setPiece2({ ...p, shape: rotated });
      }
  };

  const checkCollision = (shape: any[][], pos: {x:number, y:number}, grid: any[][]) => {
      for (let y = 0; y < shape.length; y++) {
          for (let x = 0; x < shape[y].length; x++) {
              if (shape[y][x] !== 0) {
                  const ny = y + pos.y;
                  const nx = x + pos.x;
                  if (nx < 0 || nx >= COLS || ny >= ROWS || (ny >= 0 && grid[ny][nx] !== 0)) {
                      return true;
                  }
              }
          }
      }
      return false;
  };

  const lockPiece = (player: 1 | 2) => {
      const p = player === 1 ? piece1 : piece2;
      const pos = player === 1 ? pos1 : pos2;
      const board = player === 1 ? board1 : board2;

      // GameOver Check
      if (pos.y <= 0) {
          setGameOver(true);
          setWinner(player === 1 ? 'P2' : 'P1');
          return;
      }

      const newBoard = board.map((row: any[]) => [...row]);
      p.shape.forEach((row: number[], y: number) => {
          row.forEach((val: number, x: number) => {
              if (val !== 0) {
                  if (newBoard[y + pos.y] && newBoard[y + pos.y][x + pos.x] !== undefined) {
                       newBoard[y + pos.y][x + pos.x] = p.color;
                  }
              }
          });
      });

      // Clear Lines
      let linesCleared = 0;
      for (let y = ROWS - 1; y >= 0; y--) {
          if (newBoard[y].every((cell: any) => cell !== 0)) {
              newBoard.splice(y, 1);
              newBoard.unshift(Array(COLS).fill(0));
              linesCleared++;
              y++;
          }
      }

      if (player === 1) {
          setBoard1(newBoard);
          setScore1(s => s + linesCleared * 100);
          setPiece1(getRandomPiece());
          setPos1({ x: 3, y: 0 });
          // Send Garbage
          if (mode.startsWith('MULTI') && linesCleared >= 2) sendGarbage(2, linesCleared - 1);
      } else {
          setBoard2(newBoard);
          setScore2(s => s + linesCleared * 100);
          setPiece2(getRandomPiece());
          setPos2({ x: 3, y: 0 });
          if (linesCleared >= 2) sendGarbage(1, linesCleared - 1);
      }
  };

  const sendGarbage = (targetPlayer: 1 | 2, amount: number) => {
      const board = targetPlayer === 1 ? board1 : board2;
      const newBoard = [...board];
      for (let i = 0; i < amount; i++) {
          newBoard.shift(); // Remove top
          // Add garbage bottom
          const garbageRow = Array(COLS).fill('gray');
          garbageRow[Math.floor(Math.random() * COLS)] = 0; // One hole
          newBoard.push(garbageRow);
      }
      if (targetPlayer === 1) setBoard1(newBoard);
      else setBoard2(newBoard);
  };

  // Controls
  useEffect(() => {
      const handleKey = (e: KeyboardEvent) => {
          if (mode === 'MENU') return;
          if (e.key === 'ArrowLeft') movePiece(1, -1, 0);
          if (e.key === 'ArrowRight') movePiece(1, 1, 0);
          if (e.key === 'ArrowDown') movePiece(1, 0, 1);
          if (e.key === 'ArrowUp') rotatePiece(1);
      };
      window.addEventListener('keydown', handleKey);
      return () => window.removeEventListener('keydown', handleKey);
  }, [mode, piece1, pos1, board1]);

  // Render
  const renderBoard = (grid: any[][], currentP: any, currentPos: any, label: string) => (
      <div className={`relative p-2 border-4 ${THEMES[theme].border} bg-black/50 rounded-xl shadow-2xl`}>
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-black px-2 text-xs font-bold text-white border border-white/20 rounded">{label}</div>
          {grid.map((row, y) => (
              <div key={y} className="flex">
                  {row.map((cell: any, x: number) => {
                      let color = cell;
                      // Draw Active Piece
                      if (currentP && cell === 0) {
                          const py = y - currentPos.y;
                          const px = x - currentPos.x;
                          if (py >= 0 && py < currentP.shape.length && px >= 0 && px < currentP.shape[0].length) {
                              if (currentP.shape[py][px] !== 0) color = currentP.color;
                          }
                      }
                      
                      return (
                          <div 
                              key={x} 
                              className={`w-5 h-5 md:w-6 md:h-6 border border-white/5 
                                  ${color !== 0 ? `bg-${color}-500 ${THEMES[theme].cell}` : 'bg-transparent'}
                                  ${color === 'gray' ? 'bg-gray-600' : ''}
                              `}
                              style={{backgroundColor: color !== 0 && color !== 'gray' ? color : undefined}}
                          />
                      );
                  })}
              </div>
          ))}
      </div>
  );

  return (
      <div className={`w-full h-full flex flex-col items-center justify-center ${THEMES[theme].bg} relative`}>
          {/* HUD */}
          <div className="absolute top-4 left-4 text-yellow-400 font-bold text-xl z-10">{coins} 🪙</div>
          
          {mode === 'MENU' && (
              <div className="flex flex-col items-center gap-6 animate-in zoom-in">
                  <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-600 italic">NEON TETRIS DX</h1>
                  <div className="grid grid-cols-2 gap-4">
                      <button onClick={() => startGame('SOLO')} className="px-8 py-4 bg-blue-600 text-white font-bold rounded-xl text-xl hover:scale-105 shadow-lg">SOLO</button>
                      <button onClick={() => startGame('MULTI_LOCAL')} className="px-8 py-4 bg-purple-600 text-white font-bold rounded-xl text-xl hover:scale-105 shadow-lg">VS CPU</button>
                      <button onClick={() => setMode('MULTI_ONLINE')} className="px-8 py-4 bg-green-600 text-white font-bold rounded-xl text-xl hover:scale-105 shadow-lg">MULTIPLAYER</button>
                      <button onClick={() => setMode('SHOP')} className="px-8 py-4 bg-orange-600 text-white font-bold rounded-xl text-xl hover:scale-105 shadow-lg">SHOP</button>
                  </div>
              </div>
          )}

          {mode === 'MULTI_ONLINE' && (
              <ConnectivityMenu onBack={() => setMode('MENU')} onConnect={() => startGame('MULTI_LOCAL')} />
          )}

          {(mode === 'SOLO' || mode === 'MULTI_LOCAL') && (
              <div className="flex gap-8 items-center">
                  <div className="flex flex-col items-center">
                      {renderBoard(board1, piece1, pos1, 'PLAYER 1')}
                      <div className="text-2xl font-black text-white mt-2">{score1}</div>
                  </div>

                  {mode === 'MULTI_LOCAL' && (
                      <>
                          <div className="text-4xl font-black text-red-500 italic">VS</div>
                          <div className="flex flex-col items-center">
                              {renderBoard(board2, piece2, pos2, 'CPU RIVAL')}
                              <div className="text-2xl font-black text-white mt-2">{score2}</div>
                          </div>
                      </>
                  )}
              </div>
          )}
          
          {mode === 'SHOP' && (
              <div className="bg-slate-900 p-8 rounded-xl border border-white/10">
                  <h2 className="text-3xl font-bold text-white mb-6">BLOCK SHOP</h2>
                  <div className="grid grid-cols-3 gap-4">
                      {Object.entries(THEMES).map(([k, v]) => (
                          <button key={k} onClick={() => setTheme(k as any)} className={`p-4 rounded border ${theme===k?'border-green-500 bg-green-900/20':'border-gray-600'}`}>
                              <div className="text-white font-bold">{v.name}</div>
                          </button>
                      ))}
                  </div>
                  <button onClick={() => setMode('MENU')} className="mt-6 w-full py-3 bg-gray-700 text-white font-bold rounded">BACK</button>
              </div>
          )}

          {gameOver && (
              <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20 animate-in zoom-in">
                  <h1 className="text-6xl font-black text-white mb-4">GAME OVER</h1>
                  {winner && <p className="text-2xl text-yellow-400 mb-8">{winner === 'P1' ? 'YOU WON!' : 'DEFEAT!'}</p>}
                  <button onClick={() => setMode('MENU')} className="px-10 py-4 bg-white text-black font-bold rounded-full">MAIN MENU</button>
              </div>
          )}
      </div>
  );
};
