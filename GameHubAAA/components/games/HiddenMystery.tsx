
import React, { useState, useEffect, useRef } from 'react';

interface Item {
    id: string;
    name: string;
    x: number; // coordinate on original image size
    y: number;
    scale: number;
    rot: number;
    found: boolean;
    icon: string;
    color: string;
}

interface Level {
    id: number;
    name: string;
    bg: string;
    items: Item[]; // Items to generate
    width: number;
    height: number;
    timeLimit: number;
}

// We simulate complex scenes using detailed background patterns and programmatically placing small items
// In a real app, this would be specific artist-drawn scenes
const LEVELS: Level[] = [
    {
        id: 1, name: "The Detective's Desk", width: 1200, height: 800, timeLimit: 120,
        bg: "https://picsum.photos/id/201/1200/800", // Grayscale/dimmed techy desk
        items: [
            { id: 'key', name: 'Gold Key', x: 200, y: 300, scale: 0.8, rot: 45, found: false, icon: '🔑', color: '#ffd700' },
            { id: 'gun', name: 'Pistol', x: 800, y: 600, scale: 1.2, rot: 10, found: false, icon: '🔫', color: '#555' },
            { id: 'doc', name: 'Secret File', x: 500, y: 400, scale: 1.0, rot: -20, found: false, icon: '📄', color: '#fff' },
            { id: 'glass', name: 'Whiskey', x: 100, y: 700, scale: 1.0, rot: 0, found: false, icon: '🥃', color: '#d2691e' },
            { id: 'bug', name: 'Wiretap', x: 900, y: 200, scale: 0.5, rot: 90, found: false, icon: '🐞', color: '#f00' }
        ]
    },
    {
        id: 2, name: "Midnight Docks", width: 1200, height: 800, timeLimit: 100,
        bg: "https://picsum.photos/id/230/1200/800",
        items: [
            { id: 'anchor', name: 'Anchor', x: 300, y: 500, scale: 1.5, rot: 180, found: false, icon: '⚓', color: '#444' },
            { id: 'fish', name: 'Rare Fish', x: 1000, y: 700, scale: 0.8, rot: 30, found: false, icon: '🐠', color: '#0ff' },
            { id: 'box', name: 'Smuggled Crate', x: 600, y: 300, scale: 1.2, rot: 0, found: false, icon: '📦', color: '#8b4513' },
            { id: 'knife', name: 'Switchblade', x: 200, y: 600, scale: 0.6, rot: -45, found: false, icon: '🗡️', color: '#ccc' }
        ]
    }
];

