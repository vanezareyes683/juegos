
import React, { useState } from 'react';

interface Request {
    lips: string;
    eyes: string;
    hair: string;
    desc: string;
}

const CLIENTS: Request[] = [
    { lips: '#ef4444', eyes: '#3b82f6', hair: '#facc15', desc: "I want a classic look: Red lips, Blue eyes, Blonde hair." },
    { lips: '#000000', eyes: '#a855f7', hair: '#000000', desc: "Make me goth! All black and purple." },
    { lips: '#ec4899', eyes: '#ec4899', hair: '#ec4899', desc: "PINK! EVERYTHING PINK!" },
];

export const MakeupArtist: React.FC = () => {
    const [lipColor, setLipColor] = useState('rgba(239, 68, 68, 0.5)');
    const [eyeColor, setEyeColor] = useState('rgba(59, 130, 246, 0.3)');
    const [hairColor, setHairColor] = useState('#573318');
    const [tool, setTool] = useState<'LIPS' | 'EYES' | 'HAIR'>('LIPS');
    const [clientIdx, setClientIdx] = useState(0);
    const [gameState, setGameState] = useState<'PLAYING' | 'RESULT'>('PLAYING');
    const [score, setScore] = useState(0);
    const [coins, setCoins] = useState(0);

    const currentClient = CLIENTS[clientIdx];

    const submitLook = () => {
        let matchScore = 0;
        // Simple color matching (In real app, compare hex distance)
        // Here we simulate score for demo
        if (lipColor.includes(currentClient.lips.substring(1, 3))) matchScore += 30;
        else matchScore += 10;
        
        if (eyeColor.includes(currentClient.eyes.substring(1, 3))) matchScore += 30;
        else matchScore += 10;
        
        if (hairColor === currentClient.hair) matchScore += 40;
        else matchScore += 10;

        setScore(matchScore);
        setCoins(c => c + matchScore);
        setGameState('RESULT');
    };

    const nextClient = () => {
        setClientIdx((clientIdx + 1) % CLIENTS.length);
        setGameState('PLAYING');
    };

    return (
        <div className="w-full h-full bg-pink-50 flex items-center justify-center gap-8 relative">
            {gameState === 'PLAYING' && (
                <div className="absolute top-4 bg-white p-4 rounded-xl shadow-lg border-l-4 border-pink-500 max-w-md">
                    <h3 className="font-bold text-pink-600 uppercase text-xs">Client Request</h3>
                    <p className="text-gray-700 italic">"{currentClient.desc}"</p>
                </div>
            )}

            {/* Tools */}
            <div className="flex flex-col gap-4 bg-white p-4 rounded-xl shadow-xl z-10">
                <h3 className="font-bold text-pink-500 uppercase">Toolbox</h3>
                <button onClick={() => setTool('LIPS')} className={`p-2 rounded border ${tool==='LIPS'?'bg-pink-100 border-pink-500':''}`}>💄 Lipstick</button>
                <button onClick={() => setTool('EYES')} className={`p-2 rounded border ${tool==='EYES'?'bg-blue-100 border-blue-500':''}`}>👁️ Eyeshadow</button>
                <button onClick={() => setTool('HAIR')} className={`p-2 rounded border ${tool==='HAIR'?'bg-yellow-100 border-yellow-500':''}`}>💇‍♀️ Hair Dye</button>
                
                <div className="h-px bg-gray-200 my-2"></div>
                <div className="grid grid-cols-3 gap-2">
                    {['#ef4444', '#ec4899', '#a855f7', '#3b82f6', '#22c55e', '#eab308', '#000000', '#ffffff'].map(c => (
                        <button 
                            key={c} 
                            className="w-8 h-8 rounded-full border hover:scale-110 transition-transform"
                            style={{backgroundColor: c}} 
                            onClick={() => {
                                if (tool === 'LIPS') setLipColor(c);
                                if (tool === 'EYES') setEyeColor(c);
                                if (tool === 'HAIR') setHairColor(c);
                            }}
                        />
                    ))}
                </div>
                <button onClick={submitLook} className="mt-4 bg-green-500 text-white font-bold py-2 rounded shadow hover:bg-green-600">DONE</button>
            </div>

            {/* Model Canvas */}
            <div className="relative w-[400px] h-[500px] bg-white rounded-[100px] shadow-2xl flex flex-col items-center pt-20 overflow-hidden border-8 border-pink-200">
                {/* Hair */}
                <div className="absolute top-0 w-full h-64 bg-black z-10 rounded-t-[90px] transition-colors duration-500" style={{backgroundColor: hairColor}}></div>
                
                {/* Face */}
                <div className="w-64 h-80 bg-[#ffe4c4] rounded-[50px] relative z-20 top-10 shadow-inner">
                    {/* Eyes */}
                    <div className="absolute top-24 left-10 w-16 h-10 bg-white rounded-full overflow-hidden border border-gray-300">
                        <div className="w-6 h-6 bg-black rounded-full absolute top-2 left-5"></div>
                        <div className="absolute inset-0 opacity-50 transition-colors duration-300" style={{backgroundColor: eyeColor}}></div>
                    </div>
                    <div className="absolute top-24 right-10 w-16 h-10 bg-white rounded-full overflow-hidden border border-gray-300">
                         <div className="w-6 h-6 bg-black rounded-full absolute top-2 left-5"></div>
                         <div className="absolute inset-0 opacity-50 transition-colors duration-300" style={{backgroundColor: eyeColor}}></div>
                    </div>

                    {/* Nose */}
                    <div className="absolute top-44 left-28 w-8 h-12 bg-[#eecfa1] rounded-full opacity-50"></div>

                    {/* Lips */}
                    <div className="absolute bottom-16 left-20 w-24 h-10 bg-red-200 rounded-full flex items-center justify-center overflow-hidden border border-red-100">
                         <div className="w-full h-full opacity-80 transition-colors duration-300" style={{backgroundColor: lipColor}}></div>
                         <div className="absolute w-24 h-1 bg-black/10"></div>
                    </div>
                </div>
            </div>

            {gameState === 'RESULT' && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-50 animate-in zoom-in">
                    <h1 className="text-6xl font-black text-white mb-4">LOOK COMPLETE</h1>
                    <div className="text-9xl mb-4">{score > 80 ? '🤩' : score > 50 ? '🙂' : '😐'}</div>
                    <p className="text-white text-2xl font-bold mb-8">Score: {score}%</p>
                    <button onClick={nextClient} className="px-8 py-3 bg-pink-600 text-white font-bold rounded-full text-xl hover:scale-105">NEXT CLIENT</button>
                </div>
            )}
        </div>
    );
};
