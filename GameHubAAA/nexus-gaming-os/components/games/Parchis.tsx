
import React, { useRef, useEffect, useState } from 'react';

// --- TYPES ---
type PlayerColor = 'RED' | 'GREEN' | 'YELLOW' | 'BLUE';
interface Token {
    id: number;
    pos: number; // -1: Home, 0-51: Track, 52-57: Final stretch
    state: 'HOME' | 'TRACK' | 'GOAL';
}
interface Player {
    id: number;
    color: PlayerColor;
    hex: string;
    tokens: Token[];
    isBot: boolean;
    finishedTokens: number;
}

const PLAYERS_CONFIG: Player[] = [
    { id: 0, color: 'RED', hex: '#ef4444', tokens: [0,1,2,3].map(i=>({id:i, pos:-1, state:'HOME'})), isBot: false, finishedTokens: 0 },
    { id: 1, color: 'GREEN', hex: '#22c55e', tokens: [0,1,2,3].map(i=>({id:i, pos:-1, state:'HOME'})), isBot: true, finishedTokens: 0 },
    { id: 2, color: 'YELLOW', hex: '#eab308', tokens: [0,1,2,3].map(i=>({id:i, pos:-1, state:'HOME'})), isBot: true, finishedTokens: 0 },
    { id: 3, color: 'BLUE', hex: '#3b82f6', tokens: [0,1,2,3].map(i=>({id:i, pos:-1, state:'HOME'})), isBot: true, finishedTokens: 0 },
];

const START_OFFSET = { RED: 0, GREEN: 13, YELLOW: 26, BLUE: 39 };

