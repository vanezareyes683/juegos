
import React, { useState } from 'react';

interface Item { id: number; type: string; emoji: string; x: number; y: number; rot: number; scale: number; }

const CATALOG = [
    { type: 'Chair', emoji: '🪑' },
    { type: 'Bed', emoji: '🛏️' },
    { type: 'Lamp', emoji: '🛋️' },
    { type: 'Plant', emoji: '🪴' },
    { type: 'TV', emoji: '📺' },
    { type: 'Rug', emoji: '🧶' },
];

export const ZenHome: React.FC = () => {
    const [items, setItems] = useState<Item[]>([]);
    const [dragId, setDragId] = useState<number | null>(null);

    const addItem = (type: string, emoji: string) => {
        setItems(prev => [...prev, {
            id: Date.now(), type, emoji, x: 300, y: 300, rot: 0, scale: 1
        }]);
    };

    const handleMove = (e: React.MouseEvent) => {
        if (dragId) {
            const rect = e.currentTarget.getBoundingClientRect();
            setItems(prev => prev.map(i => i.id === dragId ? { ...i, x: e.clientX - rect.left, y: e.clientY - rect.top } : i));
        }
    };

    const rotateItem = (id: number) => {
        setItems(prev => prev.map(i => i.id === id ? { ...i, rot: (i.rot + 45) % 360 } : i));
    };

    return (
        <div className="w-full h-full flex bg-stone-100 text-stone-800">
            <div className="w-64 bg-white border-r p-4 flex flex-col gap-2 shadow-lg z-10">
                <h2 className="font-bold mb-4">CATALOG</h2>
                {CATALOG.map(c => (
                    <button key={c.type} onClick={() => addItem(c.type, c.emoji)} className="flex items-center gap-4 p-3 rounded hover:bg-stone-100 border border-stone-200">
                        <span className="text-2xl">{c.emoji}</span>
                        <span>{c.type}</span>
                    </button>
                ))}
                <button onClick={() => setItems([])} className="mt-auto bg-red-500 text-white py-2 rounded">CLEAR ROOM</button>
            </div>

            <div className="flex-1 relative bg-[url('https://www.transparenttextures.com/patterns/wood-pattern.png')] overflow-hidden" onMouseMove={handleMove} onMouseUp={() => setDragId(null)}>
                {/* Room Base */}
                <div className="absolute inset-10 border-4 border-stone-400 bg-white/80 shadow-inner">
                    {items.map(item => (
                        <div 
                            key={item.id}
                            onMouseDown={() => setDragId(item.id)}
                            onDoubleClick={() => rotateItem(item.id)}
                            className="absolute text-6xl cursor-grab active:cursor-grabbing select-none transition-transform"
                            style={{ 
                                left: item.x, top: item.y, 
                                transform: `translate(-50%, -50%) rotate(${item.rot}deg) scale(${item.scale})`
                            }}
                        >
                            {item.emoji}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
