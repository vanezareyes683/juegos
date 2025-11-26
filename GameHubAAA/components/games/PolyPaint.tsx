
import React, { useState } from 'react';

// Simplified Model: List of polygons with color IDs
const MODEL = [
    { points: '400,100 450,200 350,200', colorId: 1, filled: false },
    { points: '350,200 450,200 400,300', colorId: 2, filled: false },
    { points: '350,200 400,300 300,300', colorId: 1, filled: false },
    { points: '450,200 500,300 400,300', colorId: 1, filled: false },
    { points: '300,300 400,300 350,400', colorId: 3, filled: false },
    { points: '400,300 500,300 450,400', colorId: 3, filled: false },
];

const PALETTE = [
    { id: 1, color: '#f472b6' },
    { id: 2, color: '#818cf8' },
    { id: 3, color: '#34d399' }
];

export const PolyPaint: React.FC = () => {
    const [polys, setPolys] = useState(MODEL);
    const [selectedColor, setSelectedColor] = useState(1);
    const [zoom, setZoom] = useState(1);

    const handleClick = (idx: number) => {
        const p = polys[idx];
        if (p.colorId === selectedColor) {
            const newPolys = [...polys];
            newPolys[idx].filled = true;
            setPolys(newPolys);
        }
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-100 text-slate-900">
            <div className="flex-1 overflow-auto flex items-center justify-center bg-slate-200 relative">
                <div style={{ transform: `scale(${zoom})`, transition: 'transform 0.2s' }}>
                    <svg width="800" height="600" viewBox="0 0 800 600">
                        {polys.map((p, i) => (
                            <g key={i} onClick={() => handleClick(i)} className="cursor-pointer hover:opacity-80">
                                <polygon 
                                    points={p.points} 
                                    fill={p.filled ? PALETTE.find(c => c.id === p.colorId)?.color : '#fff'} 
                                    stroke="#cbd5e1" 
                                    strokeWidth="1"
                                />
                                {!p.filled && (
                                    <text 
                                        x={p.points.split(' ')[0].split(',')[0]} // Rough center
                                        y={Number(p.points.split(' ')[0].split(',')[1]) + 20}
                                        fontSize="10"
                                        fill="#94a3b8"
                                        textAnchor="middle"
                                    >
                                        {p.colorId}
                                    </text>
                                )}
                            </g>
                        ))}
                    </svg>
                </div>
            </div>

            {/* Palette */}
            <div className="h-24 bg-white border-t flex items-center justify-center gap-4 p-4 shadow-lg">
                {PALETTE.map(c => (
                    <button 
                        key={c.id}
                        onClick={() => setSelectedColor(c.id)}
                        className={`w-12 h-12 rounded-full border-4 flex items-center justify-center font-bold text-white shadow-md transition-transform ${selectedColor === c.id ? 'scale-125 border-black' : 'border-transparent scale-100'}`}
                        style={{ backgroundColor: c.color }}
                    >
                        {c.id}
                    </button>
                ))}
                <div className="border-l pl-4 ml-4 flex flex-col gap-2">
                     <button onClick={() => setZoom(z => Math.min(3, z+0.5))} className="bg-gray-200 px-3 rounded font-bold">+</button>
                     <button onClick={() => setZoom(z => Math.max(0.5, z-0.5))} className="bg-gray-200 px-3 rounded font-bold">-</button>
                </div>
            </div>
        </div>
    );
};