export const Parchis: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [players, setPlayers] = useState<Player[]>(PLAYERS_CONFIG);
    const [turn, setTurn] = useState(0);
    const [dice, setDice] = useState<number | null>(null);
    const [canRoll, setCanRoll] = useState(true);
    const [message, setMessage] = useState('Roll the dice!');
    const [coins, setCoins] = useState(500);

    const turnRef = useRef(0);

    const rollDice = () => {
        if (!canRoll) return;
        setCanRoll(false);
        
        let rolls = 0;
        const interval = setInterval(() => {
            setDice(Math.ceil(Math.random() * 6));
            rolls++;
            if (rolls > 10) {
                clearInterval(interval);
                const finalVal = Math.ceil(Math.random() * 6);
                setDice(finalVal);
                checkMoves(finalVal);
            }
        }, 50);
    };

    const checkMoves = (val: number) => {
        const p = players[turn];
        const movableTokens = p.tokens.filter(t => {
            if (t.state === 'HOME') return val === 6; 
            if (t.state === 'GOAL') return false;
            return true; 
        });

        if (movableTokens.length === 0) {
            setMessage(`No moves for ${p.color}`);
            setTimeout(nextTurn, 1500);
        } else if (p.isBot) {
            setTimeout(() => {
                const homeToken = movableTokens.find(t => t.state === 'HOME');
                if (homeToken) moveToken(turn, homeToken.id, val);
                else moveToken(turn, movableTokens[0].id, val);
            }, 1000);
        } else {
            setMessage("Select a token to move");
        }
    };

    const moveToken = (pIdx: number, tId: number, steps: number) => {
        setPlayers(prev => {
            const nextPlayers = JSON.parse(JSON.stringify(prev));
            const p = nextPlayers[pIdx];
            const t = p.tokens[tId];

            if (t.state === 'HOME') {
                t.state = 'TRACK';
                t.pos = START_OFFSET[p.color as keyof typeof START_OFFSET];
            } else {
                let newPos = t.pos + steps;
                if (newPos > 51) newPos -= 52;
                t.pos = newPos;
            }
            return nextPlayers;
        });

        if (steps === 6) {
            setMessage("Rolled a 6! Roll again.");
            setCanRoll(true); 
            if (players[turn].isBot) setTimeout(rollDice, 1000);
        } else {
            setTimeout(nextTurn, 1000);
        }
    };

    const nextTurn = () => {
        const next = (turnRef.current + 1) % 4;
        setTurn(next);
        turnRef.current = next;
        setDice(null);
        setCanRoll(true);
        setMessage(`${PLAYERS_CONFIG[next].color}'s Turn`);
        if (PLAYERS_CONFIG[next].isBot) setTimeout(rollDice, 1000);
    };

    const handleCanvasClick = (e: React.MouseEvent) => {
        if (players[turn].isBot || !dice || canRoll) return;
        const p = players[turn];
        const token = p.tokens.find(t => {
            if (t.state === 'HOME' && dice === 6) return true;
            if (t.state === 'TRACK') return true;
            return false;
        });
        if (token) moveToken(turn, token.id, dice);
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const CX = canvas.width / 2;
        const CY = canvas.height / 2;
        const CELL = 30;

        // Draw Board
        ctx.fillStyle = '#fff';
        ctx.fillRect(CX - 6*CELL, CY - 6*CELL, 12*CELL, 12*CELL);

        // Draw Home Bases
        const drawBase = (x: number, y: number, color: string) => {
            ctx.fillStyle = color;
            ctx.fillRect(x, y, 6*CELL, 6*CELL);
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(x + 3*CELL, y + 3*CELL, 2*CELL, 0, Math.PI*2); ctx.fill();
        };
        drawBase(CX - 9*CELL, CY - 9*CELL, '#ef4444'); 
        drawBase(CX + 3*CELL, CY - 9*CELL, '#22c55e'); 
        drawBase(CX - 9*CELL, CY + 3*CELL, '#3b82f6'); 
        drawBase(CX + 3*CELL, CY + 3*CELL, '#eab308'); 

        // Draw Grid
        ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
        ctx.strokeRect(CX - 1.5*CELL, CY - 9*CELL, 3*CELL, 6*CELL); // Top
        ctx.strokeRect(CX - 1.5*CELL, CY + 3*CELL, 3*CELL, 6*CELL); // Bottom
        ctx.strokeRect(CX - 9*CELL, CY - 1.5*CELL, 6*CELL, 3*CELL); // Left
        ctx.strokeRect(CX + 3*CELL, CY - 1.5*CELL, 6*CELL, 3*CELL); // Right
        
        // Numbers on Track (1-52)
        ctx.fillStyle = '#999';
        ctx.font = '8px Arial';
        ctx.textAlign = 'center';
        
        // Center
        ctx.beginPath(); ctx.moveTo(CX - 1.5*CELL, CY - 1.5*CELL); ctx.lineTo(CX + 1.5*CELL, CY - 1.5*CELL); ctx.lineTo(CX + 1.5*CELL, CY + 1.5*CELL); ctx.lineTo(CX - 1.5*CELL, CY + 1.5*CELL); ctx.closePath(); ctx.stroke();
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(CX-1.5*CELL, CY-1.5*CELL); ctx.lineTo(CX-1.5*CELL, CY+1.5*CELL); ctx.fill();
        ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(CX-1.5*CELL, CY-1.5*CELL); ctx.lineTo(CX+1.5*CELL, CY-1.5*CELL); ctx.fill();
        ctx.fillStyle = '#eab308'; ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(CX+1.5*CELL, CY-1.5*CELL); ctx.lineTo(CX+1.5*CELL, CY+1.5*CELL); ctx.fill();
        ctx.fillStyle = '#3b82f6'; ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(CX-1.5*CELL, CY+1.5*CELL); ctx.lineTo(CX+1.5*CELL, CY+1.5*CELL); ctx.fill();

        // Tokens
        players.forEach(p => {
            p.tokens.forEach((t, i) => {
                let tx = 0, ty = 0;
                if (t.state === 'HOME') {
                    const bx = p.color === 'RED' ? CX - 9*CELL : p.color === 'GREEN' ? CX + 3*CELL : p.color === 'BLUE' ? CX - 9*CELL : CX + 3*CELL;
                    const by = p.color === 'RED' ? CY - 9*CELL : p.color === 'GREEN' ? CY - 9*CELL : p.color === 'BLUE' ? CY + 3*CELL : CY + 3*CELL;
                    tx = bx + 1.5*CELL + (i%2)*3*CELL;
                    ty = by + 1.5*CELL + (Math.floor(i/2))*3*CELL;
                } else {
                    const angle = (t.pos / 52) * Math.PI * 2;
                    tx = CX + Math.cos(angle) * 6*CELL;
                    ty = CY + Math.sin(angle) * 6*CELL;
                }

                ctx.fillStyle = p.hex;
                ctx.shadowColor = p.hex;
                ctx.shadowBlur = 10;
                ctx.beginPath(); ctx.arc(tx, ty, 10, 0, Math.PI*2); ctx.fill();
                ctx.shadowBlur = 0;
                ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
            });
        });

    }, [players, turn]);

    return (
        <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center relative">
            <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
                <h1 className="text-4xl font-black text-white italic drop-shadow-lg">NEON LUDO</h1>
                <div className="bg-black/50 p-2 rounded border border-white/10">
                    <div className="text-yellow-400 font-bold">{coins} 🪙</div>
                </div>
            </div>

            <canvas 
                ref={canvasRef} 
                width={600} 
                height={600} 
                onClick={handleCanvasClick}
                className="bg-black rounded-full border-8 border-slate-800 shadow-2xl max-w-full max-h-full"
            />

            <div className="absolute bottom-10 flex flex-col items-center gap-4 z-10">
                <div className="bg-black/60 px-6 py-2 rounded-full border border-white/20 text-xl text-white font-bold backdrop-blur-md">
                    {message}
                </div>
                
                <div 
                    className={`w-24 h-24 bg-white rounded-xl flex items-center justify-center text-6xl font-black shadow-lg transition-transform cursor-pointer ${canRoll ? 'hover:scale-105 active:scale-95' : 'opacity-50'}`}
                    onClick={!players[turn].isBot ? rollDice : undefined}
                >
                    {dice || '?'}
                </div>
            </div>
        </div>
    );
};
