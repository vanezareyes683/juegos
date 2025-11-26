
import React, { useState, useEffect, useRef } from 'react';

// --- TYPES & DATA ---
type SpaceType = 'PROPERTY' | 'RAILROAD' | 'UTILITY' | 'CHANCE' | 'COMMUNITY' | 'TAX' | 'GO' | 'JAIL' | 'PARKING' | 'GO_TO_JAIL';
type ColorGroup = 'BROWN' | 'LIGHTBLUE' | 'PINK' | 'ORANGE' | 'RED' | 'YELLOW' | 'GREEN' | 'DARKBLUE' | 'NONE';

interface Space {
    id: number;
    name: string;
    nameEs: string;
    type: SpaceType;
    price: number;
    rent: number[]; // [base, 1 house, 2, 3, 4, hotel]
    group: ColorGroup;
    houseCost: number;
    owner?: number; // Player Index
    houses: number; // 5 = Hotel
}

interface Player {
    id: number;
    name: string;
    color: string;
    money: number;
    position: number;
    isBot: boolean;
    inJail: boolean;
    jailTurns: number;
}

const BOARD_DATA: Space[] = [
    // Bottom Row (Right to Left) - 0 is GO
    { id: 0, name: 'GO', nameEs: 'SALIDA', type: 'GO', price: 0, rent: [], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 1, name: 'Old Sector', nameEs: 'Sector Viejo', type: 'PROPERTY', price: 60, rent: [2, 10, 30, 90, 160, 250], group: 'BROWN', houseCost: 50, houses: 0 },
    { id: 2, name: 'Chest', nameEs: 'Cofre', type: 'COMMUNITY', price: 0, rent: [], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 3, name: 'Slum Dist', nameEs: 'Barrio Bajo', type: 'PROPERTY', price: 60, rent: [4, 20, 60, 180, 320, 450], group: 'BROWN', houseCost: 50, houses: 0 },
    { id: 4, name: 'Data Tax', nameEs: 'Impuestos', type: 'TAX', price: 0, rent: [200], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 5, name: 'Hyperloop S', nameEs: 'Tren Sur', type: 'RAILROAD', price: 200, rent: [25, 50, 100, 200], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 6, name: 'Neon Ave', nameEs: 'Av. Neón', type: 'PROPERTY', price: 100, rent: [6, 30, 90, 270, 400, 550], group: 'LIGHTBLUE', houseCost: 50, houses: 0 },
    { id: 7, name: 'Chance', nameEs: 'Suerte', type: 'CHANCE', price: 0, rent: [], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 8, name: 'Cyber Ln', nameEs: 'Calle Cyber', type: 'PROPERTY', price: 100, rent: [6, 30, 90, 270, 400, 550], group: 'LIGHTBLUE', houseCost: 50, houses: 0 },
    { id: 9, name: 'Synth St', nameEs: 'Calle Synth', type: 'PROPERTY', price: 120, rent: [8, 40, 100, 300, 450, 600], group: 'LIGHTBLUE', houseCost: 50, houses: 0 },
    // Left Column (Bottom to Top)
    { id: 10, name: 'Cryo-Jail', nameEs: 'Cárcel', type: 'JAIL', price: 0, rent: [], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 11, name: 'Pink Zone', nameEs: 'Zona Rosa', type: 'PROPERTY', price: 140, rent: [10, 50, 150, 450, 625, 750], group: 'PINK', houseCost: 100, houses: 0 },
    { id: 12, name: 'Power Grid', nameEs: 'Energía', type: 'UTILITY', price: 150, rent: [], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 13, name: 'Violet Ave', nameEs: 'Av. Violeta', type: 'PROPERTY', price: 140, rent: [10, 50, 150, 450, 625, 750], group: 'PINK', houseCost: 100, houses: 0 },
    { id: 14, name: 'Flux Way', nameEs: 'Ruta Flux', type: 'PROPERTY', price: 160, rent: [12, 60, 180, 500, 700, 900], group: 'PINK', houseCost: 100, houses: 0 },
    { id: 15, name: 'Hyperloop W', nameEs: 'Tren Oeste', type: 'RAILROAD', price: 200, rent: [25, 50, 100, 200], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 16, name: 'Org Square', nameEs: 'Plaza Naranja', type: 'PROPERTY', price: 180, rent: [14, 70, 200, 550, 750, 950], group: 'ORANGE', houseCost: 100, houses: 0 },
    { id: 17, name: 'Chest', nameEs: 'Cofre', type: 'COMMUNITY', price: 0, rent: [], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 18, name: 'Amber Rd', nameEs: 'Camino Ámbar', type: 'PROPERTY', price: 180, rent: [14, 70, 200, 550, 750, 950], group: 'ORANGE', houseCost: 100, houses: 0 },
    { id: 19, name: 'Sun Blvd', nameEs: 'Bulevar Sol', type: 'PROPERTY', price: 200, rent: [16, 80, 220, 600, 800, 1000], group: 'ORANGE', houseCost: 100, houses: 0 },
    // Top Row (Left to Right)
    { id: 20, name: 'Net Haven', nameEs: 'Parking', type: 'PARKING', price: 0, rent: [], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 21, name: 'Red Sector', nameEs: 'Sector Rojo', type: 'PROPERTY', price: 220, rent: [18, 90, 250, 700, 875, 1050], group: 'RED', houseCost: 150, houses: 0 },
    { id: 22, name: 'Chance', nameEs: 'Suerte', type: 'CHANCE', price: 0, rent: [], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 23, name: 'Crimson Ct', nameEs: 'Corte Carmesí', type: 'PROPERTY', price: 220, rent: [18, 90, 250, 700, 875, 1050], group: 'RED', houseCost: 150, houses: 0 },
    { id: 24, name: 'Blood Ln', nameEs: 'Calle Sangre', type: 'PROPERTY', price: 240, rent: [20, 100, 300, 750, 925, 1100], group: 'RED', houseCost: 150, houses: 0 },
    { id: 25, name: 'Hyperloop N', nameEs: 'Tren Norte', type: 'RAILROAD', price: 200, rent: [25, 50, 100, 200], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 26, name: 'Yell Plaza', nameEs: 'Plaza Amarilla', type: 'PROPERTY', price: 260, rent: [22, 110, 330, 800, 975, 1150], group: 'YELLOW', houseCost: 150, houses: 0 },
    { id: 27, name: 'Gold St', nameEs: 'Calle Oro', type: 'PROPERTY', price: 260, rent: [22, 110, 330, 800, 975, 1150], group: 'YELLOW', houseCost: 150, houses: 0 },
    { id: 28, name: 'Water Co', nameEs: 'Agua', type: 'UTILITY', price: 150, rent: [], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 29, name: 'Solar Rd', nameEs: 'Camino Solar', type: 'PROPERTY', price: 280, rent: [24, 120, 360, 850, 1025, 1200], group: 'YELLOW', houseCost: 150, houses: 0 },
    // Right Column (Top to Bottom)
    { id: 30, name: 'ARREST', nameEs: 'A LA CÁRCEL', type: 'GO_TO_JAIL', price: 0, rent: [], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 31, name: 'Bio Zone', nameEs: 'Zona Bio', type: 'PROPERTY', price: 300, rent: [26, 130, 390, 900, 1100, 1275], group: 'GREEN', houseCost: 200, houses: 0 },
    { id: 32, name: 'Emerald Av', nameEs: 'Av. Esmeralda', type: 'PROPERTY', price: 300, rent: [26, 130, 390, 900, 1100, 1275], group: 'GREEN', houseCost: 200, houses: 0 },
    { id: 33, name: 'Chest', nameEs: 'Cofre', type: 'COMMUNITY', price: 0, rent: [], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 34, name: 'Verdant St', nameEs: 'Calle Verde', type: 'PROPERTY', price: 320, rent: [28, 150, 450, 1000, 1200, 1400], group: 'GREEN', houseCost: 200, houses: 0 },
    { id: 35, name: 'Hyperloop E', nameEs: 'Tren Este', type: 'RAILROAD', price: 200, rent: [25, 50, 100, 200], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 36, name: 'Chance', nameEs: 'Suerte', type: 'CHANCE', price: 0, rent: [], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 37, name: 'Blue Hts', nameEs: 'Altos Azules', type: 'PROPERTY', price: 350, rent: [35, 175, 500, 1100, 1300, 1500], group: 'DARKBLUE', houseCost: 200, houses: 0 },
    { id: 38, name: 'Lux Tax', nameEs: 'Imp. Lujo', type: 'TAX', price: 0, rent: [100], group: 'NONE', houseCost: 0, houses: 0 },
    { id: 39, name: 'Diamond Twr', nameEs: 'Torre Diamante', type: 'PROPERTY', price: 400, rent: [50, 200, 600, 1400, 1700, 2000], group: 'DARKBLUE', houseCost: 200, houses: 0 },
];

