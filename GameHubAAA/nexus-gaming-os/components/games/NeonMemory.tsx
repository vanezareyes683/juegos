
import React, { useState, useEffect } from 'react';

const ICONS = ['⚡', '🔮', '🚀', '💎', '🧬', '🤖', '🌌', '🔥'];

const THEMES = {
    NEON: { bg: 'bg-slate-900', card: 'bg-slate-800 border-cyan-500', text: 'text-cyan-400' },
    GOLD: { bg: 'bg-neutral-900', card: 'bg-neutral-800 border-yellow-500', text: 'text-yellow-400' },
    RETRO: { bg: 'bg-black', card: 'bg-green-900 border-green-500', text: 'text-green-400' }
};

interface Card {
  id: number;
  icon: string;
  isFlipped: boolean;
  isMatched: boolean;
}

interface Props {
    coins?: number;
    setCoins?: React.Dispatch<React.SetStateAction<number>>;
}

export const NeonMemory: React.FC<Props> = ({ coins = 0, setCoins = (_: any) => {} }) => {
  const [cards, setCards] = useState<Card[]>([]);
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [isWon, setIsWon] = useState(false);
  const [mode, setMode] = useState<'CLASSIC' | 'TIME'>('CLASSIC');
  const [time, setTime] = useState(60);
  const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'WIN' | 'LOSE' | 'SHOP'>('MENU');
  const [theme, setTheme] = useState<keyof typeof THEMES>('NEON');
  const [ownedThemes, setOwnedThemes] = useState(['NEON']);

  // Timer
  useEffect(() => {
      let interval: any;
      if (gameState === 'PLAYING' && mode === 'TIME') {
          interval = setInterval(() => {
              setTime(t => {
                  if (t <= 1) { setGameState('LOSE'); return 0; }
                  return t - 1;
              });
          }, 1000);
      }
      return () => clearInterval(interval);
  }, [gameState, mode]);

  const initGame = () => {
    const shuffled = [...ICONS, ...ICONS]
      .sort(() => Math.random() - 0.5)
      .map((icon, index) => ({
        id: index,
        icon,
        isFlipped: false,
        isMatched: false,
      }));
    setCards(shuffled);
    setFlippedIds([]);
    setMoves(0);
    setTime(60);
    setIsWon(false);
    setGameState('PLAYING');
  };

  const handleCardClick = (id: number) => {
    if (gameState !== 'PLAYING' || flippedIds.length === 2) return;
    
    const clickedCard = cards.find(c => c.id === id);
    if (!clickedCard || clickedCard.isFlipped || clickedCard.isMatched) return;

    const newCards = cards.map(c => c.id === id ? { ...c, isFlipped: true } : c);
    setCards(newCards);
    setFlippedIds([...flippedIds, id]);

    // Check for match
    if (flippedIds.length === 1) {
      setMoves(prev => prev + 1);
      const firstId = flippedIds[0];
      const firstCard = cards.find(c => c.id === firstId);
      
      if (firstCard && firstCard.icon === clickedCard.icon) {
        // Match!
        setTimeout(() => {
            setCards(prev => prev.map(c => 
                (c.id === firstId || c.id === id) ? { ...c, isMatched: true } : c
            ));
            setFlippedIds([]);
            setCoins(c => c + 5);
        }, 500);
      } else {
        // No Match
        setTimeout(() => {
          setCards(prev => prev.map(c => 
            (c.id === firstId || c.id === id) ? { ...c, isFlipped: false } : c
          ));
          setFlippedIds([]);
        }, 1000);
      }
    }
  };

  // Check Win Condition
  useEffect(() => {
    if (cards.length > 0 && cards.every(c => c.isMatched)) {
        setGameState('WIN');
        setCoins(c => c + (mode === 'TIME' ? time * 2 : 50));
    }
  }, [cards]);

  const buyTheme = (t: string) => {
      if (coins >= 200) {
          setCoins(c => c - 200);
          setOwnedThemes(prev => [...prev, t]);
      }
  };

  return (
    <div className={`w-full h-full flex flex-col items-center justify-center ${THEMES[theme].bg} relative p-4`}>
      {/* HUD */}
      <div className="absolute top-4 w-full flex justify-between px-8 text-white font-bold text-xl">
          <div>MOVES: {moves}</div>
          {mode === 'TIME' && <div className={`${time < 10 ? 'text-red-500 animate-pulse' : 'text-white'}`}>TIME: {time}s</div>}
          <div className="text-yellow-400">{coins} 🪙</div>
      </div>

      {gameState === 'MENU' && (
          <div className="absolute inset-0 bg-black/90 z-20 flex flex-col items-center justify-center animate-in zoom-in">
              <h1 className="text-6xl font-black text-white mb-8">NEON MEMORY</h1>
              <div className="flex flex-col gap-4">
                  <button onClick={() => { setMode('CLASSIC'); initGame(); }} className="px-10 py-3 bg-blue-600 text-white font-bold rounded-xl text-xl hover:scale-105">CLASSIC</button>
                  <button onClick={() => { setMode('TIME'); initGame(); }} className="px-10 py-3 bg-red-600 text-white font-bold rounded-xl text-xl hover:scale-105">TIME ATTACK</button>
                  <button onClick={() => setGameState('SHOP')} className="px-10 py-3 bg-purple-600 text-white font-bold rounded-xl text-xl hover:scale-105">THEMES</button>
              </div>
          </div>
      )}

      {gameState === 'SHOP' && (
          <div className="absolute inset-0 bg-slate-900 z-20 p-8 flex flex-col items-center">
              <h2 className="text-4xl text-white font-bold mb-8">THEME SHOP ({coins} 🪙)</h2>
              <div className="grid grid-cols-3 gap-4">
                  {Object.keys(THEMES).map(t => (
                      <div key={t} className="bg-black/40 p-4 rounded-xl border border-white/10 flex flex-col items-center">
                          <div className={`w-20 h-20 rounded mb-2 ${THEMES[t as keyof typeof THEMES].bg} border-4 ${THEMES[t as keyof typeof THEMES].card.split(' ')[1]}`}></div>
                          <h3 className="text-white font-bold mb-2">{t}</h3>
                          {ownedThemes.includes(t) ? (
                              <button onClick={() => setTheme(t as any)} className={`px-4 py-1 rounded font-bold text-xs ${theme===t?'bg-green-600 text-white':'bg-gray-600'}`}>
                                  {theme===t?'ACTIVE':'EQUIP'}
                              </button>
                          ) : (
                              <button onClick={() => buyTheme(t)} className="px-4 py-1 bg-yellow-600 text-white rounded font-bold text-xs">BUY 200</button>
                          )}
                      </div>
                  ))}
              </div>
              <button onClick={() => setGameState('MENU')} className="mt-8 px-8 py-3 bg-white text-black font-bold rounded">BACK</button>
          </div>
      )}

      {(gameState === 'WIN' || gameState === 'LOSE') && (
         <div className="absolute inset-0 z-20 bg-black/80 flex flex-col items-center justify-center backdrop-blur-sm animate-in fade-in">
            <h2 className={`text-6xl font-bold mb-4 ${gameState==='WIN'?'text-green-500':'text-red-500'}`}>
                {gameState === 'WIN' ? 'SYSTEM HACKED!' : 'ACCESS DENIED'}
            </h2>
            <p className="text-gray-300 mb-6">Moves: {moves} | Reward: {gameState==='WIN' ? (mode==='TIME'?time*2:50) : 0} 🪙</p>
            <button onClick={() => setGameState('MENU')} className="px-8 py-3 bg-white text-black font-bold rounded-lg hover:scale-105">
                CONTINUE
            </button>
         </div>
      )}

      <div className="grid grid-cols-4 gap-4 w-full max-w-md aspect-square">
        {cards.map((card) => (
          <div 
            key={card.id}
            onClick={() => handleCardClick(card.id)}
            className={`relative w-full h-full cursor-pointer perspective-1000 transition-all duration-300`}
          >
             <div className={`w-full h-full flex items-center justify-center text-4xl rounded-xl border-2 shadow-lg transition-all duration-500 transform style-preserve-3d
                ${card.isFlipped || card.isMatched 
                    ? `${THEMES[theme].card} rotate-y-180 ${THEMES[theme].text} shadow-[0_0_15px]` 
                    : 'bg-slate-800 border-white/10 hover:border-white/30'
                }
                ${card.isMatched ? 'opacity-50 scale-95' : 'opacity-100'}
             `}>
                 {(card.isFlipped || card.isMatched) ? card.icon : <span className="text-2xl opacity-20">?</span>}
             </div>
          </div>
        ))}
      </div>
    </div>
  );
};
