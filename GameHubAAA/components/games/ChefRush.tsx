
import React, { useState, useEffect, useRef } from 'react';

// --- DATA ---
const RECIPES: Record<string, { ingredients: string[], price: number }> = {
    'Classic Burger': { ingredients: ['🍞', 'Cooked Meat', '🥬', '🍞'], price: 120 },
    'Cheese Burger': { ingredients: ['🍞', 'Cooked Meat', '🧀', '🍞'], price: 150 },
    'Steak Plate': { ingredients: ['Cooked Meat', '🥬'], price: 200 },
    'Veggie Sub': { ingredients: ['🍞', '🥬', '🍅', '🧀', '🍞'], price: 100 }
};

interface Order {
    id: number;
    name: string;
    timeLeft: number;
    maxTime: number;
}

interface StoveSlot {
    id: number;
    item: string | null;
    progress: number; // 0 to 100
    state: 'RAW' | 'COOKING' | 'COOKED' | 'BURNED';
}

export const ChefRush: React.FC = () => {
    const [orders, setOrders] = useState<Order[]>([]);
    const [score, setScore] = useState(0);
    const [money, setMoney] = useState(0);
    const [plate, setPlate] = useState<string[]>([]);
    const [stoves, setStoves] = useState<StoveSlot[]>([
        { id: 1, item: null, progress: 0, state: 'RAW' },
        { id: 2, item: null, progress: 0, state: 'RAW' },
        { id: 3, item: null, progress: 0, state: 'RAW' }
    ]);
    const [gameOver, setGameOver] = useState(false);

    // --- GAME LOOP ---
    useEffect(() => {
        if (gameOver) return;
        
        const interval = setInterval(() => {
            // 1. Spawn Orders
            if (Math.random() > 0.65 && orders.length < 5) {
                const names = Object.keys(RECIPES);
                const name = names[Math.floor(Math.random() * names.length)];
                setOrders(prev => [...prev, {
                    id: Date.now() + Math.random(),
                    name,
                    timeLeft: 30,
                    maxTime: 30
                }]);
            }

            // 2. Decay Orders
            setOrders(prev => {
                const next = prev.map(o => ({ ...o, timeLeft: o.timeLeft - 1 }));
                if (next.some(o => o.timeLeft <= 0)) {
                    setGameOver(true); // Game over if patience runs out
                }
                return next.filter(o => o.timeLeft > 0);
            });

            // 3. Cook Food
            setStoves(prev => prev.map(stove => {
                if (stove.item && stove.state !== 'BURNED') {
                    let newProgress = stove.progress + 20; // Cooking speed
                    let newState: StoveSlot['state'] = stove.state;
                    
                    if (newProgress >= 100 && stove.state === 'COOKING') {
                        newState = 'COOKED';
                        newProgress = 0; // Reset for burning phase
                    } else if (newProgress >= 100 && stove.state === 'COOKED') {
                        newState = 'BURNED';
                        newProgress = 100;
                    } else if (stove.state === 'RAW') {
                        newState = 'COOKING';
                    }

                    return { ...stove, progress: newProgress, state: newState };
                }
                return stove;
            }));

        }, 1000);
        return () => clearInterval(interval);
    }, [orders.length, gameOver]);

    // --- ACTIONS ---

    const handleIngredientClick = (ing: string) => {
        if (ing === '🥩') {
            // Meat goes to stove first
            const emptySlot = stoves.find(s => s.item === null);
            if (emptySlot) {
                setStoves(prev => prev.map(s => s.id === emptySlot.id ? { ...s, item: 'Meat', state: 'RAW', progress: 0 } : s));
            } else {
                // Feedback: No stove space
            }
        } else {
            // Others go to plate
            setPlate(prev => [...prev, ing]);
        }
    };

    const handleStoveClick = (id: number) => {
        const stove = stoves.find(s => s.id === id);
        if (!stove || !stove.item) return;

        if (stove.state === 'COOKED') {
            setPlate(prev => [...prev, 'Cooked Meat']);
            setStoves(prev => prev.map(s => s.id === id ? { ...s, item: null, progress: 0, state: 'RAW' } : s));
        } else if (stove.state === 'BURNED') {
            // Trash it
            setStoves(prev => prev.map(s => s.id === id ? { ...s, item: null, progress: 0, state: 'RAW' } : s));
        }
    };

    const trashPlate = () => setPlate([]);

    const serveOrder = (orderId: number) => {
        const order = orders.find(o => o.id === orderId);
        if (!order) return;

        const targetIngredients = RECIPES[order.name].ingredients;
        
        // Check strict equality of array
        if (JSON.stringify(plate) === JSON.stringify(targetIngredients)) {
            // Success
            setMoney(m => m + RECIPES[order.name].price);
            setScore(s => s + 1);
            setOrders(prev => prev.filter(o => o.id !== orderId));
            setPlate([]);
        } else {
            // Failure penalty
            setScore(s => Math.max(0, s - 5));
            trashPlate();
            // Visual shake effect could go here
        }
    };

    // --- RENDER HELPERS ---
    const getStoveColor = (state: string) => {
        switch (state) {
            case 'RAW': return 'bg-pink-300';
            case 'COOKING': return 'bg-orange-400 animate-pulse';
            case 'COOKED': return 'bg-brown-600 border-4 border-green-500'; // Meat color
            case 'BURNED': return 'bg-gray-900';
            default: return 'bg-gray-300';
        }
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-100 overflow-hidden font-sans text-slate-900">
            {/* Top Bar */}
            <div className="h-14 bg-slate-900 text-white flex items-center justify-between px-6 shadow-lg z-20">
                <div className="flex items-center gap-4">
                    <span className="font-black text-xl italic text-orange-500">CHEF RUSH PRO</span>
                    <div className="bg-white/10 px-3 py-1 rounded text-sm font-mono">LEVEL 1</div>
                </div>
                <div className="flex gap-6 font-mono font-bold text-lg">
                    <div className="text-green-400">${money}</div>
                    <div className="text-blue-400">⭐ {score}</div>
                </div>
            </div>

            {/* Order Rail */}
            <div className="h-48 bg-slate-200 border-b border-slate-300 p-4 flex gap-4 overflow-x-auto shadow-inner items-center">
                {orders.map(order => (
                    <div key={order.id} className="min-w-[200px] bg-white rounded-lg shadow-md p-3 flex flex-col relative border-l-4 border-orange-500">
                        <div className="flex justify-between items-start mb-2">
                            <span className="font-bold text-sm leading-tight">{order.name}</span>
                            <span className={`text-xs font-bold ${order.timeLeft < 10 ? 'text-red-600 animate-ping' : 'text-slate-400'}`}>{order.timeLeft}s</span>
                        </div>
                        <div className="flex flex-wrap gap-1 mb-3">
                            {RECIPES[order.name].ingredients.map((ing, i) => (
                                <span key={i} className="text-lg bg-slate-100 rounded px-1">{ing === 'Cooked Meat' ? '🍔' : ing}</span>
                            ))}
                        </div>
                        <button 
                            onClick={() => serveOrder(order.id)}
                            className="mt-auto w-full py-2 bg-green-500 hover:bg-green-600 text-white font-bold rounded text-sm uppercase tracking-wider transition-colors"
                        >
                            Serve
                        </button>
                        {/* Progress Bar */}
                        <div className="absolute bottom-0 left-0 h-1 bg-slate-200 w-full rounded-b-lg overflow-hidden">
                            <div 
                                className={`h-full transition-all duration-1000 linear ${order.timeLeft < 10 ? 'bg-red-500' : 'bg-green-500'}`} 
                                style={{ width: `${(order.timeLeft / order.maxTime) * 100}%` }}
                            />
                        </div>
                    </div>
                ))}
                {orders.length === 0 && <div className="text-slate-400 font-bold italic ml-4">WAITING FOR CUSTOMERS...</div>}
            </div>

            {/* Kitchen Work Area */}
            <div className="flex-1 flex relative bg-[url('https://www.transparenttextures.com/patterns/diamond-upholstery.png')]">
                
                {/* Left: Cooking Stations */}
                <div className="w-1/3 p-6 flex flex-col gap-4 justify-center border-r border-black/5 bg-black/5">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Grill Station</h3>
                    <div className="grid grid-cols-1 gap-4">
                        {stoves.map(stove => (
                            <div 
                                key={stove.id}
                                onClick={() => handleStoveClick(stove.id)}
                                className={`h-24 rounded-xl shadow-inner border-2 border-slate-300 flex items-center justify-center relative cursor-pointer transition-all hover:scale-105 active:scale-95 bg-white`}
                            >
                                {stove.item ? (
                                    <>
                                        <div className={`text-4xl transition-colors duration-300 ${stove.state === 'BURNED' ? 'grayscale brightness-50' : ''}`}>
                                            {stove.state === 'COOKED' ? '🍔' : '🥩'}
                                        </div>
                                        {/* Heat Indicator */}
                                        <div className={`absolute bottom-2 right-2 text-xs font-bold px-2 py-1 rounded ${getStoveColor(stove.state)} text-white`}>
                                            {stove.state}
                                        </div>
                                        {stove.state === 'BURNED' && <div className="absolute top-1 right-1 text-red-600 text-xl">❌</div>}
                                    </>
                                ) : (
                                    <span className="text-slate-300 font-bold text-sm">EMPTY GRILL</span>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Middle: Plating Area */}
                <div className="flex-1 flex flex-col items-center justify-center p-8">
                    <div className="relative">
                        <div className="w-64 h-64 bg-white rounded-full shadow-2xl border-8 border-slate-100 flex items-center justify-center flex-col z-10">
                            <div className="flex flex-wrap justify-center content-center gap-1 w-40">
                                {plate.length === 0 ? (
                                    <span className="text-slate-300 text-sm font-bold">ASSEMBLE HERE</span>
                                ) : (
                                    plate.map((item, i) => (
                                        <div key={i} className="animate-in zoom-in duration-300 text-3xl -ml-2 first:ml-0 drop-shadow-md">
                                            {item === 'Cooked Meat' ? '🍔' : item}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                        <button 
                            onClick={trashPlate} 
                            className="absolute -right-8 top-0 w-12 h-12 bg-red-500 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-red-600 active:scale-90 transition-all"
                            title="Trash Plate"
                        >
                            🗑️
                        </button>
                    </div>
                </div>

                {/* Bottom: Ingredients Deck */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-slate-800 p-3 rounded-2xl shadow-2xl flex gap-3 z-20">
                    {['🍞', '🥩', '🥬', '🍅', '🧀'].map(ing => (
                        <button
                            key={ing}
                            onClick={() => handleIngredientClick(ing)}
                            className="w-16 h-16 bg-slate-100 rounded-xl text-4xl hover:-translate-y-2 hover:bg-white transition-all shadow-lg active:scale-95 border-b-4 border-slate-300 active:border-b-0 active:translate-y-0"
                        >
                            {ing}
                        </button>
                    ))}
                </div>
            </div>

            {/* Game Over Modal */}
            {gameOver && (
                <div className="absolute inset-0 z-50 bg-slate-900/90 backdrop-blur-md flex flex-col items-center justify-center animate-in fade-in duration-500">
                    <div className="bg-white p-10 rounded-3xl shadow-2xl text-center max-w-md w-full">
                        <div className="text-6xl mb-4">👨‍🍳</div>
                        <h2 className="text-4xl font-black text-slate-900 mb-2">SHIFT OVER</h2>
                        <p className="text-slate-500 mb-8 font-bold">You made <span className="text-green-500 text-xl">${money}</span></p>
                        
                        <div className="grid grid-cols-2 gap-4 mb-8">
                            <div className="bg-slate-100 p-4 rounded-xl">
                                <div className="text-sm text-slate-500 font-bold uppercase">Dishes</div>
                                <div className="text-2xl font-black">{score}</div>
                            </div>
                            <div className="bg-slate-100 p-4 rounded-xl">
                                <div className="text-sm text-slate-500 font-bold uppercase">Rating</div>
                                <div className="text-2xl font-black text-yellow-500">{'★'.repeat(Math.min(5, Math.ceil(score/5)))}</div>
                            </div>
                        </div>

                        <button 
                            onClick={() => { setGameOver(false); setOrders([]); setMoney(0); setScore(0); setPlate([]); setStoves(stoves.map(s=>({...s, item:null}))); }}
                            className="w-full py-4 bg-orange-500 text-white font-black text-xl rounded-xl hover:bg-orange-600 shadow-lg shadow-orange-500/30 transition-all"
                        >
                            START NEW SHIFT
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
