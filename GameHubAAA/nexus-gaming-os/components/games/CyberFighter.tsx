
import React, { useState, useEffect, useRef } from 'react';
import { playSfx } from '../../services/soundService';

const FIGHTERS = [
    { id: 'RYU', name: 'Ryu-Bot', color: '#ef4444', glow: '#f87171', stats: { atk: 8, def: 5, spd: 5 }, special: 'HADOUKEN (Down -> Fwd -> Punch)' },
    { id: 'SHADOW', name: 'Shadow X', color: '#a855f7', glow: '#c084fc', stats: { atk: 10, def: 3, spd: 8 }, special: 'TELEPORT (Down -> Up -> Kick)' },
    { id: 'TANK', name: 'Giga-Plate', color: '#22c55e', glow: '#4ade80', stats: { atk: 5, def: 10, spd: 2 }, special: 'SHIELD (Back -> Fwd -> Heavy)' },
];

type Action = 'IDLE' | 'WALK' | 'JUMP' | 'CROUCH' | 'BLOCK' | 'PUNCH' | 'KICK' | 'HEAVY' | 'SPECIAL' | 'HIT' | 'WIN' | 'DEAD';

interface FighterState {
    x: number; y: number; 
    vx: number; vy: number;
    action: Action;
    frame: number;
    facing: 1 | -1;
    hp: number;
    maxHp: number;
    energy: number;
}

