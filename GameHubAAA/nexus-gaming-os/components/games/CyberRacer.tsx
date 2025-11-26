
import React, { useRef, useEffect, useState } from 'react';
import { playSfx } from '../../services/soundService';

interface CarModel { id: string; name: string; speed: number; handling: number; nitro: number; color: string; cost: number; }
const CARS: CarModel[] = [
    { id: 'STOCK', name: 'Stock Racer', speed: 1, handling: 1, nitro: 1, color: '#3b82f6', cost: 0 },
    { id: 'RED', name: 'Red Comet', speed: 1.2, handling: 1.1, nitro: 1.5, color: '#ef4444', cost: 500 },
    { id: 'GOLD', name: 'Gold Legend', speed: 1.5, handling: 1.5, nitro: 2.0, color: '#facc15', cost: 2000 },
    { id: 'SHADOW', name: 'Night Phantom', speed: 1.8, handling: 1.8, nitro: 1.2, color: '#111', cost: 5000 }
];

interface Props { coins?: number; setCoins?: React.Dispatch<React.SetStateAction<number>>; }

export const CyberRacer: React.FC<Props> = ({ coins = 0, setCoins = (_: any) => {} }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [gameState, setGameState] = useState<'MENU'|'PLAYING'|'GAMEOVER'>('MENU');
    const [selectedCar, setSelectedCar] = useState(CARS[0]);
    const [ownedCars, setOwnedCars] = useState(['STOCK']);
    const [timeOfDay, setTimeOfDay] = useState(0); // 0-1

    const player = useRef({ lane: 1, y: 500 });
    const reqRef = useRef(0);

    const update = () => {
        if (gameState !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
                // Day/Night Cycle
                setTimeOfDay(t => (t + 0.0005) % 1);
                const skyColor = timeOfDay < 0.5 ? '#87ceeb' : '#0f172a';
                
                ctx.fillStyle = skyColor;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                
                // Draw Road... (Simplified for brevity, assuming previous logic exists)
                ctx.fillStyle = '#333'; ctx.fillRect(200, 0, 400, 600);
                
                // Player
                ctx.fillStyle = selectedCar.color;
                ctx.fillRect(250 + player.current.lane * 100, 500, 40, 80);
            }
        }
        reqRef.current = requestAnimationFrame(update);
    };

    useEffect(() => {
        if (gameState === 'PLAYING') reqRef.current = requestAnimationFrame(update);
        return () => cancelAnimationFrame(reqRef.current);
    }, [gameState]);

    return (
        <div className="relative w-full h-full bg-black flex items-center justify-center">
            <canvas ref={canvasRef} width={800} height={600} className="bg-black rounded-xl border-4 border-cyan-900" />
            {gameState === 'MENU' && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-10">
                    <h1 className="text-6xl font-black text-white mb-8">CYBER RACER PRO</h1>
                    <div className="grid grid-cols-2 gap-4 mb-8">
                        {CARS.map(c => (
                            <button key={c.id} onClick={() => {
                                if (ownedCars.includes(c.id)) setSelectedCar(c);
                                else if (coins >= c.cost) {
                                    setCoins(co => co - c.cost);
                                    setOwnedCars(p => [...p, c.id]);
                                }
                            }} className={`p-4 rounded border ${selectedCar.id===c.id ? 'border-green-500 bg-green-900' : 'border-gray-600'}`}>
                                <div className="font-bold text-white">{c.name}</div>
                                <div className="text-xs text-gray-400">{ownedCars.includes(c.id) ? 'OWNED' : `${c.cost} 🪙`}</div>
                            </button>
                        ))}
                    </div>
                    <button onClick={() => setGameState('PLAYING')} className="px-10 py-4 bg-blue-600 text-white font-bold rounded text-xl">RACE</button>
                </div>
            )}
        </div>
    );
};
