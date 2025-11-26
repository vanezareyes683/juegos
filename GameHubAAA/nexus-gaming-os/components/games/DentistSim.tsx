
import React, { useState } from 'react';

interface Tooth { id: number; state: 'HEALTHY' | 'DIRTY' | 'CAVITY' | 'MISSING' | 'HIDDEN_CAVITY'; treated: boolean; }

export const DentistSim: React.FC = () => {
    const [teeth, setTeeth] = useState<Tooth[]>(() => Array.from({length: 8}, (_, i) => ({
        id: i,
        state: Math.random() > 0.6 ? (Math.random() > 0.5 ? 'DIRTY' : 'CAVITY') : (Math.random() > 0.8 ? 'HIDDEN_CAVITY' : 'HEALTHY'),
        treated: false
    })));
    const [tool, setTool] = useState<'BRUSH' | 'DRILL' | 'FILL' | 'XRAY'>('BRUSH');
    const [score, setScore] = useState(0);
    const [xrayActive, setXrayActive] = useState(false);

    const handleToothClick = (id: number) => {
        setTeeth(prev => prev.map(t => {
            if (t.id === id) {
                if (tool === 'BRUSH' && t.state === 'DIRTY') { setScore(s=>s+10); return { ...t, state: 'HEALTHY', treated: true }; }
                if (tool === 'DRILL' && (t.state === 'CAVITY' || (xrayActive && t.state === 'HIDDEN_CAVITY'))) { return { ...t, state: 'MISSING' }; }
                if (tool === 'FILL' && t.state === 'MISSING') { setScore(s=>s+20); return { ...t, state: 'HEALTHY', treated: true }; }
            }
            return t;
        }));
    };

    const toggleXray = () => {
        setXrayActive(!xrayActive);
        setTool('XRAY');
    };

    return (
        <div className="w-full h-full bg-cyan-100 flex flex-col items-center p-8">
            <div className="flex justify-between w-full max-w-3xl mb-4">
                <h1 className="text-3xl font-black text-cyan-700">PRO DENTIST</h1>
                <div className="bg-white px-4 py-2 rounded-full font-bold text-cyan-600 shadow">SCORE: {score}</div>
            </div>
            
            <div className={`bg-white p-8 rounded-3xl shadow-2xl mb-8 flex gap-4 items-center justify-center relative w-[600px] h-[300px] border-8 border-red-200 transition-all duration-500 ${xrayActive ? 'invert filter contrast-150' : ''}`}>
                {/* Mouth bg */}
                <div className="absolute inset-0 bg-red-100 rounded-2xl -z-10"></div>
                
                {teeth.map(t => (
                    <div 
                        key={t.id} 
                        onClick={() => handleToothClick(t.id)}
                        className="w-16 h-20 bg-white border-2 border-gray-300 rounded-b-xl flex items-center justify-center cursor-pointer hover:bg-gray-50 relative"
                    >
                        {t.state === 'DIRTY' && <div className="absolute inset-0 bg-yellow-200/50 rounded-b-xl"></div>}
                        {t.state === 'CAVITY' && <div className="w-4 h-4 bg-black rounded-full"></div>}
                        {t.state === 'HIDDEN_CAVITY' && xrayActive && <div className="w-4 h-4 bg-red-500/50 rounded-full animate-pulse"></div>}
                        {t.state === 'MISSING' && <div className="w-full h-full bg-black/20 rounded-b-xl"></div>}
                        {t.state === 'HEALTHY' && <span className="text-2xl">✨</span>}
                    </div>
                ))}
            </div>

            <div className="flex gap-4 bg-white p-4 rounded-xl shadow-lg">
                <button onClick={() => {setTool('BRUSH'); setXrayActive(false);}} className={`p-4 rounded-xl text-2xl border-2 ${tool==='BRUSH'?'border-blue-500 bg-blue-100':''}`}>🪥 CLEAN</button>
                <button onClick={() => {setTool('DRILL'); setXrayActive(false);}} className={`p-4 rounded-xl text-2xl border-2 ${tool==='DRILL'?'border-blue-500 bg-blue-100':''}`}>⚙️ DRILL</button>
                <button onClick={() => {setTool('FILL'); setXrayActive(false);}} className={`p-4 rounded-xl text-2xl border-2 ${tool==='FILL'?'border-blue-500 bg-blue-100':''}`}>🧴 FILL</button>
                <div className="w-px bg-gray-300 mx-2"></div>
                <button onClick={toggleXray} className={`p-4 rounded-xl text-2xl border-2 ${xrayActive?'border-purple-500 bg-purple-100 text-purple-900':'text-gray-400'}`}>💀 X-RAY</button>
            </div>
            
            {xrayActive && <div className="mt-4 text-purple-600 font-bold animate-pulse">X-RAY VISION ACTIVE - FIND HIDDEN DECAY</div>}
        </div>
    );
};
