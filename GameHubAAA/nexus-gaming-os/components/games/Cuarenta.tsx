
import React, { useState, useEffect, useRef } from 'react';
import { ConnectivityMenu } from '../ConnectivityMenu';

// --- CONFIG & TYPES ---
type Suit = 'HEARTS' | 'DIAMONDS' | 'CLUBS' | 'SPADES';
interface Card {
    id: string;
    suit: Suit;
    rank: number; // 1=A, 2-7, 11=J, 12=Q, 13=K
    val: number;  // Value for summing (1-7 are face value, JQK don't sum usually or just match)
}

interface Player {
    id: number; // 0=You, 1=Left, 2=Top, 3=Right
    name: string;
    isBot: boolean;
    hand: Card[];
    captured: Card[]; 
    team: 0 | 1; // 0 = You+Top, 1 = Left+Right
    avatar: string;
}

const RANKS = [1, 2, 3, 4, 5, 6, 7, 11, 12, 13]; 

const THEMES = {
    CLASSIC: { bg: 'bg-green-900', table: 'bg-[url("https://www.transparenttextures.com/patterns/felt.png")]', name: 'Classic Felt' },
    WOOD: { bg: 'bg-amber-950', table: 'bg-[url("https://www.transparenttextures.com/patterns/wood-pattern.png")]', name: 'Andean Wood' },
    NEON: { bg: 'bg-slate-950', table: 'bg-black/80 border-2 border-cyan-500 shadow-[inset_0_0_50px_rgba(6,182,212,0.2)]', name: 'Cyber Neon' }
};