export const CyberFighter: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [view, setView] = useState<'SELECT' | 'FIGHT' | 'WIN' | 'LOSE' | 'PAUSE'>('SELECT');
    const [difficulty, setDifficulty] = useState<'EASY' | 'MEDIUM' | 'HARD'>('MEDIUM');
    const [gameMode, setGameMode] = useState<'ARCADE' | 'TRAINING'>('ARCADE');
    
    const [p1Config, setP1Config] = useState(FIGHTERS[0]);
    const [p2Config, setP2Config] = useState(FIGHTERS[1]);

    // Game State in Refs for 60FPS loop
    const p1 = useRef<FighterState>({ x: 200, y: 400, vx: 0, vy: 0, action: 'IDLE', frame: 0, facing: 1, hp: 100, maxHp: 100, energy: 0 });
    const p2 = useRef<FighterState>({ x: 600, y: 400, vx: 0, vy: 0, action: 'IDLE', frame: 0, facing: -1, hp: 100, maxHp: 100, energy: 0 });
    
    const particles = useRef<{x:number, y:number, vx:number, vy:number, life:number, color:string}[]>([]);
    const projectiles = useRef<{x:number, y:number, vx:number, owner: 'P1'|'P2', type: string}[]>([]);
    const shake = useRef(0);
    const keys = useRef<Record<string, boolean>>({});
    const reqRef = useRef(0);

    // Constants
    const GROUND_Y = 450;
    const GRAVITY = 0.8;
    const MOVE_SPEED = 5;
    const JUMP_FORCE = -18;

    // --- CONTROLS ---
    useEffect(() => {
        const kd = (e: KeyboardEvent) => {
            keys.current[e.key] = true;
            if (e.key === 'Escape') setView(v => v === 'FIGHT' ? 'PAUSE' : v === 'PAUSE' ? 'FIGHT' : v);
        };
        const ku = (e: KeyboardEvent) => {
            keys.current[e.key] = false;
        };
        window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
        return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
    }, []);

    const startFight = (fighter: typeof FIGHTERS[0]) => {
        setP1Config(fighter);
        const enemy = FIGHTERS.find(f => f.id !== fighter.id) || FIGHTERS[1];
        setP2Config(enemy);
        
        // Reset State
        p1.current = { x: 200, y: GROUND_Y, vx: 0, vy: 0, action: 'IDLE', frame: 0, facing: 1, hp: 100, maxHp: 100, energy: 0 };
        p2.current = { x: 600, y: GROUND_Y, vx: 0, vy: 0, action: 'IDLE', frame: 0, facing: -1, hp: 100, maxHp: 100, energy: 0 };
        particles.current = [];
        projectiles.current = [];
        
        setView('FIGHT');
        playSfx('START');
    };

    // --- PHYSICS ENGINE ---
    const updatePhysics = (p: FighterState, inputs?: {l:boolean, r:boolean, u:boolean, d:boolean}) => {
        if (p.action === 'DEAD' || p.action === 'WIN') return;

        // 1. State Transitions based on Input (Only if not busy performing an attack)
        const isBusy = ['PUNCH', 'KICK', 'HEAVY', 'SPECIAL', 'HIT'].includes(p.action);
        const onGround = p.y >= GROUND_Y;

        if (!isBusy) {
            if (onGround) {
                if (inputs?.u) {
                    p.vy = JUMP_FORCE;
                    p.action = 'JUMP';
                    playSfx('JUMP');
                } else if (inputs?.d) {
                    p.action = 'CROUCH';
                    p.vx = 0;
                } else if (inputs?.l) {
                    p.vx = -MOVE_SPEED;
                    p.action = 'WALK';
                } else if (inputs?.r) {
                    p.vx = MOVE_SPEED;
                    p.action = 'WALK';
                } else {
                    p.vx = 0;
                    p.action = 'IDLE';
                }
            }
        }

        // 2. Apply Velocity
        if (isBusy) p.vx *= 0.8; // Friction when attacking

        p.x += p.vx;
        p.y += p.vy;
        p.vy += GRAVITY;

        // 3. Floor Collision
        if (p.y > GROUND_Y) {
            p.y = GROUND_Y;
            p.vy = 0;
            if (p.action === 'JUMP' && !isBusy) p.action = 'IDLE';
        }

        // 4. Wall Collision
        p.x = Math.max(20, Math.min(780, p.x));

        // 5. Animation Frame
        p.frame++;
        if (p.action === 'WALK' && p.frame > 20) p.frame = 0;
    };

    const triggerAttack = (p: FighterState, type: 'PUNCH'|'KICK'|'HEAVY'|'SPECIAL') => {
        if (['PUNCH', 'KICK', 'HEAVY', 'SPECIAL', 'HIT', 'DEAD'].includes(p.action)) return;
        p.action = type;
        p.frame = 0;
        p.vx = 0;
        
        if (type === 'SPECIAL') {
            if (p.energy >= 100 || gameMode === 'TRAINING') {
                p.energy = 0;
                playSfx('LASER');
            } else {
                p.action = 'IDLE'; // Fail
            }
        } else {
            playSfx('JUMP'); // Whiff sound
        }
    };

    const aiLogic = () => {
        if (gameMode === 'TRAINING') return; // Dummy

        const p = p1.current;
        const e = p2.current;
        const dist = Math.abs(p.x - e.x);
        const range = 80;

        // Difficulty Modifiers
        let aggression = 0.02;
        let reaction = 0.5;
        let comboChance = 0.2;

        if (difficulty === 'MEDIUM') { aggression = 0.05; reaction = 0.8; comboChance = 0.5; }
        if (difficulty === 'HARD') { aggression = 0.1; reaction = 0.95; comboChance = 0.8; }
        
        if (e.action === 'DEAD' || e.action === 'WIN' || e.action === 'HIT') return;

        // Facing
        e.facing = p.x < e.x ? -1 : 1;

        // Busy check
        if (['PUNCH', 'KICK', 'HEAVY', 'SPECIAL'].includes(e.action)) return;

        // Block Logic (Hard Only)
        if (difficulty === 'HARD' && (p.action === 'PUNCH' || p.action === 'HEAVY') && dist < 150 && Math.random() < reaction) {
            e.action = 'BLOCK';
            e.vx = 0;
            return;
        }

        // Decide Move
        if (dist > range) {
            // Move closer
            e.vx = e.facing * MOVE_SPEED * (difficulty === 'HARD' ? 1.1 : 0.8);
            e.action = 'WALK';
        } else {
            // In range
            e.vx = 0;
            e.action = 'IDLE';
            
            // Attack?
            if (Math.random() < aggression) {
                const roll = Math.random();
                if (roll < 0.4) triggerAttack(e, 'PUNCH');
                else if (roll < 0.7) triggerAttack(e, 'KICK');
                else if (roll < 0.9) triggerAttack(e, 'HEAVY');
                else if (e.energy >= 100 && comboChance > 0.5) triggerAttack(e, 'SPECIAL');
            }
        }

        // Jump randomly or if player jumps (Hard)
        if (difficulty === 'HARD' && p.y < GROUND_Y - 50 && Math.random() < 0.05 && e.y >= GROUND_Y) {
             e.vy = JUMP_FORCE;
             e.action = 'JUMP';
        }
    };

    const checkHit = (attacker: FighterState, defender: FighterState, atkConfig: any) => {
        // Hit Frame Windows
        const isHitFrame = (attacker.action === 'PUNCH' && attacker.frame === 5) ||
                           (attacker.action === 'KICK' && attacker.frame === 8) ||
                           (attacker.action === 'HEAVY' && attacker.frame === 12);
        
        if (isHitFrame) {
            const dist = Math.abs(attacker.x - defender.x);
            if (dist < 100 && Math.abs(attacker.y - defender.y) < 50) {
                // HIT!
                let dmg = attacker.action === 'PUNCH' ? 5 : attacker.action === 'KICK' ? 8 : 15;
                if (defender.action === 'CROUCH' || defender.action === 'BLOCK') dmg *= 0.2; // Chip damage

                takeDamage(defender, dmg);
                attacker.energy = Math.min(100, attacker.energy + 10);
                
                // VFX
                playSfx('CLICK');
                shake.current = 5;
                spawnParticles(defender.x, defender.y - 40, '#fff', 10);
            }
        }

        // Projectile Spawn
        if (attacker.action === 'SPECIAL' && attacker.frame === 10) {
             projectiles.current.push({
                 x: attacker.x + (50 * attacker.facing),
                 y: attacker.y - 40,
                 vx: 12 * attacker.facing,
                 owner: attacker === p1.current ? 'P1' : 'P2',
                 type: 'HADOUKEN'
             });
        }

        // Action End
        const maxFrames = { PUNCH: 15, KICK: 20, HEAVY: 30, SPECIAL: 40, HIT: 15, JUMP: 999, WALK: 999, IDLE: 999, CROUCH: 999, BLOCK: 999, WIN: 999, DEAD: 999 };
        if (attacker.frame >= (maxFrames[attacker.action] || 20)) {
            attacker.action = 'IDLE';
        }
    };

    const takeDamage = (p: FighterState, amt: number) => {
        if (p.action === 'DEAD') return;
        p.hp = Math.max(0, p.hp - amt);
        p.energy = Math.min(100, p.energy + 15); // Rage gain
        p.action = 'HIT';
        p.frame = 0;
        p.vx = p.facing * -5; // Knockback
        
        // Instant heal in training
        if (gameMode === 'TRAINING' && p === p2.current) p.hp = 100;

        if (p.hp <= 0) {
            p.action = 'DEAD';
            playSfx('GAMEOVER');
        }
    };

    const spawnParticles = (x: number, y: number, color: string, count: number) => {
        for(let i=0; i<count; i++) {
            particles.current.push({
                x, y,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10,
                life: 1.0,
                color
            });
        }
    };

    // --- RENDER LOOP ---
    const update = () => {
        if (view !== 'FIGHT') return;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        // 1. LOGIC
        // Player Input
        const inputs = {
            l: keys.current['ArrowLeft'] || keys.current['a'],
            r: keys.current['ArrowRight'] || keys.current['d'],
            u: keys.current['ArrowUp'] || keys.current['w'],
            d: keys.current['ArrowDown'] || keys.current['s']
        };
        
        updatePhysics(p1.current, inputs);
        
        // Actions
        if (keys.current[' '] || keys.current['j']) triggerAttack(p1.current, 'PUNCH'); // A
        if (keys.current['Shift'] || keys.current['k']) triggerAttack(p1.current, 'KICK'); // B
        if (keys.current['z'] || keys.current['l']) triggerAttack(p1.current, 'HEAVY'); // X
        if (keys.current['x'] || keys.current[';']) triggerAttack(p1.current, 'SPECIAL'); // Y

        // AI
        aiLogic();
        updatePhysics(p2.current);

        // Hits
        checkHit(p1.current, p2.current, p1Config);
        checkHit(p2.current, p1.current, p2Config);

        // Win/Lose Check
        if (p1.current.action === 'DEAD' && view === 'FIGHT') setTimeout(() => setView('LOSE'), 1000);
        if (p2.current.action === 'DEAD' && view === 'FIGHT') setTimeout(() => setView('WIN'), 1000);

        // Projectiles
        for(let i=projectiles.current.length-1; i>=0; i--) {
            const p = projectiles.current[i];
            p.x += p.vx;
            
            const target = p.owner === 'P1' ? p2.current : p1.current;
            if (Math.abs(p.x - target.x) < 30 && Math.abs(p.y - (target.y - 40)) < 40) {
                takeDamage(target, 15);
                spawnParticles(target.x, target.y-40, '#0ff', 15);
                projectiles.current.splice(i, 1);
            } else if (p.x < 0 || p.x > 800) {
                projectiles.current.splice(i, 1);
            }
        }

        // Shake
        if (shake.current > 0) shake.current *= 0.9;
        if (shake.current < 0.5) shake.current = 0;

        // 2. RENDER
        ctx.fillStyle = '#050505';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Grid Floor
        ctx.save();
        ctx.translate((Math.random()-0.5)*shake.current, (Math.random()-0.5)*shake.current);

        // Background
        const grad = ctx.createLinearGradient(0,0,0,600);
        grad.addColorStop(0, '#111'); grad.addColorStop(1, '#222');
        ctx.fillStyle = grad; ctx.fillRect(0,0,800,600);
        
        // Grid
        ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
        ctx.beginPath();
        for(let x=0; x<=800; x+=50) { ctx.moveTo(x, GROUND_Y); ctx.lineTo(x + (x-400), 600); }
        ctx.moveTo(0, GROUND_Y); ctx.lineTo(800, GROUND_Y);
        ctx.stroke();

        // Draw Fighters
        drawProceduralFighter(ctx, p1.current, p1Config.color, p1Config.glow);
        drawProceduralFighter(ctx, p2.current, p2Config.color, p2Config.glow);

        // Particles
        particles.current.forEach((p, i) => {
            p.x += p.vx; p.y += p.vy; p.life -= 0.05;
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x, p.y, 4, 4);
            if (p.life <= 0) particles.current.splice(i, 1);
        });
        ctx.globalAlpha = 1;

        // Projectiles
        projectiles.current.forEach(p => {
            ctx.shadowBlur = 20; ctx.shadowColor = p.owner === 'P1' ? p1Config.glow : p2Config.glow;
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, Math.PI*2); ctx.fill();
            ctx.shadowBlur = 0;
        });

        ctx.restore();
        reqRef.current = requestAnimationFrame(update);
    };

    // --- PROCEDURAL ANIMATION (Inverse Kinematics) ---
    const drawProceduralFighter = (ctx: CanvasRenderingContext2D, s: FighterState, color: string, glow: string) => {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.scale(s.facing, 1); // Mirror for P2

        ctx.strokeStyle = color;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowBlur = 10;
        ctx.shadowColor = glow;

        // 1. Define Targets for Hands/Feet based on Action
        let t = s.frame;
        let hipY = -40;
        let headY = -75;
        
        // Base Stance
        let footL = { x: 20, y: 0 };
        let footR = { x: -20, y: 0 };
        let handL = { x: 20, y: -50 };
        let handR = { x: -20, y: -50 };

        // Animation Modifiers
        if (s.action === 'IDLE') {
            const breathe = Math.sin(Date.now() / 200) * 2;
            hipY += breathe;
            headY += breathe;
            handL.y += breathe + 5;
            handR.y += breathe + 5;
        } else if (s.action === 'WALK') {
            const walkCycle = Date.now() / 100;
            footL.x = Math.sin(walkCycle) * 30;
            footR.x = Math.sin(walkCycle + Math.PI) * 30;
            footL.y = -Math.abs(Math.cos(walkCycle) * 10);
            footR.y = -Math.abs(Math.cos(walkCycle + Math.PI) * 10);
            hipY -= 2;
        } else if (s.action === 'JUMP') {
            footL = {x: 10, y: -20}; // Tuck legs
            footR = {x: -10, y: -30};
            handL = {x: -10, y: -80}; // Arms up
            handR = {x: 10, y: -80};
        } else if (s.action === 'PUNCH') {
            // Extend Hand R
            const extend = Math.sin(Math.min(Math.PI, t * 0.3)) * 60;
            handR.x = 20 + extend;
            handR.y = -50;
            // Twist body
            footR.x += 10;
        } else if (s.action === 'KICK') {
            // Extend Foot R
            const extend = Math.sin(Math.min(Math.PI, t * 0.2)) * 50;
            footR.x = 20 + extend;
            footR.y = -40;
            hipY -= 5; // Balance
        }

        const hip = { x: 0, y: hipY };
        const shoulder = { x: 0, y: headY + 15 };

        // 2. IK Solvers for Limbs (2-Segment)
        // Draws: Start -> Joint -> End
        const drawLimb = (start: {x:number, y:number}, end: {x:number, y:number}, bendDir: number, len1: number, len2: number) => {
            const dx = end.x - start.x;
            const dy = end.y - start.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            // Clamp distance to max reach
            const maxReach = len1 + len2 - 1; // -1 to always have slight bend
            if (dist > maxReach) {
                // Pull end closer if out of reach
                const ratio = maxReach / dist;
                end.x = start.x + dx * ratio;
                end.y = start.y + dy * ratio;
            }
            
            // Calculate joint position
            const a = len1;
            const b = len2;
            const c = Math.min(dist, a + b);
            
            const angleA = Math.acos((b*b + c*c - a*a) / (2*b*c)) || 0;
            const angleC = Math.acos((a*a + c*c - b*b) / (2*a*c)) || 0;
            
            const baseAngle = Math.atan2(dy, dx);
            const jointAngle = baseAngle + (angleC * bendDir); // Bend direction
            
            const jointX = start.x + Math.cos(jointAngle) * a;
            const jointY = start.y + Math.sin(jointAngle) * a;

            // Draw Segments
            ctx.beginPath();
            ctx.moveTo(start.x, start.y);
            ctx.lineTo(jointX, jointY);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(jointX, jointY);
            ctx.lineTo(end.x, end.y);
            ctx.stroke();

            // Draw Joint
            ctx.fillStyle = color;
            ctx.beginPath(); ctx.arc(jointX, jointY, 3, 0, Math.PI*2); ctx.fill();
        };

        // Legs
        drawLimb(hip, footL, 1, 25, 25); // Front Leg
        drawLimb(hip, footR, -1, 25, 25); // Back Leg

        // Spine
        ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(shoulder.x, shoulder.y); ctx.stroke();

        // Arms
        drawLimb(shoulder, handL, -1, 20, 20); // Back Arm
        drawLimb(shoulder, handR, 1, 20, 20); // Front Arm

        // Head
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(shoulder.x, headY, 10, 0, Math.PI*2); ctx.fill();
        ctx.stroke();
        // Eye (Visor)
        ctx.fillStyle = '#fff';
        ctx.fillRect(shoulder.x + 4, headY - 3, 6, 4);

        ctx.restore();
    };

    useEffect(() => {
        if (view === 'FIGHT') reqRef.current = requestAnimationFrame(update);
        return () => cancelAnimationFrame(reqRef.current);
    }, [view]);

    return (
        <div className="w-full h-full bg-black flex flex-col relative overflow-hidden">
            {view === 'SELECT' && (
                <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center z-20 animate-in zoom-in">
                    <h1 className="text-6xl font-black text-white mb-4 italic text-shadow-neon">CYBER FIGHTER</h1>
                    
                    <div className="flex gap-4 mb-8 bg-black/50 p-4 rounded-xl border border-white/10">
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-bold text-gray-400">DIFFICULTY</label>
                            <div className="flex gap-2">
                                {['EASY', 'MEDIUM', 'HARD'].map(d => (
                                    <button 
                                        key={d}
                                        onClick={() => setDifficulty(d as any)}
                                        className={`px-3 py-1 rounded text-xs font-bold border ${difficulty===d ? 'bg-white text-black' : 'bg-transparent text-white border-gray-600'}`}
                                    >
                                        {d}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-bold text-gray-400">MODE</label>
                            <div className="flex gap-2">
                                {['ARCADE', 'TRAINING'].map(m => (
                                    <button 
                                        key={m}
                                        onClick={() => setGameMode(m as any)}
                                        className={`px-3 py-1 rounded text-xs font-bold border ${gameMode===m ? 'bg-yellow-500 text-black' : 'bg-transparent text-white border-gray-600'}`}
                                    >
                                        {m}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-8">
                        {FIGHTERS.map(f => (
                            <button key={f.id} onClick={() => startFight(f)} className="group">
                                <div className="w-32 h-48 border-4 border-white/20 group-hover:border-white bg-black rounded-xl flex items-center justify-center transition-all">
                                    <div className="w-20 h-20 rounded-full" style={{backgroundColor: f.color, boxShadow: `0 0 30px ${f.glow}`}} />
                                </div>
                                <p className="mt-2 text-white font-bold">{f.name}</p>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {view === 'PAUSE' && (
                <div className="absolute inset-0 bg-black/80 z-30 flex flex-col items-center justify-center animate-in fade-in">
                     <h2 className="text-4xl font-black text-white mb-8">PAUSED</h2>
                     <div className="bg-slate-800 p-6 rounded-xl border border-white/20 mb-6 max-w-md">
                         <h3 className="text-xl font-bold text-yellow-400 mb-4">MOVE LIST</h3>
                         <ul className="text-sm space-y-2 text-gray-300 font-mono">
                             <li><span className="font-bold text-white">PUNCH:</span> A / J</li>
                             <li><span className="font-bold text-white">KICK:</span> B / K</li>
                             <li><span className="font-bold text-white">HEAVY:</span> X / L</li>
                             <li><span className="font-bold text-white">BLOCK:</span> Hold BACK</li>
                             <li className="pt-2 border-t border-gray-600"><span className="font-bold text-cyan-400">SPECIAL:</span> Y / ; (Requires 100% Energy)</li>
                         </ul>
                     </div>
                     <div className="flex gap-4">
                         <button onClick={() => setView('FIGHT')} className="px-8 py-3 bg-white text-black font-bold rounded">RESUME</button>
                         <button onClick={() => setView('SELECT')} className="px-8 py-3 bg-red-600 text-white font-bold rounded">EXIT</button>
                     </div>
                </div>
            )}

            {view === 'FIGHT' && (
                <>
                    {/* HUD */}
                    <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start z-10">
                         {/* P1 */}
                         <div className="w-[40%]">
                             <div className="text-white font-black text-2xl italic">{p1Config.name}</div>
                             <div className="w-full h-6 bg-gray-800 skew-x-[-20deg] border-2 border-white overflow-hidden">
                                 <div className="h-full bg-yellow-400 transition-all duration-100" style={{width: `${Math.max(0, p1.current.hp)}%`}} />
                             </div>
                             <div className="mt-1 w-[80%] h-2 bg-gray-800 skew-x-[-20deg]">
                                 <div className="h-full bg-blue-500 transition-all" style={{width: `${p1.current.energy}%`}} />
                             </div>
                         </div>

                         {/* VS / Pause */}
                         <div className="flex flex-col items-center">
                             <div className="text-4xl font-black text-white italic">VS</div>
                             <button onClick={() => setView('PAUSE')} className="mt-2 text-xs border border-white/30 px-2 rounded hover:bg-white/10 text-gray-400">PAUSE</button>
                         </div>

                         {/* P2 */}
                         <div className="w-[40%] text-right">
                             <div className="text-white font-black text-2xl italic">{p2Config.name}</div>
                             <div className="w-full h-6 bg-gray-800 skew-x-[20deg] border-2 border-white overflow-hidden">
                                 <div className="h-full bg-red-500 transition-all duration-100" style={{width: `${Math.max(0, p2.current.hp)}%`}} />
                             </div>
                         </div>
                    </div>

                    <canvas ref={canvasRef} width={800} height={600} className="w-full h-full bg-gray-900" />
                    
                    {/* Mobile Controls Hint */}
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs text-white/30 font-mono pointer-events-none">
                        A=PUNCH | B=KICK | X=HEAVY | Y=SPECIAL
                    </div>
                </>
            )}

            {(view === 'WIN' || view === 'LOSE') && (
                <div className="absolute inset-0 bg-black/90 z-30 flex flex-col items-center justify-center animate-in zoom-in">
                    <h1 className={`text-8xl font-black italic mb-8 ${view==='WIN'?'text-green-500':'text-red-600'}`}>
                        {view === 'WIN' ? 'YOU WIN' : 'YOU LOSE'}
                    </h1>
                    <button onClick={() => setView('SELECT')} className="px-12 py-4 bg-white text-black font-black text-2xl rounded hover:scale-110 transition-transform">
                        NEXT FIGHT
                    </button>
                </div>
            )}
        </div>
    );
};
