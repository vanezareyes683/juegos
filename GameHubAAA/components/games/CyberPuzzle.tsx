
import React, { useState, useRef } from 'react';

interface Piece { id: number; x: number; y: number; targetX: number; targetY: number; imgX: number; imgY: number; locked: boolean; }

export const CyberPuzzle: React.FC = () => {
    const [pieces, setPieces] = useState<Piece[]>(() => {
        const p = [];
        for(let r=0; r<4; r++) {
            for(let c=0; c<6; c++) {
                p.push({
                    id: r*6+c,
                    x: Math.random() * 600, y: Math.random() * 400,
                    targetX: 100 + c*100, targetY: 50 + r*100,
                    imgX: c*100, imgY: r*100,
                    locked: false
                });
            }
        }
        return p;
    });
    const [dragId, setDragId] = useState<number | null>(null);

    const handleDown = (id: number) => {
        if (!pieces.find(p => p.id === id)?.locked) setDragId(id);
    };

    const handleMove = (e: React.MouseEvent) => {
        if (dragId === null) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setPieces(prev => prev.map(p => {
            if (p.id === dragId) {
                return { ...p, x: e.clientX - rect.left - 50, y: e.clientY - rect.top - 50 };
            }
            return p;
        }));
    };

    const handleUp = () => {
        if (dragId !== null) {
            // Snap logic
            setPieces(prev => prev.map(p => {
                if (p.id === dragId) {
                    const dist = Math.hypot(p.x - p.targetX, p.y - p.targetY);
                    if (dist < 30) return { ...p, x: p.targetX, y: p.targetY, locked: true };
                }
                return p;
            }));
            setDragId(null);
        }
    };

    return (
        <div className="w-full h-full bg-slate-800 flex flex-col items-center justify-center" onMouseMove={handleMove} onMouseUp={handleUp}>
            <div className="relative w-[800px] h-[600px] bg-slate-900 border-4 border-slate-700 overflow-hidden">
                {/* Ghost Image */}
                <div className="absolute top-[50px] left-[100px] w-[600px] h-[400px] opacity-10 bg-[url('https://picsum.photos/id/237/600/400')]"></div>

                {pieces.map(p => (
                    <div 
                        key={p.id}
                        onMouseDown={() => handleDown(p.id)}
                        className={`absolute w-[100px] h-[100px] cursor-pointer shadow-xl ${p.locked ? 'z-0' : 'z-10'}`}
                        style={{ 
                            left: p.x, top: p.y,
                            backgroundImage: 'url(https://picsum.photos/id/237/600/400)',
                            backgroundPosition: `-${p.imgX}px -${p.imgY}px`,
                            boxShadow: p.locked ? 'none' : '0 0 10px rgba(0,0,0,0.5)'
                        }}
                    >
                        {!p.locked && <div className="absolute inset-0 border border-white/20"></div>}
                    </div>
                ))}
            </div>
        </div>
    );
};
