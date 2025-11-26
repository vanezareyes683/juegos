
import React, { useState, useEffect } from 'react';

const PATIENTS = [
    { id: 1, name: 'Human', color: '#60a5fa', wounds: [true, true, false] },
    { id: 2, name: 'Zognoid', color: '#22c55e', wounds: [true, false, true] },
    { id: 3, name: 'Cyber-Unit', color: '#9ca3af', wounds: [false, true, true] }
];

export const DoctorSim: React.FC = () => {
    const [patientIdx, setPatientIdx] = useState(0);
    const [vitals, setVitals] = useState(80);
    const [wounds, setWounds] = useState([...PATIENTS[0].wounds]);
    const [tool, setTool] = useState('SCALPEL');
    const [score, setScore] = useState(0);
    const [completed, setCompleted] = useState(false);

    const currentPatient = PATIENTS[patientIdx];

    useEffect(() => {
        if (completed) return;
        const i = setInterval(() => {
            setVitals(v => Math.max(0, v - (wounds.filter(w => w).length * 0.5)));
            if (vitals <= 0) alert("PATIENT LOST");
        }, 1000);
        return () => clearInterval(i);
    }, [wounds, vitals, completed]);

    const treatWound = (idx: number) => {
        if (tool === 'STITCH' && wounds[idx]) {
            const newW = [...wounds];
            newW[idx] = false;
            setWounds(newW);
            setVitals(v => Math.min(100, v + 15));
            setScore(s => s + 100);
            
            if (newW.every(w => !w)) {
                setCompleted(true);
            }
        } else if (tool === 'SCALPEL' && !wounds[idx]) {
            // Mistake
            setVitals(v => v - 10);
        }
    };

    const nextPatient = () => {
        const next = (patientIdx + 1) % PATIENTS.length;
        setPatientIdx(next);
        setWounds([...PATIENTS[next].wounds]);
        setVitals(80);
        setCompleted(false);
    };

    return (
        <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center text-white relative">
            {/* Monitor */}
            <div className="absolute top-4 right-4 bg-black border-4 border-gray-600 p-4 w-64 rounded-xl">
                <div className={`font-mono text-2xl animate-pulse ${vitals < 30 ? 'text-red-500' : 'text-green-500'}`}>
                    HR: {Math.floor(vitals)} BPM
                </div>
                <div className="h-20 w-full bg-green-900/20 mt-2 relative overflow-hidden">
                     <svg className="absolute top-0 left-0 w-full h-full" preserveAspectRatio="none">
                         <path d="M0,40 L20,40 L30,10 L40,70 L50,40 L100,40" stroke={vitals < 30 ? 'red' : '#22c55e'} strokeWidth="2" fill="none" />
                     </svg>
                </div>
                <div className="mt-2 text-xs text-gray-400">SUBJECT: {currentPatient.name}</div>
            </div>

            <div className="text-3xl font-black text-blue-400 mb-8">CYBER SURGEON</div>

            <div className="bg-slate-800 w-[400px] h-[500px] rounded-3xl relative flex flex-col items-center pt-20 shadow-2xl border border-slate-700">
                <div className="w-32 h-32 rounded-full mb-8 border-4 border-white/10" style={{backgroundColor: currentPatient.color}}></div> {/* Head */}
                
                {wounds.map((w, i) => w && (
                    <button 
                        key={i}
                        onClick={() => treatWound(i)}
                        className="absolute w-16 h-4 bg-red-600 rounded rotate-45 cursor-pointer hover:scale-110 transition-transform shadow-[0_0_10px_red]"
                        style={{ top: 200 + i*50, left: 150 + (i%2)*50 }}
                    >
                    </button>
                ))}
                
                {completed && (
                    <div className="absolute inset-0 bg-green-900/90 rounded-3xl flex flex-col items-center justify-center animate-in fade-in">
                        <div className="text-4xl font-black text-white mb-4">SUCCESS</div>
                        <div className="text-xl text-green-300 mb-8">Score: {score}</div>
                        <button onClick={nextPatient} className="px-8 py-3 bg-white text-green-900 font-bold rounded-full hover:scale-105">NEXT PATIENT</button>
                    </div>
                )}
            </div>

            <div className="mt-8 flex gap-4">
                <button onClick={() => setTool('SCALPEL')} className={`p-4 bg-gray-800 rounded border-2 hover:bg-gray-700 ${tool==='SCALPEL'?'border-green-500 text-green-400':''}`}>🔪 SCALPEL</button>
                <button onClick={() => setTool('STITCH')} className={`p-4 bg-gray-800 rounded border-2 hover:bg-gray-700 ${tool==='STITCH'?'border-green-500 text-green-400':''}`}>🧵 STITCH</button>
                <button onClick={() => setTool('BANDAGE')} className={`p-4 bg-gray-800 rounded border-2 hover:bg-gray-700 ${tool==='BANDAGE'?'border-green-500 text-green-400':''}`}>🩹 BANDAGE</button>
            </div>
        </div>
    );
};
