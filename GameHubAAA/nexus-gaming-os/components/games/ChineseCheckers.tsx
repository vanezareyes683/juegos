
import React, { useState, useEffect, useRef } from 'react';

// HEX GRID LOGIC
// We use axial coordinates (q, r). 
// Board generation: Star shape.

interface Hex { q: number; r: number; color: string | null; type: 'BOARD' | 'HOME_1' | 'HOME_2' }
interface Point { x: number; y: number }

const HEX_SIZE = 18;

export const ChineseCheckers: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [board, setBoard] = useState<Hex[]>([]);
    const [turn, setTurn] = useState<'P1' | 'P2'>('P1'); // P1 (Bottom/Green), P2 (Top/Red)
    const [selected, setSelected] = useState<Hex | null>(null);
    const [validMoves, setValidMoves] = useState<Hex[]>([]);

    useEffect(() => {
        initBoard();
    }, []);

    const initBoard = () => {
        const hexes: Hex[] = [];
        // Generate Star (Triangle logic)
        // Center (0,0) radius 4
        for (let q = -4; q <= 4; q++) {
            for (let r = -4; r <= 4; r++) {
                const s = -q-r;
                if (Math.abs(q) <= 4 && Math.abs(r) <= 4 && Math.abs(s) <= 4) {
                     // Logic for standard 6-point star holes
                     // This simply makes a big hex, need to cut corners for star
                     // Or simpler: Just hardcode ranges if standard board is tricky
                     // Standard board: Center hex radius 4. + 6 triangles of height 4.
                     // Let's use a simple "diamond" playable area for 2 players (classic Chinese Checkers 1v1 variant is often just diamond or hourglass)
                     // Actually let's try standard star logic:
                     // Valid if (q,r,s) logic matches star
                }
            }
        }
        
        // Simplified "Diamond" board for 1v1 reliability in code generation
        // 10x10 rhombus logic
        for (let r = 0; r < 10; r++) {
            for (let q = 0; q < 10; q++) {
                let color = null;
                let type: Hex['type'] = 'BOARD';
                
                // P2 Home (Top Left)
                if (q + r < 4) { color = '#ef4444'; type = 'HOME_2'; }
                // P1 Home (Bottom Right)
                if (q + r > 14) { color = '#22c55e'; type = 'HOME_1'; }

                hexes.push({ q, r, color, type });
            }
        }
        setBoard(hexes);
    };

    const hexToPixel = (h: Hex): Point => {
        const x = HEX_SIZE * (3/2 * h.q);
        const y = HEX_SIZE * (Math.sqrt(3)/2 * h.q  +  Math.sqrt(3) * h.r);
        return { x: x + 400, y: y + 100 }; // Center offset
    };

    // Draw Loop
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw Connections (Lines)
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        board.forEach(h1 => {
            const p1 = hexToPixel(h1);
            board.forEach(h2 => {
                // Check adjacency
                const dq = h1.q - h2.q;
                const dr = h1.r - h2.r;
                if ((Math.abs(dq) === 1 && dr === 0) || (Math.abs(dr) === 1 && dq === 0) || (dq === -dr && Math.abs(dq) === 1)) {
                    const p2 = hexToPixel(h2);
                    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
                }
            });
        });

        // Draw Holes/Pieces
        board.forEach(h => {
            const p = hexToPixel(h);
            
            // Hole
            ctx.fillStyle = '#1f2937';
            ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI*2); ctx.fill();
            
            // Highlight valid move
            if (validMoves.includes(h)) {
                ctx.fillStyle = 'rgba(255, 255, 0, 0.3)';
                ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, Math.PI*2); ctx.fill();
            }

            // Piece
            if (h.color) {
                ctx.fillStyle = h.color;
                if (selected === h) {
                    ctx.shadowColor = '#fff'; ctx.shadowBlur = 10;
                    ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, Math.PI*2); ctx.fill();
                    ctx.shadowBlur = 0;
                } else {
                    ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI*2); ctx.fill();
                }
            }
        });
    }, [board, selected, validMoves]);

    const handleClick = (e: React.MouseEvent) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        // Find Hex
        const clickedHex = board.find(h => {
            const p = hexToPixel(h);
            return Math.hypot(p.x - mx, p.y - my) < 15;
        });

        if (!clickedHex) return;

        // Move
        if (validMoves.includes(clickedHex)) {
            if (!selected) return;
            const newBoard = [...board];
            const source = newBoard.find(h => h.q === selected.q && h.r === selected.r)!;
            const target = newBoard.find(h => h.q === clickedHex.q && h.r === clickedHex.r)!;
            
            target.color = source.color;
            source.color = null;
            
            setBoard(newBoard);
            setTurn(turn === 'P1' ? 'P2' : 'P1');
            setSelected(null);
            setValidMoves([]);
            return;
        }

        // Select
        if (clickedHex.color) {
            const isMyPiece = (turn === 'P1' && clickedHex.color === '#22c55e') || (turn === 'P2' && clickedHex.color === '#ef4444');
            if (isMyPiece) {
                setSelected(clickedHex);
                calculateMoves(clickedHex);
            }
        }
    };

    const calculateMoves = (start: Hex) => {
        const moves: Hex[] = [];
        // Neighbors (Step)
        // Jump (Hop)
        const dirs = [[1,0], [-1,0], [0,1], [0,-1], [1,-1], [-1,1]];
        
        // Step
        dirs.forEach(([dq, dr]) => {
            const t = board.find(h => h.q === start.q + dq && h.r === start.r + dr);
            if (t && !t.color) moves.push(t);
            else if (t && t.color) {
                // Jump check
                const j = board.find(h => h.q === start.q + dq*2 && h.r === start.r + dr*2);
                if (j && !j.color) moves.push(j);
            }
        });

        setValidMoves(moves);
    };

    return (
        <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center">
             <div className="absolute top-4 left-4 bg-white/10 p-4 rounded-xl">
                 <h1 className="text-2xl font-bold text-yellow-400">STAR TACTICS</h1>
                 <p className="text-gray-400">Turn: {turn === 'P1' ? 'GREEN' : 'RED'}</p>
             </div>
             <canvas 
                ref={canvasRef} 
                width={800} 
                height={600} 
                onClick={handleClick}
                className="bg-black rounded-xl shadow-2xl border border-slate-700 cursor-pointer"
             />
        </div>
    );
};