export const HiddenMystery: React.FC = () => {
    const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'WIN' | 'LOSE'>('MENU');
    const [currentLevelIdx, setCurrentLevelIdx] = useState(0);
    const [items, setItems] = useState<Item[]>([]);
    const [timeLeft, setTimeLeft] = useState(0);
    const [hints, setHints] = useState(3);
    const [energy, setEnergy] = useState(20);
    const [coins, setCoins] = useState(100);
    
    // Viewport State
    const [scale, setScale] = useState(1); // Zoom
    const [offset, setOffset] = useState({ x: 0, y: 0 }); // Pan
    const [dragging, setDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // --- LOGIC ---
    useEffect(() => {
        let interval: any;
        if (gameState === 'PLAYING' && timeLeft > 0) {
            interval = setInterval(() => {
                setTimeLeft(t => {
                    if (t <= 1) { setGameState('LOSE'); return 0; }
                    return t - 1;
                });
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [gameState, timeLeft]);

    const startLevel = (idx: number) => {
        if (energy < 5) { alert("Not enough energy!"); return; }
        setEnergy(e => e - 5);
        setCurrentLevelIdx(idx);
        setItems(JSON.parse(JSON.stringify(LEVELS[idx].items))); // Deep copy
        setTimeLeft(LEVELS[idx].timeLimit);
        setScale(1);
        setOffset({ x: 0, y: 0 });
        setGameState('PLAYING');
    };

    const handleInteraction = (type: 'DOWN' | 'MOVE' | 'UP', clientX: number, clientY: number) => {
        if (gameState !== 'PLAYING') return;
        if (!containerRef.current) return;

        const rect = containerRef.current.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        if (type === 'DOWN') {
            setDragging(true);
            setDragStart({ x: x - offset.x, y: y - offset.y });
        } else if (type === 'MOVE') {
            if (dragging) {
                let newX = x - dragStart.x;
                let newY = y - dragStart.y;
                
                // Clamp Pan
                // Max offset left is 0. Max offset right is (ImageWidth * scale) - ContainerWidth
                // Actually, usually we allow negative offset to move image left
                const lvl = LEVELS[currentLevelIdx];
                const minX = containerRef.current.clientWidth - (lvl.width * scale);
                const minY = containerRef.current.clientHeight - (lvl.height * scale);
                
                // Allow panning if zoomed in
                if (minX < 0) newX = Math.min(0, Math.max(minX, newX));
                else newX = 0; // Center? Or just lock to 0
                
                if (minY < 0) newY = Math.min(0, Math.max(minY, newY));
                else newY = 0;

                setOffset({ x: newX, y: newY });
            }
        } else if (type === 'UP') {
            // Check Click (if didn't drag much)
            if (dragging) {
                const dist = Math.hypot((x - dragStart.x) - offset.x, (y - dragStart.y) - offset.y); // Logic flaw in drag detection check? 
                // Simpler: store start click pos. If current pos close to start click pos on UP, it's a click.
                // Re-implement logic simply:
                // On down, store start XY. On up, check dist.
            }
            setDragging(false);
        }
    };

    // Separate Click Handler because Drag logic makes 'UP' complex
    const handleClick = (e: React.MouseEvent) => {
        if (gameState !== 'PLAYING') return;
        // If we dragged, ignore click
        // We'll implement a "Click" logic inside mouseUp if movement was small
    };
    
    const handlePointerDown = (e: React.PointerEvent) => {
        if (gameState !== 'PLAYING') return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        setDragStart({ x: e.clientX, y: e.clientY });
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        if (gameState !== 'PLAYING' || !dragging) return;
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;
        
        setOffset(prev => {
            const lvl = LEVELS[currentLevelIdx];
            const contW = containerRef.current?.clientWidth || 800;
            const contH = containerRef.current?.clientHeight || 600;
            const maxX = 0;
            const minX = Math.min(0, contW - (lvl.width * scale));
            const maxY = 0;
            const minY = Math.min(0, contH - (lvl.height * scale));

            return {
                x: Math.min(maxX, Math.max(minX, prev.x + dx)),
                y: Math.min(maxY, Math.max(minY, prev.y + dy))
            };
        });
        setDragStart({ x: e.clientX, y: e.clientY });
    };

    const handlePointerUp = (e: React.PointerEvent) => {
        if (!dragging) return;
        setDragging(false);
        // Check for click vs drag
        // If minimal movement, treat as click
        // Ideally we store total movement distance.
        // For now, let's use a separate click handler on the Items themselves which is easier.
    };

    const onItemClick = (e: React.MouseEvent, itemId: string) => {
        e.stopPropagation(); // Prevent drag start
        if (gameState !== 'PLAYING') return;
        
        const item = items.find(i => i.id === itemId);
        if (item && !item.found) {
            // Found it!
            const newItems = items.map(i => i.id === itemId ? { ...i, found: true } : i);
            setItems(newItems);
            
            // FX
            // We could spawn particle here
            
            // Win Check
            if (newItems.every(i => i.found)) {
                setGameState('WIN');
                setCoins(c => c + 50);
            }
        }
    };

    const useHint = () => {
        if (hints > 0 && gameState === 'PLAYING') {
            setHints(h => h - 1);
            // Find first unfound item
            const target = items.find(i => !i.found);
            if (target) {
                // Pan to it
                const lvl = LEVELS[currentLevelIdx];
                const contW = containerRef.current?.clientWidth || 800;
                const contH = containerRef.current?.clientHeight || 600;
                
                const targetX = -(target.x * scale) + contW/2;
                const targetY = -(target.y * scale) + contH/2;
                
                // Clamp
                const minX = Math.min(0, contW - (lvl.width * scale));
                const minY = Math.min(0, contH - (lvl.height * scale));
                
                setOffset({
                    x: Math.min(0, Math.max(minX, targetX)),
                    y: Math.min(0, Math.max(minY, targetY))
                });

                // Flash effect (can be done via CSS on the item)
                const el = document.getElementById(`item-${target.id}`);
                if (el) {
                    el.classList.add('animate-ping');
                    setTimeout(() => el.classList.remove('animate-ping'), 2000);
                }
            }
        }
    };

    const zoom = (delta: number) => {
        setScale(s => Math.max(1, Math.min(3, s + delta)));
    };

    return (
        <div className="w-full h-full flex flex-col bg-stone-900 text-amber-50 font-serif relative overflow-hidden">
            {/* HEADER */}
            <div className="h-16 bg-stone-950 border-b border-amber-700/30 flex items-center justify-between px-6 z-20 shadow-lg">
                <div className="flex gap-6">
                    <div className="flex flex-col">
                        <span className="text-xs text-amber-500 font-bold tracking-widest">CASE FILE</span>
                        <span className="text-xl font-black">{gameState === 'PLAYING' ? LEVELS[currentLevelIdx].name : 'ARCHIVES'}</span>
                    </div>
                    {gameState === 'PLAYING' && (
                        <div className="flex items-center gap-2 bg-black/40 px-4 rounded border border-white/10">
                            <span>⏳</span>
                            <span className={`text-xl font-mono ${timeLeft < 30 ? 'text-red-500 animate-pulse' : 'text-white'}`}>{timeLeft}s</span>
                        </div>
                    )}
                </div>
                
                <div className="flex gap-4">
                    <div className="flex flex-col items-end">
                        <span className="text-xs text-amber-500">ENERGY</span>
                        <span className="font-mono font-bold">⚡ {energy}</span>
                    </div>
                    <div className="flex flex-col items-end">
                        <span className="text-xs text-amber-500">FUNDS</span>
                        <span className="font-mono font-bold">🪙 {coins}</span>
                    </div>
                </div>
            </div>

            {/* GAME AREA */}
            <div className="flex-1 relative overflow-hidden cursor-move" ref={containerRef} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp}>
                {gameState === 'PLAYING' && (
                    <div 
                        className="absolute transition-transform duration-100 ease-out origin-top-left"
                        style={{ 
                            width: LEVELS[currentLevelIdx].width, 
                            height: LEVELS[currentLevelIdx].height,
                            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` 
                        }}
                    >
                        {/* Background Image */}
                        <img 
                            src={LEVELS[currentLevelIdx].bg} 
                            className="w-full h-full object-cover opacity-60 grayscale hover:grayscale-0 transition-all duration-[5s]" 
                            draggable={false}
                        />
                        
                        {/* Items */}
                        {items.map(item => (
                            !item.found && (
                                <div
                                    key={item.id}
                                    id={`item-${item.id}`}
                                    onPointerDown={(e) => onItemClick(e, item.id)}
                                    className="absolute flex items-center justify-center hover:scale-125 transition-transform cursor-pointer"
                                    style={{
                                        left: item.x - 20, top: item.y - 20,
                                        width: 40, height: 40,
                                        transform: `rotate(${item.rot}deg) scale(${item.scale})`,
                                        opacity: 0.8,
                                        filter: 'sepia(1) drop-shadow(0 0 5px rgba(0,0,0,0.8))'
                                    }}
                                >
                                    <span style={{ fontSize: '30px', color: item.color }}>{item.icon}</span>
                                </div>
                            )
                        ))}
                    </div>
                )}
                
                {gameState === 'MENU' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[url('https://www.transparenttextures.com/patterns/dark-wood.png')] z-10">
                        <h1 className="text-6xl font-black text-amber-100 mb-8 tracking-tighter drop-shadow-lg italic">NOIR FILES</h1>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {LEVELS.map((lvl, i) => (
                                <button 
                                    key={lvl.id}
                                    onClick={() => startLevel(i)}
                                    className="w-64 h-32 bg-stone-800 border-2 border-amber-900 rounded-lg shadow-2xl flex flex-col items-center justify-center hover:bg-stone-700 hover:scale-105 transition-all group"
                                >
                                    <span className="text-amber-500 font-bold uppercase tracking-widest text-xs mb-2">CASE #{lvl.id}</span>
                                    <span className="text-xl font-bold text-white group-hover:text-amber-200">{lvl.name}</span>
                                    <span className="text-xs text-stone-500 mt-2">Cost: 5 ⚡</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {gameState === 'WIN' && (
                    <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-30 animate-in zoom-in">
                        <h2 className="text-5xl font-black text-green-500 mb-4">CASE CLOSED</h2>
                        <p className="text-xl text-white mb-8">Excellent work, Detective.</p>
                        <div className="flex gap-4">
                            <div className="bg-stone-800 p-4 rounded border border-green-600 text-center">
                                <div className="text-xs text-gray-400">REWARD</div>
                                <div className="text-2xl font-bold text-yellow-500">50 🪙</div>
                            </div>
                        </div>
                        <button onClick={() => setGameState('MENU')} className="mt-8 px-8 py-3 bg-amber-700 text-white font-bold rounded hover:bg-amber-600">NEXT CASE</button>
                    </div>
                )}
                
                {gameState === 'LOSE' && (
                    <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-30">
                        <h2 className="text-5xl font-black text-red-600 mb-4">COLD CASE</h2>
                        <p className="text-xl text-white mb-8">The trail went cold.</p>
                        <button onClick={() => setGameState('MENU')} className="px-8 py-3 bg-white text-black font-bold rounded">RETURN TO HQ</button>
                    </div>
                )}
            </div>

            {/* BOTTOM TOOLBAR (HUD) */}
            {gameState === 'PLAYING' && (
                <div className="h-24 bg-stone-950 border-t border-amber-900/50 flex items-center px-8 z-20 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
                    {/* Item List */}
                    <div className="flex-1 flex gap-4 overflow-x-auto">
                        {items.map(item => (
                            <div key={item.id} className={`flex flex-col items-center justify-center w-16 h-16 rounded bg-stone-800 border ${item.found ? 'border-green-600 opacity-30' : 'border-stone-600'} transition-all`}>
                                <span className="text-2xl grayscale">{item.icon}</span>
                                <span className="text-[8px] uppercase font-bold mt-1 text-stone-400">{item.name}</span>
                                {item.found && <span className="absolute text-green-500 font-black text-xl">✓</span>}
                            </div>
                        ))}
                    </div>
                    
                    {/* Tools */}
                    <div className="flex items-center gap-4 border-l border-stone-700 pl-6 ml-4">
                         <div className="flex flex-col gap-1">
                             <button onClick={() => zoom(0.5)} className="w-8 h-8 bg-stone-700 rounded text-white font-bold hover:bg-stone-600">+</button>
                             <button onClick={() => zoom(-0.5)} className="w-8 h-8 bg-stone-700 rounded text-white font-bold hover:bg-stone-600">-</button>
                         </div>
                         <button 
                            onClick={useHint}
                            disabled={hints <= 0}
                            className={`w-16 h-16 rounded-full border-4 flex flex-col items-center justify-center shadow-lg transition-all active:scale-95
                                ${hints > 0 ? 'bg-amber-600 border-amber-400 hover:bg-amber-500' : 'bg-stone-800 border-stone-600 grayscale'}
                            `}
                         >
                             <span className="text-2xl">🔍</span>
                             <span className="text-[10px] font-black">{hints} LEFT</span>
                         </button>
                    </div>
                </div>
            )}
        </div>
    );
};
