
import React, { useState, useEffect } from 'react';

interface Device { id: string; name: string; signal: number; status: 'AVAILABLE' | 'CONNECTING' | 'CONNECTED'; }

interface ConnectivityMenuProps {
    onConnect: (mode: 'HOST' | 'JOIN', playerNames: string[]) => void;
    onBack: () => void;
}

export const ConnectivityMenu: React.FC<ConnectivityMenuProps> = ({ onConnect, onBack }) => {
    const [tab, setTab] = useState<'LOCAL' | 'SERVER'>('LOCAL');
    const [mode, setMode] = useState<'SELECT' | 'SCANNING' | 'LOBBY'>('SELECT');
    const [devices, setDevices] = useState<Device[]>([]);
    const [connectedPeers, setConnectedPeers] = useState<string[]>([]);

    useEffect(() => {
        if (mode === 'SCANNING') {
            const timer = setTimeout(() => {
                setDevices([
                    { id: 'd1', name: 'iPhone 14 - Alex', signal: 3, status: 'AVAILABLE' },
                    { id: 'd2', name: 'Pixel 7 - Sarah', signal: 2, status: 'AVAILABLE' },
                ]);
            }, 1500);
            return () => clearTimeout(timer);
        }
    }, [mode]);

    const handleConnect = (id: string) => {
        setDevices(prev => prev.map(d => d.id === id ? { ...d, status: 'CONNECTED' } : d));
        setConnectedPeers(prev => [...prev, "Player 2"]);
        setTimeout(() => setMode('LOBBY'), 1000);
    };

    return (
        <div className="absolute inset-0 bg-slate-900/95 backdrop-blur-xl z-50 flex flex-col items-center justify-center p-6 font-sans text-white">
            <div className="absolute top-6 left-6">
                <button onClick={onBack} className="bg-white/10 w-10 h-10 rounded-full">←</button>
            </div>

            <div className="flex gap-4 mb-8 bg-black/40 p-1 rounded-xl">
                <button onClick={() => setTab('LOCAL')} className={`px-6 py-2 rounded-lg font-bold ${tab==='LOCAL'?'bg-blue-600':'hover:bg-white/5'}`}>WiFi / Bluetooth</button>
                <button onClick={() => setTab('SERVER')} className={`px-6 py-2 rounded-lg font-bold ${tab==='SERVER'?'bg-purple-600':'hover:bg-white/5'}`}>Private Server</button>
            </div>

            {mode === 'SELECT' && (
                <div className="flex flex-col gap-4 w-full max-w-md">
                    <button onClick={() => setMode('LOBBY')} className="h-24 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl flex items-center px-8 font-black text-xl hover:scale-105 transition-transform">CREATE ROOM</button>
                    <button onClick={() => setMode('SCANNING')} className="h-24 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl flex items-center px-8 font-black text-xl hover:scale-105 transition-transform">JOIN GAME</button>
                </div>
            )}

            {mode === 'SCANNING' && (
                <div className="w-full max-w-md space-y-4">
                    <div className="text-center text-blue-400 animate-pulse">SCANNING NETWORK...</div>
                    {devices.map(d => (
                        <button key={d.id} onClick={() => handleConnect(d.id)} className="w-full bg-white/10 p-4 rounded-xl text-left hover:bg-white/20">
                            <div className="font-bold">{d.name}</div>
                            <div className="text-xs text-gray-400">{d.status}</div>
                        </button>
                    ))}
                </div>
            )}

            {mode === 'LOBBY' && (
                <div className="w-full max-w-lg bg-black/40 p-8 rounded-3xl border border-white/10 text-center">
                    <h2 className="text-3xl font-black mb-8">LOBBY</h2>
                    <div className="grid grid-cols-2 gap-4 mb-8">
                        <div className="bg-blue-600/20 p-4 rounded-xl border-2 border-blue-500 font-bold">YOU (HOST)</div>
                        <div className="bg-white/5 p-4 rounded-xl border-2 border-dashed border-white/20 text-gray-500">Waiting...</div>
                    </div>
                    <button onClick={() => onConnect('HOST', ['You', 'P2'])} className="w-full py-4 bg-white text-black font-black text-xl rounded-xl">START</button>
                </div>
            )}
        </div>
    );
};
