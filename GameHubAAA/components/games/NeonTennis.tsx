
import React, { useRef, useEffect, useState } from 'react';
import { ConnectivityMenu } from '../ConnectivityMenu';
import { playSfx } from '../../services/soundService';

export const NeonTennis: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [scores, setScores] = useState({ p1: 0, p2: 0 });
    const [menu, setMenu] = useState<'START'|'CONNECT'|'TOURNAMENT'|'PLAYING'|'WIN'|'LOSE'>('START');
    const [round, setRound] = useState(1); // 1=Quarter, 2=Semi, 3=Final
    const [skins, setSkins] = useState({ p1: '#f472b6', p2: '#22d3ee' });
    const [isMulti, setIsMulti] = useState(false);

    // State
    const ball = useRef({ x: 400, y: 300, vx: 5, vy: 3, size: 8 });
    const p1 = useRef({ y: 250, h: 80, w: 10, score: 0 });
    const p2 = useRef({ y: 250, h: 80, w: 10, score: 0 });
    const particles = useRef<{x:number, y:number, vx:number, vy:number, life:number, color:string}[]>([]);
    const keys = useRef<Record<string, boolean>>({});
    const mouse = useRef(0);
    const shake = useRef(0);
    const reqRef = useRef(0);

    const initGame = (multiplayer: boolean) => {
        setIsMulti(multiplayer);
        setScores({ p1: 0, p2: 0 });
        ball.current = { x: 400, y: 300, vx: (6 + round) * (Math.random()>0.5?1:-1), vy: (Math.random()-0.5)*6, size: 8 };
        setMenu('PLAYING');
        playSfx('START');
    };

    const spawnParticles = (x:number, y:number, color: string) => {
        for(let i=0; i<15; i++) {
            particles.current.push({
                x, y,
                vx: (Math.random()-0.5)*8,
                vy: (Math.random()-0.5)*8,
                life: 1.0,
                color
            });
        }
    };

    const update = () => {
        if (menu !== 'PLAYING') return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // P1 Control (Mouse + Keyboard)
        // Mouse has priority if moved, otherwise keys
        if (keys.current['ArrowUp']) p1.current.y -= 6;
        else if (keys.current['ArrowDown']) p1.current.y += 6;
        else p1.current.y += (mouse.current - p1.current.y) * 0.2;
        
        // Clamp P1
        p1.current.y = Math.max(0, Math.min(canvas.height - p1.current.h, p1.current.y));

        // P2 Control (AI or Mock Multi)
        if (!isMulti) {
            // AI difficulty based on Round
            const aiSpeed = 0.05 + (round * 0.03);
            const targetY = ball.current.y - p2.current.h/2;
            const diff = targetY - p2.current.y;
            p2.current.y += diff * aiSpeed;
        } else {
             const targetY = ball.current.y - p2.current.h/2;
             p2.current.y += (targetY - p2.current.y) * 0.1;
        }
        
        // Clamp P2
        p2.current.y = Math.max(0, Math.min(canvas.height - p2.current.h, p2.current.y));

        // Ball Logic
        const b = ball.current;
        b.x += b.vx;
        b.y += b.vy;

        // Wall Bounce
        if (b.y < 0 || b.y > canvas.height) {
            b.vy *= -1;
            playSfx('CLICK');
            spawnParticles(b.x, b.y, '#fff');
        }

        // Paddle Bounce
        // P1
        if (b.x < 30 && b.y > p1.current.y && b.y < p1.current.y + p1.current.h) {
            b.vx = Math.abs(b.vx) + 0.5; // Speed up
            // Spin
            const hitPoint = b.y - (p1.current.y + p1.current.h/2);
            b.vy = hitPoint * 0.2;
            b.x = 30;
            playSfx('JUMP');
            spawnParticles(b.x, b.y, skins.p1);
            shake.current = 5;
        }
        // P2
        if (b.x > canvas.width - 30 && b.y > p2.current.y && b.y < p2.current.y + p2.current.h) {
            b.vx = -(Math.abs(b.vx) + 0.5);
            const hitPoint = b.y - (p2.current.y + p2.current.h/2);
            b.vy = hitPoint * 0.2;
            b.x = canvas.width - 30;
            playSfx('JUMP');
            spawnParticles(b.x, b.y, skins.p2);
        }

        // Score
        if (b.x < 0) {
            setScores(s => { 
                const next = { ...s, p2: s.p2 + 1 }; 
                if (next.p2 >= 5) { playSfx('GAMEOVER'); setMenu('LOSE'); }
                else playSfx('ERROR');
                return next;
            });
            resetBall(canvas);
        }
        if (b.x > canvas.width) {
             setScores(s => { 
                const next = { ...s, p1: s.p1 + 1 }; 
                if (next.p1 >= 5) { 
                    playSfx('SUCCESS'); 
                    setMenu('WIN'); 
                } else playSfx('COIN');
                return next;
            });
            resetBall(canvas);
        }

        // Render
        draw(ctx, canvas);
        reqRef.current = requestAnimationFrame(update);
    };

    const resetBall = (canvas: HTMLCanvasElement) => {
        ball.current = { x: canvas.width/2, y: canvas.height/2, vx: (6 + round) * (Math.random()>0.5?1:-1), vy: (Math.random()-0.5)*6, size: 8 };
        shake.current = 10;
    };

    const draw = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
        // Shake
        ctx.save();
        if (shake.current > 0) {
            ctx.translate((Math.random()-0.5)*shake.current, (Math.random()-0.5)*shake.current);
            shake.current *= 0.9;
        }

        ctx.fillStyle = '#050505';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Net
        ctx.strokeStyle = '#333';
        ctx.setLineDash([10, 10]);
        ctx.beginPath(); ctx.moveTo(canvas.width/2, 0); ctx.lineTo(canvas.width/2, canvas.height); ctx.stroke();
        ctx.setLineDash([]);

        // Paddles
        ctx.fillStyle = skins.p1;
        ctx.shadowBlur = 20; ctx.shadowColor = skins.p1;
        ctx.fillRect(20, p1.current.y, p1.current.w, p1.current.h);
        
        ctx.fillStyle = skins.p2;
        ctx.shadowBlur = 20; ctx.shadowColor = skins.p2;
        ctx.fillRect(canvas.width - 30, p2.current.y, p2.current.w, p2.current.h);

        // Ball
        ctx.fillStyle = '#fff';
        ctx.shadowColor = '#fff';
        ctx.beginPath(); ctx.arc(ball.current.x, ball.current.y, ball.current.size, 0, Math.PI*2); ctx.fill();
        
        // Trail
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.arc(ball.current.x - ball.current.vx, ball.current.y - ball.current.vy, ball.current.size, 0, Math.PI*2); ctx.fill();

        ctx.shadowBlur = 0;

        // Particles
        for(let i=particles.current.length-1; i>=0; i--) {
            const p = particles.current[i];
            p.x += p.vx; p.y += p.vy; p.life -= 0.03;
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x, p.y, 3, 3);
            ctx.globalAlpha = 1;
            if (p.life <= 0) particles.current.splice(i, 1);
        }

        ctx.restore();
    };

    useEffect(() => {
        const mm = (e: MouseEvent) => {
            const rect = canvasRef.current?.getBoundingClientRect();
            if (rect) mouse.current = e.clientY - rect.top - 40;
        };
        const kd = (e: KeyboardEvent) => keys.current[e.key] = true;
        const ku = (e: KeyboardEvent) => keys.current[e.key] = false;

        window.addEventListener('mousemove', mm);
        window.addEventListener('keydown', kd);
        window.addEventListener('keyup', ku);
        
        if (menu === 'PLAYING') reqRef.current = requestAnimationFrame(update);
        return () => {
            window.removeEventListener('mousemove', mm);
            window.removeEventListener('keydown', kd);
            window.removeEventListener('keyup', ku);
            cancelAnimationFrame(reqRef.current);
        }
    }, [menu]);

    return (
        <div className="w-full h-full bg-black flex flex-col items-center justify-center relative">
            <div className="absolute top-8 w-full flex justify-between px-20 font-black text-6xl text-white/20 z-0">
                <div>{scores.p1}</div>
                <div>{scores.p2}</div>
            </div>

            <canvas ref={canvasRef} width={800} height={500} className="bg-gray-900 rounded-xl border-4 border-white/10 shadow-2xl z-10" />
            
            {menu === 'START' && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20 backdrop-blur-sm gap-4 animate-in zoom-in">
                    <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-cyan-500 mb-4 italic">NEON TENNIS</h1>
                    <button onClick={() => { setRound(1); setMenu('TOURNAMENT'); }} className="px-10 py-4 bg-white text-black font-bold text-xl rounded-full hover:scale-105 transition-transform w-64">TOURNAMENT</button>
                    <button onClick={() => setMenu('CONNECT')} className="px-10 py-4 bg-blue-600 text-white font-bold text-xl rounded-full hover:scale-105 transition-transform w-64">MULTIPLAYER</button>
                </div>
            )}

            {menu === 'TOURNAMENT' && (
                <div className="absolute inset-0 bg-slate-900 z-20 flex flex-col items-center justify-center">
                    <h2 className="text-4xl text-white font-black mb-8">TOURNAMENT BRACKET</h2>
                    <div className="flex gap-8 items-center">
                         <div className={`p-4 rounded border ${round===1?'bg-green-600 border-white':'bg-gray-800 border-gray-600'}`}>
                             <div className="font-bold text-white">QUARTER FINAL</div>
                             <div className="text-xs text-gray-300">vs Rookie Bot</div>
                         </div>
                         <div className="text-2xl text-gray-600">→</div>
                         <div className={`p-4 rounded border ${round===2?'bg-green-600 border-white':'bg-gray-800 border-gray-600'}`}>
                             <div className="font-bold text-white">SEMI FINAL</div>
                             <div className="text-xs text-gray-300">vs Pro Bot</div>
                         </div>
                         <div className="text-2xl text-gray-600">→</div>
                         <div className={`p-4 rounded border ${round===3?'bg-green-600 border-white':'bg-gray-800 border-gray-600'}`}>
                             <div className="font-bold text-white">FINAL</div>
                             <div className="text-xs text-gray-300">vs Master Bot</div>
                         </div>
                    </div>
                    <button onClick={() => initGame(false)} className="mt-12 px-10 py-3 bg-white text-black font-bold text-xl rounded-full animate-bounce">START MATCH</button>
                </div>
            )}
            
            {menu === 'CONNECT' && (
                <ConnectivityMenu onBack={() => setMenu('START')} onConnect={() => initGame(true)} />
            )}

            {menu === 'WIN' && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20 animate-in fade-in">
                    <h1 className="text-6xl font-black text-green-500 mb-4">VICTORY</h1>
                    <button onClick={() => {
                        if(round < 3) { setRound(r => r+1); setMenu('TOURNAMENT'); }
                        else setMenu('START'); 
                    }} className="px-8 py-3 bg-white text-black font-bold rounded hover:scale-110 transition-transform">
                        {round < 3 ? 'NEXT ROUND' : 'CHAMPION!'}
                    </button>
                </div>
            )}

            {menu === 'LOSE' && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20 animate-in fade-in">
                    <h1 className="text-6xl font-black text-red-500 mb-4">ELIMINATED</h1>
                    <button onClick={() => setMenu('START')} className="px-8 py-3 bg-white text-black font-bold rounded">MAIN MENU</button>
                </div>
            )}
        </div>
    );
};
