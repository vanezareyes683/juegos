
import React, { useState, useEffect } from 'react';

// --- TYPES ---
type Suit = 'HEARTS' | 'DIAMONDS' | 'CLUBS' | 'SPADES';
type Color = 'RED' | 'BLACK';
interface Card {
    id: string;
    suit: Suit;
    rank: number; // 1 (A) to 13 (K)
    faceUp: boolean;
    color: Color;
}

const THEMES = {
    CYBER: { name: 'Cyberpunk', bg: 'bg-slate-900', cardBack: 'bg-gradient-to-br from-fuchsia-600 to-blue-600', slot: 'border-fuchsia-500/30' },
    GOLD: { name: 'Luxury Gold', bg: 'bg-neutral-900', cardBack: 'bg-gradient-to-br from-yellow-500 to-amber-700', slot: 'border-amber-500/30' },
    RETRO: { name: 'Matrix', bg: 'bg-black', cardBack: 'bg-gradient-to-br from-green-600 to-green-900', slot: 'border-green-500/30' }
};

export const NeonSolitaire: React.FC = () => {
    const [theme, setTheme] = useState<keyof typeof THEMES>('CYBER');
    const [deck, setDeck] = useState<Card[]>([]);
    const [tableau, setTableau] = useState<Card[][]>([]); // 7 cols
    const [foundation, setFoundation] = useState<Card[][]>([[],[],[],[]]); // 4 piles
    const [stock, setStock] = useState<Card[]>([]);
    const [talon, setTalon] = useState<Card[]>([]);
    const [selected, setSelected] = useState<{ loc: 'TABLEAU'|'TALON', colIdx: number, cardIdx: number } | null>(null);
    const [win, setWin] = useState(false);

    useEffect(() => {
        initGame();
    }, []);

    const initGame = () => {
        // Generate Deck
        const suits: Suit[] = ['HEARTS', 'DIAMONDS', 'CLUBS', 'SPADES'];
        let newDeck: Card[] = [];
        suits.forEach(suit => {
            for (let r = 1; r <= 13; r++) {
                newDeck.push({
                    id: `${suit}-${r}`,
                    suit,
                    rank: r,
                    faceUp: false,
                    color: (suit === 'HEARTS' || suit === 'DIAMONDS') ? 'RED' : 'BLACK'
                });
            }
        });
        
        // Shuffle
        newDeck = newDeck.sort(() => Math.random() - 0.5);

        // Deal Tableau
        const newTableau: Card[][] = Array(7).fill([]).map(() => []);
        let cardIdx = 0;
        for (let i = 0; i < 7; i++) {
            for (let j = 0; j <= i; j++) {
                const card = newDeck[cardIdx++];
                if (j === i) card.faceUp = true;
                newTableau[i].push(card);
            }
        }

        setStock(newDeck.slice(cardIdx));
        setTalon([]);
        setTableau(newTableau);
        setFoundation([[],[],[],[]]);
        setWin(false);
        setSelected(null);
    };

    const drawCard = () => {
        if (stock.length > 0) {
            const card = stock[stock.length - 1];
            const newStock = stock.slice(0, -1);
            const newTalon = [...talon, { ...card, faceUp: true }];
            setStock(newStock);
            setTalon(newTalon);
        } else {
            // Recycle Talon
            const newStock = talon.map(c => ({ ...c, faceUp: false })).reverse();
            setStock(newStock);
            setTalon([]);
        }
        setSelected(null);
    };

    const handleCardClick = (loc: 'TABLEAU'|'TALON'|'FOUNDATION', colIdx: number, cardIdx: number) => {
        if (win) return;

        // 1. SELECTING SOURCE
        if (!selected) {
            if (loc === 'TALON' && talon.length > 0) {
                setSelected({ loc: 'TALON', colIdx: 0, cardIdx: talon.length - 1 });
            } else if (loc === 'TABLEAU') {
                const pile = tableau[colIdx];
                const card = pile[cardIdx];
                if (card && card.faceUp) {
                    setSelected({ loc: 'TABLEAU', colIdx, cardIdx });
                }
            }
            return;
        }

        // 2. MOVING TO TARGET
        // Get Source Card(s)
        let movingCards: Card[] = [];
        if (selected.loc === 'TALON') movingCards = [talon[talon.length - 1]];
        if (selected.loc === 'TABLEAU') movingCards = tableau[selected.colIdx].slice(selected.cardIdx);

        const sourceCard = movingCards[0];

        if (loc === 'TABLEAU') {
            // Target Logic
            const targetPile = tableau[colIdx];
            const targetCard = targetPile[targetPile.length - 1];

            let canMove = false;
            if (!targetCard) {
                // Moving to empty col (Only King)
                if (sourceCard.rank === 13) canMove = true;
            } else {
                // Standard Move (Alt Color, Descending Rank)
                if (targetCard.color !== sourceCard.color && targetCard.rank === sourceCard.rank + 1) canMove = true;
            }

            if (canMove) {
                executeMove(selected, { loc: 'TABLEAU', colIdx });
            } else {
                // Logic to select this card instead if valid
                const newCard = tableau[colIdx][cardIdx];
                if (newCard && newCard.faceUp) {
                     setSelected({ loc: 'TABLEAU', colIdx, cardIdx });
                } else {
                     setSelected(null);
                }
            }
        } else if (loc === 'FOUNDATION') {
             // Only move 1 card to foundation at a time
             if (movingCards.length === 1) {
                 const targetPile = foundation[colIdx];
                 const targetCard = targetPile[targetPile.length - 1];
                 let canMove = false;
                 
                 if (!targetCard) {
                     if (sourceCard.rank === 1) canMove = true; // Ace
                 } else {
                     if (targetCard.suit === sourceCard.suit && targetCard.rank === sourceCard.rank - 1) canMove = true;
                 }

                 if (canMove) {
                     executeMove(selected, { loc: 'FOUNDATION', colIdx });
                 } else {
                     setSelected(null);
                 }
             } else {
                 setSelected(null);
             }
        }
    };

    const executeMove = (from: any, to: any) => {
        const newTableau = [...tableau];
        const newFoundation = [...foundation];
        const newTalon = [...talon];
        
        let movingCards: Card[] = [];

        // Remove from source
        if (from.loc === 'TALON') {
            movingCards = [newTalon.pop()!];
        } else {
            movingCards = newTableau[from.colIdx].splice(from.cardIdx);
            // Flip next card if needed
            if (newTableau[from.colIdx].length > 0) {
                const last = newTableau[from.colIdx][newTableau[from.colIdx].length - 1];
                last.faceUp = true;
            }
        }

        // Add to target
        if (to.loc === 'TABLEAU') {
            newTableau[to.colIdx].push(...movingCards);
        } else if (to.loc === 'FOUNDATION') {
            newFoundation[to.colIdx].push(movingCards[0]);
        }

        setTableau(newTableau);
        setFoundation(newFoundation);
        setTalon(newTalon);
        setSelected(null);
        checkWin(newFoundation);
    };

    const checkWin = (found: Card[][]) => {
        if (found.every(pile => pile.length === 13)) setWin(true);
    };

    // Render Helper
    const renderCard = (card: Card, onClick: () => void, isSelected: boolean) => (
        <div 
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            className={`
                relative w-16 h-24 md:w-20 md:h-28 rounded-lg border border-white/10 flex items-center justify-center text-xl font-black cursor-pointer select-none shadow-md transition-transform
                ${card.faceUp ? 'bg-gray-100' : THEMES[theme].cardBack}
                ${isSelected ? 'ring-4 ring-yellow-400 -translate-y-2 z-50' : 'hover:-translate-y-1'}
                ${card.color === 'RED' ? 'text-red-600' : 'text-black'}
            `}
        >
            {card.faceUp ? (
                <>
                    <div className="absolute top-1 left-1 text-xs">{card.rank === 1 ? 'A' : card.rank === 11 ? 'J' : card.rank === 12 ? 'Q' : card.rank === 13 ? 'K' : card.rank}</div>
                    <div className="text-2xl">
                        {card.suit === 'HEARTS' && '♥'}
                        {card.suit === 'DIAMONDS' && '♦'}
                        {card.suit === 'CLUBS' && '♣'}
                        {card.suit === 'SPADES' && '♠'}
                    </div>
                    <div className="absolute bottom-1 right-1 text-xs rotate-180">{card.rank === 1 ? 'A' : card.rank === 11 ? 'J' : card.rank === 12 ? 'Q' : card.rank === 13 ? 'K' : card.rank}</div>
                </>
            ) : (
                <div className="w-full h-full opacity-20 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
            )}
        </div>
    );

    return (
        <div className={`w-full h-full flex flex-col items-center p-4 ${THEMES[theme].bg} relative overflow-hidden`}>
            {/* Header / Options */}
            <div className="w-full max-w-5xl flex justify-between items-center mb-6 z-10">
                <h1 className="text-3xl font-black text-white italic tracking-tighter drop-shadow-lg">NEON SOLITAIRE</h1>
                <div className="flex gap-2">
                    {Object.keys(THEMES).map(t => (
                        <button 
                            key={t}
                            onClick={() => setTheme(t as any)}
                            className={`px-3 py-1 text-xs font-bold rounded border ${theme === t ? 'bg-white text-black border-white' : 'text-gray-400 border-gray-600'}`}
                        >
                            {THEMES[t as keyof typeof THEMES].name}
                        </button>
                    ))}
                    <button onClick={initGame} className="px-4 py-1 bg-blue-600 text-white font-bold rounded text-xs">RESET</button>
                </div>
            </div>

            {/* Top Row: Stock, Talon, Foundations */}
            <div className="flex w-full max-w-5xl justify-between mb-8 z-10">
                <div className="flex gap-4">
                    {/* Stock */}
                    <div 
                        onClick={drawCard}
                        className={`w-16 h-24 md:w-20 md:h-28 rounded-lg border-2 ${THEMES[theme].slot} flex items-center justify-center cursor-pointer hover:scale-105 transition-transform`}
                    >
                        {stock.length > 0 ? (
                            <div className={`w-full h-full rounded-md ${THEMES[theme].cardBack}`}></div>
                        ) : (
                            <span className="text-2xl text-gray-600">↺</span>
                        )}
                    </div>
                    {/* Talon */}
                    <div className={`w-16 h-24 md:w-20 md:h-28 rounded-lg border-2 ${THEMES[theme].slot}`}>
                        {talon.length > 0 && renderCard(talon[talon.length - 1], () => handleCardClick('TALON', 0, 0), selected?.loc === 'TALON')}
                    </div>
                </div>

                {/* Foundations */}
                <div className="flex gap-2 md:gap-4">
                    {foundation.map((pile, i) => (
                         <div 
                            key={i}
                            onClick={() => handleCardClick('FOUNDATION', i, 0)}
                            className={`w-16 h-24 md:w-20 md:h-28 rounded-lg border-2 ${THEMES[theme].slot} flex items-center justify-center relative bg-black/20`}
                         >
                             {pile.length === 0 ? (
                                 <span className="text-2xl text-white/10">{'♥♦♣♠'[i]}</span>
                             ) : (
                                 renderCard(pile[pile.length - 1], () => {}, false)
                             )}
                         </div>
                    ))}
                </div>
            </div>

            {/* Tableau */}
            <div className="flex w-full max-w-5xl justify-between z-10">
                {tableau.map((pile, i) => (
                    <div 
                        key={i} 
                        onClick={() => pile.length === 0 && handleCardClick('TABLEAU', i, 0)}
                        className={`w-16 md:w-20 min-h-[300px] relative border-t-2 ${THEMES[theme].slot} pt-2 rounded-t-lg`}
                    >
                        {pile.map((card, j) => (
                            <div key={card.id} className="absolute" style={{ top: `${j * 25}px` }}>
                                {renderCard(card, () => handleCardClick('TABLEAU', i, j), selected?.loc === 'TABLEAU' && selected.colIdx === i && selected.cardIdx === j)}
                            </div>
                        ))}
                    </div>
                ))}
            </div>

            {win && (
                <div className="absolute inset-0 bg-black/90 z-50 flex flex-col items-center justify-center animate-in zoom-in">
                    <h2 className="text-6xl font-black text-yellow-400 mb-4 drop-shadow-[0_0_20px_gold]">SOLITAIRE MASTER</h2>
                    <button onClick={initGame} className="px-10 py-4 bg-white text-black font-bold rounded-xl text-xl hover:scale-110 transition-transform">PLAY AGAIN</button>
                </div>
            )}

            {/* Background decoration */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-[-20%] left-[-20%] w-[800px] h-[800px] bg-blue-500/10 rounded-full blur-[120px] animate-pulse"></div>
                <div className="absolute bottom-[-20%] right-[-20%] w-[800px] h-[800px] bg-purple-500/10 rounded-full blur-[120px] animate-pulse"></div>
            </div>
        </div>
    );
};
