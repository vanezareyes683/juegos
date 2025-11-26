
import React, { useState, useEffect } from 'react';

// TYPES
type Suit = 'H' | 'D' | 'C' | 'S'; // Hearts, Diamonds, Clubs, Spades
interface Card { rank: number; suit: Suit; display: string; }
interface Player {
    id: number;
    name: string;
    chips: number;
    hand: Card[];
    folded: boolean;
    bet: number;
    isBot: boolean;
    action?: string; // 'CHECK', 'CALL', 'RAISE', 'FOLD'
}

const RANKS = "23456789TJQKA";
const SUITS: Suit[] = ['H', 'D', 'C', 'S'];

export const NeonPoker: React.FC = () => {
    const [players, setPlayers] = useState<Player[]>([
        { id: 0, name: 'You', chips: 1000, hand: [], folded: false, bet: 0, isBot: false },
        { id: 1, name: 'Bot 1', chips: 1000, hand: [], folded: false, bet: 0, isBot: true },
        { id: 2, name: 'Bot 2', chips: 1000, hand: [], folded: false, bet: 0, isBot: true },
        { id: 3, name: 'Bot 3', chips: 1000, hand: [], folded: false, bet: 0, isBot: true },
    ]);
    const [communityCards, setCommunityCards] = useState<Card[]>([]);
    const [pot, setPot] = useState(0);
    const [deck, setDeck] = useState<Card[]>([]);
    const [phase, setPhase] = useState<'PREFLOP' | 'FLOP' | 'TURN' | 'RIVER' | 'SHOWDOWN' | 'WAITING'>('WAITING');
    const [turnIndex, setTurnIndex] = useState(0);
    const [currentBet, setCurrentBet] = useState(0); // Highest bet in current round
    const [dealerIndex, setDealerIndex] = useState(0);
    const [message, setMessage] = useState('Welcome to Neon Hold\'em');

    useEffect(() => {
        if (phase === 'WAITING') return;
        
        // Bot Logic
        const currentPlayer = players[turnIndex];
        if (currentPlayer.isBot && !currentPlayer.folded && phase !== 'SHOWDOWN') {
            setTimeout(() => {
                botAction(currentPlayer);
            }, 1000);
        }
    }, [turnIndex, phase]);

    const startRound = () => {
        // 1. Reset Deck
        let newDeck: Card[] = [];
        SUITS.forEach(s => {
            for (let r = 2; r <= 14; r++) { // 14 = Ace
                newDeck.push({ rank: r, suit: s, display: `${r===14?'A':r===13?'K':r===12?'Q':r===11?'J':r===10?'T':r}${s}` });
            }
        });
        newDeck.sort(() => Math.random() - 0.5);

        // 2. Deal Hands
        const newPlayers = players.map(p => ({
            ...p,
            hand: [newDeck.pop()!, newDeck.pop()!],
            folded: false,
            bet: 0,
            action: ''
        }));
        
        // 3. Blinds
        // SB: Dealer+1, BB: Dealer+2
        const sbIdx = (dealerIndex + 1) % 4;
        const bbIdx = (dealerIndex + 2) % 4;
        
        newPlayers[sbIdx].chips -= 10; newPlayers[sbIdx].bet = 10;
        newPlayers[bbIdx].chips -= 20; newPlayers[bbIdx].bet = 20;
        
        setPlayers(newPlayers);
        setDeck(newDeck);
        setCommunityCards([]);
        setPot(30);
        setCurrentBet(20);
        setPhase('PREFLOP');
        setTurnIndex((bbIdx + 1) % 4); // UTG starts
        setMessage('Pre-Flop Round');
    };

    const botAction = (bot: Player) => {
        const callAmt = currentBet - bot.bet;
        
        // Simple AI
        const rand = Math.random();
        let action = 'FOLD';
        
        // High Cards?
        const highCard = bot.hand.some(c => c.rank >= 10);
        
        if (callAmt === 0) action = 'CHECK';
        else if (highCard || rand > 0.3) action = 'CALL';
        else action = 'FOLD';
        
        if (rand > 0.8 && highCard) action = 'RAISE';

        processAction(action, bot.id);
    };

    const processAction = (action: string, pId: number) => {
        setPlayers(prev => {
            const next = [...prev];
            const p = next[pId];
            
            if (action === 'FOLD') {
                p.folded = true;
                p.action = 'FOLD';
            } else if (action === 'CHECK') {
                p.action = 'CHECK';
            } else if (action === 'CALL') {
                const toCall = currentBet - p.bet;
                p.chips -= toCall;
                p.bet += toCall;
                setPot(pt => pt + toCall);
                p.action = 'CALL';
            } else if (action === 'RAISE') {
                const raiseAmt = (currentBet - p.bet) + 20; // Min raise
                p.chips -= raiseAmt;
                p.bet += raiseAmt;
                setPot(pt => pt + raiseAmt);
                setCurrentBet(b => b + 20);
                p.action = 'RAISE';
            }
            return next;
        });

        advanceTurn();
    };

    const advanceTurn = () => {
        // Check if round complete
        // Round ends when everyone has acted and bets match (ignoring folded)
        // Simplified: Just cycle for now, check conditions later
        
        // Find next active player
        let nextIdx = (turnIndex + 1) % 4;
        let loopCount = 0;
        while (players[nextIdx].folded && loopCount < 4) {
            nextIdx = (nextIdx + 1) % 4;
            loopCount++;
        }

        // Check if betting round over
        // Logic: If everyone active has matched currentBet and acted
        const activePlayers = players.filter(p => !p.folded);
        const bettingDone = activePlayers.every(p => p.bet === currentBet && p.action); // Simplified
        
        if (bettingDone || activePlayers.length === 1) {
            nextPhase();
        } else {
            setTurnIndex(nextIdx);
        }
    };

    const nextPhase = () => {
        // Reset bets
        setPlayers(prev => prev.map(p => ({ ...p, bet: 0, action: '' })));
        setCurrentBet(0);
        setTurnIndex((dealerIndex + 1) % 4); // SB acts first post-flop

        if (players.filter(p => !p.folded).length === 1) {
            // Winner by fold
            endRound();
            return;
        }

        if (phase === 'PREFLOP') {
            setPhase('FLOP');
            setCommunityCards([deck.pop()!, deck.pop()!, deck.pop()!]);
        } else if (phase === 'FLOP') {
            setPhase('TURN');
            setCommunityCards(prev => [...prev, deck.pop()!]);
        } else if (phase === 'TURN') {
            setPhase('RIVER');
            setCommunityCards(prev => [...prev, deck.pop()!]);
        } else if (phase === 'RIVER') {
            setPhase('SHOWDOWN');
            determineWinner();
        }
    };

    const determineWinner = () => {
        // Simplified: Random winner for demo visual
        // Real impl needs Hand Evaluator
        const active = players.filter(p => !p.folded);
        const winner = active[Math.floor(Math.random() * active.length)];
        
        setMessage(`${winner.name} Wins with High Card!`);
        
        setPlayers(prev => prev.map(p => {
            if (p.id === winner.id) return { ...p, chips: p.chips + pot };
            return p;
        }));
        
        setTimeout(endRound, 4000);
    };

    const endRound = () => {
        setPot(0);
        setPhase('WAITING');
        setDealerIndex(d => (d + 1) % 4);
        setMessage('Next Hand...');
        setTimeout(startRound, 2000);
    };

    // Render Helper
    const renderCard = (card: Card) => {
        const color = card.suit === 'H' || card.suit === 'D' ? 'text-red-500' : 'text-gray-200';
        const suitIcon = { H: '♥', D: '♦', C: '♣', S: '♠' }[card.suit];
        const rankStr = card.rank === 14 ? 'A' : card.rank === 13 ? 'K' : card.rank === 12 ? 'Q' : card.rank === 11 ? 'J' : card.rank === 10 ? '10' : card.rank;

        return (
            <div className="w-10 h-14 md:w-14 md:h-20 bg-white border-2 border-gray-300 rounded flex flex-col items-center justify-center shadow-lg">
                <div className={`font-bold ${color}`}>{rankStr}</div>
                <div className={`text-xl ${color}`}>{suitIcon}</div>
            </div>
        );
    };

    return (
        <div className="w-full h-full bg-green-900 flex flex-col items-center justify-center relative font-sans overflow-hidden">
            {/* Table */}
            <div className="w-[90%] h-[60%] bg-green-800 rounded-[100px] border-8 border-amber-900 shadow-2xl relative flex items-center justify-center">
                {/* Felt Pattern */}
                <div className="absolute inset-0 rounded-[90px] border border-white/10 opacity-50 pointer-events-none"></div>
                
                {/* Community Cards */}
                <div className="flex gap-2 mb-8">
                    {communityCards.map((c, i) => <div key={i}>{renderCard(c)}</div>)}
                    {/* Empty slots */}
                    {Array(5 - communityCards.length).fill(0).map((_, i) => (
                        <div key={`e-${i}`} className="w-10 h-14 md:w-14 md:h-20 border-2 border-white/20 rounded bg-black/10"></div>
                    ))}
                </div>

                {/* Pot */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-12 bg-black/40 px-4 py-1 rounded-full text-yellow-400 font-bold border border-yellow-600">
                    POT: ${pot}
                </div>

                {/* Players */}
                {/* P0 (You) - Bottom */}
                <div className="absolute bottom-[-40px] flex flex-col items-center">
                    <div className={`p-2 rounded-xl ${turnIndex===0 ? 'bg-yellow-500/20 border-2 border-yellow-500' : 'bg-black/50'}`}>
                        <div className="flex gap-1 mb-1">
                            {players[0].hand.map((c, i) => <div key={i}>{renderCard(c)}</div>)}
                        </div>
                        <div className="text-white font-bold text-center">{players[0].name}</div>
                        <div className="text-green-400 font-mono text-center">${players[0].chips}</div>
                        {players[0].action && <div className="text-xs text-yellow-200 text-center uppercase">{players[0].action}</div>}
                    </div>
                </div>
                
                {/* P1 - Left */}
                <div className="absolute left-[-40px] top-1/2 -translate-y-1/2 flex flex-col items-center -rotate-90">
                    <div className={`p-2 rounded-xl ${turnIndex===1 ? 'bg-yellow-500/20 border-2 border-yellow-500' : 'bg-black/50'}`}>
                        <div className="flex gap-1 mb-1">
                            <div className="w-10 h-14 bg-blue-800 border border-white/20 rounded"></div>
                            <div className="w-10 h-14 bg-blue-800 border border-white/20 rounded"></div>
                        </div>
                        <div className="text-white font-bold text-center">{players[1].name}</div>
                        <div className="text-green-400 font-mono text-center">${players[1].chips}</div>
                        {players[1].action && <div className="text-xs text-yellow-200 text-center uppercase">{players[1].action}</div>}
                    </div>
                </div>

                {/* P2 - Top */}
                <div className="absolute top-[-40px] flex flex-col items-center">
                    <div className={`p-2 rounded-xl ${turnIndex===2 ? 'bg-yellow-500/20 border-2 border-yellow-500' : 'bg-black/50'}`}>
                         <div className="flex gap-1 mb-1">
                            <div className="w-10 h-14 bg-blue-800 border border-white/20 rounded"></div>
                            <div className="w-10 h-14 bg-blue-800 border border-white/20 rounded"></div>
                        </div>
                        <div className="text-white font-bold text-center">{players[2].name}</div>
                        <div className="text-green-400 font-mono text-center">${players[2].chips}</div>
                        {players[2].action && <div className="text-xs text-yellow-200 text-center uppercase">{players[2].action}</div>}
                    </div>
                </div>

                {/* P3 - Right */}
                <div className="absolute right-[-40px] top-1/2 -translate-y-1/2 flex flex-col items-center rotate-90">
                   <div className={`p-2 rounded-xl ${turnIndex===3 ? 'bg-yellow-500/20 border-2 border-yellow-500' : 'bg-black/50'}`}>
                         <div className="flex gap-1 mb-1">
                            <div className="w-10 h-14 bg-blue-800 border border-white/20 rounded"></div>
                            <div className="w-10 h-14 bg-blue-800 border border-white/20 rounded"></div>
                        </div>
                        <div className="text-white font-bold text-center">{players[3].name}</div>
                        <div className="text-green-400 font-mono text-center">${players[3].chips}</div>
                        {players[3].action && <div className="text-xs text-yellow-200 text-center uppercase">{players[3].action}</div>}
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="absolute bottom-4 flex gap-4">
                {phase === 'WAITING' ? (
                    <button onClick={startRound} className="px-8 py-3 bg-red-600 text-white font-bold rounded shadow-lg hover:scale-105 transition-transform">START ROUND</button>
                ) : (
                    turnIndex === 0 && !players[0].folded ? (
                        <>
                            <button onClick={() => processAction('FOLD', 0)} className="px-6 py-3 bg-red-800 text-white font-bold rounded shadow border border-red-600">FOLD</button>
                            <button onClick={() => processAction('CHECK', 0)} className="px-6 py-3 bg-blue-800 text-white font-bold rounded shadow border border-blue-600">CHECK/CALL</button>
                            <button onClick={() => processAction('RAISE', 0)} className="px-6 py-3 bg-green-800 text-white font-bold rounded shadow border border-green-600">RAISE</button>
                        </>
                    ) : (
                        <div className="text-white font-bold animate-pulse">{message}</div>
                    )
                )}
            </div>
        </div>
    );
};