const COLOR_MAP: Record<ColorGroup, string> = {
    BROWN: '#8D6E63',
    LIGHTBLUE: '#81D4FA',
    PINK: '#F48FB1',
    ORANGE: '#FFB74D',
    RED: '#E57373',
    YELLOW: '#FFF176',
    GREEN: '#81C784',
    DARKBLUE: '#2196F3',
    NONE: '#555'
};

interface Props {
    lang?: 'EN' | 'ES';
}

export const NeonMonopoly: React.FC<Props> = ({ lang = 'EN' }) => {
    const [board, setBoard] = useState<Space[]>(BOARD_DATA);
    const [players, setPlayers] = useState<Player[]>([
        { id: 0, name: 'You', color: '#22d3ee', money: 1500, position: 0, isBot: false, inJail: false, jailTurns: 0 },
        { id: 1, name: 'CPU 1', color: '#f472b6', money: 1500, position: 0, isBot: true, inJail: false, jailTurns: 0 },
        { id: 2, name: 'CPU 2', color: '#a855f7', money: 1500, position: 0, isBot: true, inJail: false, jailTurns: 0 },
        { id: 3, name: 'CPU 3', color: '#fbbf24', money: 1500, position: 0, isBot: true, inJail: false, jailTurns: 0 },
    ]);
    const [turn, setTurn] = useState(0);
    const [dice, setDice] = useState([1, 1]);
    const [rolling, setRolling] = useState(false);
    const [phase, setPhase] = useState<'ROLL' | 'MOVE' | 'ACTION' | 'END'>('ROLL');
    const [modal, setModal] = useState<{type: 'BUY'|'INFO'|'MSG', data: any} | null>(null);
    const [gems, setGems] = useState(50); // Premium currency for rerolls/hacks

    // Refs for async flow
    const timeoutRef = useRef<any>(null);

    // --- GAME LOGIC ---

    useEffect(() => {
        if (phase === 'ROLL' && players[turn].isBot) {
            timeoutRef.current = setTimeout(rollDice, 1000);
        }
    }, [phase, turn]);

    const rollDice = () => {
        setRolling(true);
        let count = 0;
        const interval = setInterval(() => {
            setDice([Math.ceil(Math.random() * 6), Math.ceil(Math.random() * 6)]);
            count++;
            if (count > 8) {
                clearInterval(interval);
                const d1 = Math.ceil(Math.random() * 6);
                const d2 = Math.ceil(Math.random() * 6);
                setDice([d1, d2]);
                setRolling(false);
                handleMove(d1 + d2);
            }
        }, 60);
    };

    const handleMove = (steps: number) => {
        const p = players[turn];
        if (p.inJail) {
            if (dice[0] === dice[1]) {
                // Freed
                const newPlayers = [...players];
                newPlayers[turn].inJail = false;
                newPlayers[turn].jailTurns = 0;
                setPlayers(newPlayers);
                // Proceed to move
            } else {
                const newPlayers = [...players];
                newPlayers[turn].jailTurns++;
                if (newPlayers[turn].jailTurns >= 3) {
                    // Forced pay
                    newPlayers[turn].money -= 50;
                    newPlayers[turn].inJail = false;
                    setPlayers(newPlayers);
                } else {
                    setPhase('END');
                    return;
                }
            }
        }

        // Animate Movement (Simplified: instant teleport for robust state, can add stepping later)
        let nextPos = p.position + steps;
        if (nextPos >= 40) {
            // Pass GO
            nextPos -= 40;
            setPlayers(prev => prev.map((pl, i) => i === turn ? { ...pl, money: pl.money + 200 } : pl));
        }

        const newPlayers = [...players];
        newPlayers[turn].position = nextPos;
        setPlayers(newPlayers);
        setPhase('ACTION');
        
        setTimeout(() => handleTileAction(nextPos), 500);
    };

    const handleTileAction = (pos: number) => {
        const tile = board[pos];
        const p = players[turn];

        if (tile.type === 'GO_TO_JAIL') {
            sendToJail(turn);
        } else if (tile.type === 'PROPERTY' || tile.type === 'RAILROAD' || tile.type === 'UTILITY') {
            if (tile.owner === undefined) {
                // Buy Option
                if (p.isBot) {
                    // AI Logic: Buy if affordable
                    if (p.money >= tile.price) buyProperty(turn, tile.id);
                    else setPhase('END');
                } else {
                    setModal({ type: 'BUY', data: tile });
                }
            } else if (tile.owner !== turn) {
                // Pay Rent
                payRent(turn, tile);
            } else {
                setPhase('END');
            }
        } else if (tile.type === 'TAX') {
            const tax = tile.rent[0];
            updateMoney(turn, -tax);
            setModal({ type: 'MSG', data: `${lang==='ES'?'Impuesto pagado':'Paid tax'}: $${tax}` });
        } else if (tile.type === 'CHANCE' || tile.type === 'COMMUNITY') {
            drawCard(tile.type);
        } else {
            setPhase('END');
        }
    };

    const sendToJail = (pIdx: number) => {
        setPlayers(prev => prev.map((pl, i) => i === pIdx ? { ...pl, position: 10, inJail: true } : pl));
        setModal({ type: 'MSG', data: lang==='ES' ? "¡ARRESTADO! Ve a la cárcel." : "ARRESTED! Go to Jail." });
        setPhase('END');
    };

    const buyProperty = (pIdx: number, tileId: number) => {
        const tile = board[tileId];
        if (players[pIdx].money >= tile.price) {
            updateMoney(pIdx, -tile.price);
            setBoard(prev => prev.map(b => b.id === tileId ? { ...b, owner: pIdx } : b));
            if (!players[pIdx].isBot) setModal(null); // Close modal
            setPhase('END');
        }
    };

    const payRent = (payerIdx: number, tile: Space) => {
        let rent = 0;
        if (tile.type === 'PROPERTY') {
            rent = tile.rent[tile.houses];
            // Monopoly check (double rent if 0 houses)
            if (tile.houses === 0 && hasMonopoly(tile.owner!, tile.group)) rent *= 2;
        } else if (tile.type === 'RAILROAD') {
            const count = board.filter(b => b.type === 'RAILROAD' && b.owner === tile.owner).length;
            rent = tile.rent[count - 1] || 25;
        } else if (tile.type === 'UTILITY') {
            const count = board.filter(b => b.type === 'UTILITY' && b.owner === tile.owner).length;
            const roll = dice[0] + dice[1];
            rent = roll * (count === 2 ? 10 : 4);
        }

        updateMoney(payerIdx, -rent);
        updateMoney(tile.owner!, rent);
        
        if (!players[payerIdx].isBot) {
            setModal({ type: 'MSG', data: `${lang==='ES'?'Renta pagada':'Paid rent'} $${rent} > ${players[tile.owner!].name}` });
        } else {
            // Auto close for bot
            setPhase('END');
        }
    };

    const updateMoney = (pIdx: number, amt: number) => {
        setPlayers(prev => prev.map((pl, i) => i === pIdx ? { ...pl, money: pl.money + amt } : pl));
    };

    const hasMonopoly = (ownerIdx: number, group: ColorGroup) => {
        if (group === 'NONE') return false;
        const groupTiles = board.filter(b => b.group === group);
        return groupTiles.every(b => b.owner === ownerIdx);
    };

    const drawCard = (type: SpaceType) => {
        const cards = [
            { msg: "Bank Error. Collect $200", val: 200 },
            { msg: "Doctor's Fee. Pay $50", val: -50 },
            { msg: "Stock Boom. Collect $100", val: 100 },
            { msg: "Cyber Attack. Pay $150", val: -150 }
        ];
        const c = cards[Math.floor(Math.random() * cards.length)];
        updateMoney(turn, c.val);
        setModal({ type: 'MSG', data: `${type}: ${c.msg}` });
    };

    const endTurn = () => {
        setModal(null);
        if (dice[0] === dice[1] && !players[turn].inJail) {
            setPhase('ROLL'); // Roll again
        } else {
            setTurn((turn + 1) % players.length);
            setPhase('ROLL');
        }
    };

    // --- RENDER HELPERS ---
    const getTileStyle = (id: number) => {
        let gridArea = '';
        if (id >= 0 && id <= 10) { // Bottom
            gridArea = `${11} / ${11 - id} / ${12} / ${12 - id}`;
        } else if (id >= 11 && id <= 19) { // Left
            gridArea = `${21 - id} / 1 / ${22 - id} / 2`;
        } else if (id >= 20 && id <= 30) { // Top
            gridArea = `1 / ${id - 19} / 2 / ${id - 18}`;
        } else if (id >= 31 && id <= 39) { // Right
            gridArea = `${id - 29} / 11 / ${id - 28} / 12`;
        }
        return { gridArea };
    };

    return (
        <div className="w-full h-full bg-gray-900 flex items-center justify-center overflow-hidden relative font-sans select-none">
            
            {/* BOARD CONTAINER */}
            <div className="relative aspect-square h-[95%] bg-black border-8 border-gray-800 shadow-2xl rounded-xl grid grid-cols-11 grid-rows-11 gap-0.5 p-1">
                
                {/* TILES */}
                {board.map(tile => (
                    <div 
                        key={tile.id} 
                        style={getTileStyle(tile.id)}
                        className={`relative border border-white/10 flex flex-col items-center justify-between text-[8px] md:text-[10px] text-center font-bold
                            ${tile.id === 0 ? 'bg-white/10' : 'bg-gray-900'}
                        `}
                    >
                        <div className="absolute top-1 right-1 text-[6px] text-gray-600">{tile.id}</div>

                        {/* Color Strip */}
                        {tile.group !== 'NONE' && (
                            <div className="w-full h-[20%] absolute top-0 left-0 border-b border-black/50" style={{ backgroundColor: COLOR_MAP[tile.group] }}></div>
                        )}
                        
                        {/* Content */}
                        <div className={`z-10 w-full h-full flex flex-col justify-center items-center pt-2 ${tile.group !== 'NONE' ? 'mt-4' : ''}`}>
                            <span>{lang === 'ES' ? tile.nameEs : tile.name}</span>
                            {tile.price > 0 && <span className="text-gray-400">${tile.price}</span>}
                            
                            {/* Owner Marker */}
                            {tile.owner !== undefined && (
                                <div className="w-full h-1 absolute bottom-0" style={{ backgroundColor: players[tile.owner].color }}></div>
                            )}
                        </div>

                        {/* Players on Tile */}
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="flex flex-wrap justify-center gap-1">
                                {players.map((p, i) => p.position === tile.id && (
                                    <div key={i} className="w-3 h-3 md:w-4 md:h-4 rounded-full border border-white shadow-[0_0_5px_white]" style={{ backgroundColor: p.color }}></div>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}

                {/* CENTER AREA */}
                <div className="col-start-2 col-end-11 row-start-2 row-end-11 bg-gray-900 flex flex-col relative p-4">
                    
                    {/* NEON LOGO */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-6xl md:text-8xl font-black text-white/5 -rotate-45 select-none pointer-events-none">
                        NEON POLY
                    </div>

                    {/* TURN INFO */}
                    <div className="flex justify-between items-start z-10">
                         <div className="bg-slate-800 p-4 rounded-xl border border-white/10 shadow-lg">
                             <h3 className="text-gray-400 text-xs uppercase tracking-widest">{lang==='ES'?'Turno':'Current Turn'}</h3>
                             <div className="text-2xl font-black" style={{ color: players[turn].color }}>{players[turn].name}</div>
                             <div className="text-white font-mono">${players[turn].money}</div>
                         </div>

                         {/* DICE */}
                         <div className="flex gap-4">
                             {dice.map((d, i) => (
                                 <div key={i} className={`w-16 h-16 bg-white rounded-xl flex items-center justify-center text-4xl text-black font-black shadow-[0_0_20px_white] transition-transform ${rolling ? 'animate-spin' : ''}`}>
                                     {d}
                                 </div>
                             ))}
                         </div>
                    </div>

                    {/* CONTROLS */}
                    <div className="mt-auto z-10 flex justify-center gap-4">
                        {!rolling && phase === 'ROLL' && !players[turn].isBot && (
                            <button onClick={rollDice} className="px-8 py-4 bg-green-500 hover:bg-green-400 text-black font-black text-xl rounded-xl shadow-[0_0_20px_rgba(34,197,94,0.5)] transition-all hover:scale-105">
                                {lang==='ES'?'LANZAR':'ROLL DICE'}
                            </button>
                        )}
                        {!rolling && phase === 'ROLL' && !players[turn].isBot && gems >= 10 && (
                             <button onClick={() => { setGems(g=>g-10); setDice([6,6]); handleMove(12); }} className="px-4 py-4 bg-purple-600 text-white font-bold text-xs rounded-xl hover:bg-purple-500 border border-white/20">
                                 HACK (10💎)
                             </button>
                        )}
                    </div>
                </div>
            </div>

            {/* MODALS */}
            {modal && (
                <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 animate-in zoom-in">
                    <div className="bg-slate-900 p-8 rounded-2xl border-2 border-white/20 shadow-2xl max-w-md w-full text-center">
                        {modal.type === 'BUY' && (
                            <>
                                <div className="h-2 w-full mb-4" style={{ backgroundColor: COLOR_MAP[modal.data.group] }}></div>
                                <h2 className="text-3xl font-black text-white mb-2">{lang==='ES'?modal.data.nameEs:modal.data.name}</h2>
                                <p className="text-gray-400 mb-6">Price: <span className="text-green-400 font-mono">${modal.data.price}</span></p>
                                <div className="grid grid-cols-2 gap-4">
                                    <button onClick={() => buyProperty(turn, modal.data.id)} className="py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-500">
                                        {lang==='ES'?'COMPRAR':'BUY'}
                                    </button>
                                    <button onClick={() => setPhase('END')} className="py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-500">
                                        {lang==='ES'?'PASAR':'PASS'}
                                    </button>
                                </div>
                            </>
                        )}
                        {modal.type === 'MSG' && (
                            <>
                                <h2 className="text-2xl font-bold text-white mb-6">{modal.data}</h2>
                                <button onClick={() => { setModal(null); setPhase('END'); }} className="px-8 py-2 bg-white text-black font-bold rounded-lg">OK</button>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* PHASE END BUTTON */}
            {phase === 'END' && !players[turn].isBot && !modal && (
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-50">
                    <button onClick={endTurn} className="px-10 py-4 bg-blue-600 text-white font-black rounded-full shadow-xl hover:scale-105 transition-transform animate-bounce">
                        {lang==='ES'?'TERMINAR':'END TURN'}
                    </button>
                </div>
            )}
        </div>
    );
};