export const Cuarenta: React.FC = () => {
    // --- STATE ---
    const [view, setView] = useState<'MENU' | 'CONNECT' | 'GAME' | 'GAMEOVER'>('MENU');
    const [players, setPlayers] = useState<Player[]>([]);
    const [turn, setTurn] = useState(0); // 0 to 3
    const [deck, setDeck] = useState<Card[]>([]);
    const [table, setTable] = useState<Card[]>([]);
    const [theme, setTheme] = useState<keyof typeof THEMES>('WOOD');
    const [lastDrop, setLastDrop] = useState<{card: Card, playerId: number} | null>(null); // For Caída
    const [scores, setScores] = useState<{0: number, 1: number}>({0: 0, 1: 0}); // Team scores
    const [message, setMessage] = useState<{text: string, type: 'INFO'|'CAIDA'|'LIMPIA'}>({text: '', type: 'INFO'});
    
    // Refs
    const timerRef = useRef<any>(null);

    // --- INITIALIZATION ---
    const setupGame = (mode: 'SINGLE' | 'MULTI', remotePlayers: string[] = []) => {
        const p: Player[] = [
            { id: 0, name: 'You', isBot: false, hand: [], captured: [], team: 0, avatar: '😎' },
            { id: 1, name: 'Rival 1', isBot: true, hand: [], captured: [], team: 1, avatar: '😠' },
            { id: 2, name: remotePlayers[0] || 'Teammate', isBot: true, hand: [], captured: [], team: 0, avatar: '🤖' },
            { id: 3, name: 'Rival 2', isBot: true, hand: [], captured: [], team: 1, avatar: '👿' },
        ];
        setPlayers(p);
        setScores({0: 0, 1: 0});
        setLastDrop(null);
        setTurn(0);
        startRound(p);
        setView('GAME');
    };

    const startRound = (currentPlayers: Player[]) => {
        // Build Deck
        const suits: Suit[] = ['HEARTS', 'DIAMONDS', 'CLUBS', 'SPADES'];
        let newDeck: Card[] = [];
        suits.forEach(s => {
            RANKS.forEach(r => {
                newDeck.push({ 
                    id: `${s}-${r}`, suit: s, rank: r, 
                    val: r <= 7 ? r : r // JQK don't sum typically in logic, but let's keep rank
                });
            });
        });
        // Shuffle
        newDeck = newDeck.sort(() => Math.random() - 0.5);
        
        // Deal 5 cards to each
        const updatedPlayers = currentPlayers.map(p => {
            const hand = newDeck.splice(0, 5);
            return { ...p, hand };
        });

        setDeck(newDeck);
        setPlayers(updatedPlayers);
        setTable([]);
        showToast("DEALING CARDS...", 'INFO');
        
        // Check Rondas
        // Simplified: Just check local player for demo
        // In real 40, everyone announces
    };

    // --- GAME LOGIC ---

    const playTurn = (playerId: number, card: Card) => {
        const player = players[playerId];
        let newTable = [...table];
        let capturedCards: Card[] = [];
        let points = 0;
        let isCaida = false;
        let isLimpia = false;

        // 1. LOGIC: CAPTURE
        // Rule: Rank Match OR Sum Match (only if rank <= 7)
        
        // Find matches
        let matchedIndices: number[] = [];
        
        // A. Direct Match (Prioritized)
        const directMatchIdx = newTable.findIndex(c => c.rank === card.rank);
        
        if (directMatchIdx !== -1) {
            matchedIndices.push(directMatchIdx);
            // Caída Check: If capturing the card played immediately previous
            if (lastDrop && lastDrop.card.id === newTable[directMatchIdx].id) {
                isCaida = true;
            }
        } else if (card.rank <= 7) {
            // B. Sum Match (e.g. Play 6, take 4+2)
            // Simple algorithm: Find subset that sums to card.rank
            // We iterate table to find combinations
            const combo = findSumCombo(newTable, card.rank);
            if (combo.length > 0) {
                combo.forEach(idx => matchedIndices.push(idx));
            }
        }

        if (matchedIndices.length > 0) {
            // EXECUTE CAPTURE
            // Remove from table
            // Sort indices descending to remove correctly
            const uniqueIndices = [...new Set(matchedIndices)].sort((a,b) => b-a);
            
            // Cards collected: Played card + Table cards
            capturedCards.push(card);
            
            uniqueIndices.forEach(idx => {
                capturedCards.push(newTable[idx]);
                newTable.splice(idx, 1);
            });

            // C. Sequence Pickup (Escalera)
            // If we captured, check if next rank exists on table to pick up too
            // e.g. Captured 4. Is there a 5? Yes -> Take it. Is there a 6? ...
            let nextRank = card.rank + 1;
            while(true) {
                const nextIdx = newTable.findIndex(c => c.rank === nextRank);
                if (nextIdx !== -1) {
                    capturedCards.push(newTable[nextIdx]);
                    newTable.splice(nextIdx, 1);
                    nextRank++;
                } else {
                    break;
                }
            }

            // Limpia Check
            if (newTable.length === 0) {
                isLimpia = true;
            }

            // Scoring
            if (isCaida) {
                points += 2;
                showToast("CAÍDA! +2", 'CAIDA');
            }
            if (isLimpia) {
                points += 2;
                showToast("LIMPIA! +2", 'LIMPIA');
            }

            // Reset Last Drop (Since capture occurred, next player can't do Caída)
            setLastDrop(null);

        } else {
            // NO CAPTURE -> DROP
            newTable.push(card);
            setLastDrop({ card, playerId });
        }

        // Update State
        const newPlayers = [...players];
        newPlayers[playerId].hand = newPlayers[playerId].hand.filter(c => c.id !== card.id);
        newPlayers[playerId].captured = [...newPlayers[playerId].captured, ...capturedCards];
        
        setPlayers(newPlayers);
        setTable(newTable);
        if (points > 0) {
            setScores(s => ({ ...s, [player.team]: s[player.team] + points }));
        }

        // Next Turn
        const nextTurn = (turn + 1) % 4;
        setTurn(nextTurn);

        // Check End of Round (Hand Empty)
        if (newPlayers.every(p => p.hand.length === 0)) {
            handleEndOfRound(newPlayers, newTable);
        }
    };

    const findSumCombo = (tableCards: Card[], target: number): number[] => {
        // Simple recursive subset sum
        // Returns indices
        // Optimization: target is small (max 7), table is small (usually < 10 cards)
        for (let i = 0; i < tableCards.length; i++) {
            if (tableCards[i].rank >= target) continue; // Can't be part of sum if bigger (assuming pos integers)
            
            // Check pairs
            for (let j = i + 1; j < tableCards.length; j++) {
                if (tableCards[i].rank + tableCards[j].rank === target) return [i, j];
                // Check triplets
                for (let k = j + 1; k < tableCards.length; k++) {
                    if (tableCards[i].rank + tableCards[j].rank + tableCards[k].rank === target) return [i, j, k];
                }
            }
        }
        return [];
    };

    const handleEndOfRound = (currentPlayers: Player[], currentTable: Card[]) => {
        if (deck.length > 0) {
            // Deal Next Batch
            setTimeout(() => {
                const newDeck = [...deck];
                const updatedPlayers = currentPlayers.map(p => ({...p, hand: newDeck.splice(0, 5)}));
                setDeck(newDeck);
                setPlayers(updatedPlayers);
                showToast("DEALING NEXT HAND...", 'INFO');
            }, 1000);
        } else {
            // END OF DECK -> Count Points
            setTimeout(() => calculateCarton(currentPlayers), 1000);
        }
    };

    const calculateCarton = (currentPlayers: Player[]) => {
        let newScores = { ...scores };
        
        // Team 0
        const team0Cards = currentPlayers[0].captured.length + currentPlayers[2].captured.length;
        // Team 1
        const team1Cards = currentPlayers[1].captured.length + currentPlayers[3].captured.length;

        let msg = `CARDS: Team A (${team0Cards}) vs Team B (${team1Cards}). `;

        // 20 cards = 6 points. Extra = +1
        if (team0Cards > 19) {
            const pts = 6 + (team0Cards - 20);
            newScores[0] += pts;
            msg += `Team A wins ${pts} pts. `;
        }
        if (team1Cards > 19) {
            const pts = 6 + (team1Cards - 20);
            newScores[1] += pts;
            msg += `Team B wins ${pts} pts. `;
        }

        setScores(newScores);
        showToast(msg, 'INFO');

        // Check Win (40 pts)
        if (newScores[0] >= 40 || newScores[1] >= 40) {
            setView('GAMEOVER');
        } else {
            // Full Reset for new Shuffle
            setTimeout(() => startRound(currentPlayers.map(p => ({...p, captured: []}))), 4000);
        }
    };

    // --- BOT AI ---
    useEffect(() => {
        if (view === 'GAME') {
            const currentPlayer = players[turn];
            if (currentPlayer.isBot) {
                timerRef.current = setTimeout(() => {
                    // Bot Logic
                    // 1. Look for Capture
                    // 2. Throw low risk card
                    const hand = currentPlayer.hand;
                    if (hand.length === 0) return;

                    let cardToPlay = hand[0];
                    // Smart-ish selection
                    const match = hand.find(c => table.some(t => t.rank === c.rank));
                    if (match) cardToPlay = match;
                    else {
                        // Random
                        cardToPlay = hand[Math.floor(Math.random() * hand.length)];
                    }
                    
                    playTurn(turn, cardToPlay);

                }, 1200); // Delay
            }
        }
        return () => clearTimeout(timerRef.current);
    }, [turn, players, view]);

    const showToast = (text: string, type: 'INFO'|'CAIDA'|'LIMPIA') => {
        setMessage({text, type});
        setTimeout(() => setMessage({text: '', type: 'INFO'}), 2500);
    };

    // --- RENDER ---
    const renderCard = (card: Card, onClick?: () => void, faceUp = true) => (
        <div 
            onClick={onClick}
            className={`
                relative w-16 h-24 md:w-20 md:h-28 rounded-lg border border-gray-300 shadow-md flex flex-col items-center justify-between p-1 select-none transition-all
                ${faceUp ? 'bg-white hover:-translate-y-2 cursor-pointer' : 'bg-blue-900 border-blue-800 cursor-default'}
            `}
        >
            {faceUp ? (
                <>
                    <div className={`w-full text-left font-bold text-sm leading-none ${['HEARTS','DIAMONDS'].includes(card.suit)?'text-red-600':'text-black'}`}>
                        {card.rank === 1 ? 'A' : card.rank > 10 ? ['J','Q','K'][card.rank-11] : card.rank}
                    </div>
                    <div className={`text-3xl ${['HEARTS','DIAMONDS'].includes(card.suit)?'text-red-600':'text-black'}`}>
                        {card.suit === 'HEARTS' ? '♥' : card.suit === 'DIAMONDS' ? '♦' : card.suit === 'CLUBS' ? '♣' : '♠'}
                    </div>
                    <div className={`w-full text-right font-bold text-sm leading-none rotate-180 ${['HEARTS','DIAMONDS'].includes(card.suit)?'text-red-600':'text-black'}`}>
                        {card.rank === 1 ? 'A' : card.rank > 10 ? ['J','Q','K'][card.rank-11] : card.rank}
                    </div>
                </>
            ) : (
                <div className="w-full h-full bg-[url('https://www.transparenttextures.com/patterns/argyle.png')] opacity-30"></div>
            )}
        </div>
    );

    if (view === 'MENU') {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 p-4">
                <h1 className="text-7xl font-black text-yellow-400 mb-2 drop-shadow-[0_5px_0_#b45309] italic">40 PRO</h1>
                <p className="text-gray-400 mb-10">The Ultimate Ecuavoley Card Game</p>
                
                <div className="flex flex-col gap-4 w-full max-w-xs">
                    <button onClick={() => setupGame('SINGLE')} className="bg-blue-600 text-white font-bold py-4 rounded-xl text-xl shadow-[0_5px_0_#1e40af] active:translate-y-1 active:shadow-none">
                        SOLO VS CPU
                    </button>
                    <button onClick={() => setView('CONNECT')} className="bg-green-600 text-white font-bold py-4 rounded-xl text-xl shadow-[0_5px_0_#15803d] active:translate-y-1 active:shadow-none flex items-center justify-center gap-2">
                        <span>📡</span> WIFI / BLUETOOTH
                    </button>
                </div>
            </div>
        );
    }

    if (view === 'CONNECT') {
        return <ConnectivityMenu onBack={() => setView('MENU')} onConnect={(mode, pNames) => setupGame('MULTI', pNames)} />;
    }

    return (
        <div className={`w-full h-full flex flex-col ${THEMES[theme].bg} relative overflow-hidden`}>
            {/* HUD */}
            <div className="flex justify-between items-center p-4 bg-black/40 z-10">
                <div className="flex gap-8">
                    <div className="text-center">
                        <div className="text-xs font-bold text-gray-400">TEAM A (You)</div>
                        <div className="text-3xl font-black text-white">{scores[0]}</div>
                    </div>
                    <div className="text-center">
                        <div className="text-xs font-bold text-gray-400">TEAM B (Rivals)</div>
                        <div className="text-3xl font-black text-white">{scores[1]}</div>
                    </div>
                </div>
                <div className="flex gap-2">
                    {Object.keys(THEMES).map(t => (
                        <button key={t} onClick={() => setTheme(t as any)} className="w-6 h-6 rounded-full border border-white/50" style={{backgroundColor: t==='NEON'?'#000':t==='WOOD'?'#451a03':'#14532d'}} />
                    ))}
                </div>
            </div>

            {/* GAME TABLE */}
            <div className={`flex-1 relative flex items-center justify-center ${THEMES[theme].table} bg-cover`}>
                
                {/* TABLE CENTER */}
                <div className="w-full max-w-2xl h-64 border-4 border-white/10 rounded-[3rem] flex flex-wrap items-center justify-center gap-2 p-6 bg-black/10 relative">
                    {table.length === 0 && <div className="text-white/20 font-bold text-xl">TABLE EMPTY</div>}
                    {table.map(c => (
                        <div key={c.id} className="transform hover:scale-110 transition-transform">{renderCard(c)}</div>
                    ))}
                    
                    {/* Toast */}
                    {message.text && (
                        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-8 py-4 rounded-full border-4 shadow-2xl z-50 font-black text-2xl animate-bounce whitespace-nowrap
                            ${message.type === 'CAIDA' ? 'bg-red-600 border-white text-white' : message.type === 'LIMPIA' ? 'bg-cyan-500 border-white text-black' : 'bg-black/80 border-gray-500 text-white'}
                        `}>
                            {message.text}
                        </div>
                    )}
                </div>

                {/* PLAYER 2 (TOP - Teammate) */}
                <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center">
                    <div className="flex -space-x-8 mb-2">
                        {players[2].hand.map((c, i) => <div key={i} className="scale-75">{renderCard(c, undefined, false)}</div>)}
                    </div>
                    <div className="flex items-center gap-2 bg-black/50 px-3 py-1 rounded-full">
                        <span className="text-xl">{players[2].avatar}</span>
                        <span className={`font-bold ${turn===2 ? 'text-yellow-400' : 'text-white'}`}>{players[2].name}</span>
                    </div>
                </div>

                {/* PLAYER 1 (LEFT - Rival) */}
                <div className="absolute left-4 top-1/2 -translate-y-1/2 flex flex-col items-center -rotate-90">
                    <div className="flex -space-x-8 mb-2">
                        {players[1].hand.map((c, i) => <div key={i} className="scale-75">{renderCard(c, undefined, false)}</div>)}
                    </div>
                    <div className="flex items-center gap-2 bg-black/50 px-3 py-1 rounded-full">
                        <span className="text-xl">{players[1].avatar}</span>
                        <span className={`font-bold ${turn===1 ? 'text-yellow-400' : 'text-white'}`}>{players[1].name}</span>
                    </div>
                </div>

                {/* PLAYER 3 (RIGHT - Rival) */}
                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center rotate-90">
                    <div className="flex -space-x-8 mb-2">
                        {players[3].hand.map((c, i) => <div key={i} className="scale-75">{renderCard(c, undefined, false)}</div>)}
                    </div>
                    <div className="flex items-center gap-2 bg-black/50 px-3 py-1 rounded-full">
                        <span className="text-xl">{players[3].avatar}</span>
                        <span className={`font-bold ${turn===3 ? 'text-yellow-400' : 'text-white'}`}>{players[3].name}</span>
                    </div>
                </div>

                {/* PLAYER 0 (BOTTOM - YOU) */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center">
                    <div className={`flex items-center gap-2 bg-black/50 px-3 py-1 rounded-full mb-2 ${turn===0 ? 'ring-2 ring-yellow-400' : ''}`}>
                        <span className="text-xl">{players[0].avatar}</span>
                        <span className="font-bold text-white">{players[0].name}</span>
                    </div>
                    <div className="flex -space-x-2 hover:space-x-1 transition-all">
                        {players[0].hand.map((c, i) => (
                            <div key={c.id} className={`transition-transform hover:-translate-y-6 ${turn===0 ? 'cursor-pointer' : 'brightness-50 cursor-not-allowed'}`}>
                                {renderCard(c, () => turn === 0 && playTurn(0, c), true)}
                            </div>
                        ))}
                    </div>
                </div>

            </div>
            
            {view === 'GAMEOVER' && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-50 animate-in zoom-in">
                    <h1 className="text-6xl font-black text-yellow-400 mb-4">GAME OVER</h1>
                    <p className="text-2xl text-white mb-8">
                        {scores[0] >= 40 ? 'YOUR TEAM WINS!' : 'RIVAL TEAM WINS!'}
                    </p>
                    <button onClick={() => setView('MENU')} className="px-10 py-4 bg-white text-black font-bold text-xl rounded-full">RETURN TO LOBBY</button>
                </div>
            )}
        </div>
    );
};
