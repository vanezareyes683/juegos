
import React, { useEffect, useState, useRef } from 'react';

interface Props {
    mode?: 'DPAD' | 'JOYSTICK';
    onToggleMode?: () => void;
}

// Maps touch interactions to KeyboardEvents for compatibility with all games
export const MobileControls: React.FC<Props> = ({ mode = 'DPAD', onToggleMode }) => {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [stickPos, setStickPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  
  const stickBaseRef = useRef<HTMLDivElement>(null);
  const activeKeysRef = useRef<Set<string>>(new Set());

  const triggerKey = (key: string, type: 'keydown' | 'keyup') => {
    if (type === 'keydown') {
        if (!activeKeysRef.current.has(key)) {
            if (window.navigator && window.navigator.vibrate) window.navigator.vibrate(5);
            activeKeysRef.current.add(key);
            setActiveKey(key);
            
            const event = new KeyboardEvent('keydown', {
                key: key,
                code: key === ' ' ? 'Space' : key === 'Shift' ? 'ShiftLeft' : key === 'z' ? 'KeyZ' : key === 'x' ? 'KeyX' : key,
                bubbles: true
            });
            window.dispatchEvent(event);
        }
    } else {
        if (activeKeysRef.current.has(key)) {
            activeKeysRef.current.delete(key);
            setActiveKey(null);
            
            const event = new KeyboardEvent('keyup', {
                key: key,
                code: key === ' ' ? 'Space' : key === 'Shift' ? 'ShiftLeft' : key === 'z' ? 'KeyZ' : key === 'x' ? 'KeyX' : key,
                bubbles: true
            });
            window.dispatchEvent(event);
        }
    }
  };

  // --- BUTTON HANDLERS ---
  const handleBtnStart = (key: string) => (e: React.TouchEvent) => {
      e.preventDefault();
      triggerKey(key, 'keydown');
  };

  const handleBtnEnd = (key: string) => (e: React.TouchEvent) => {
      e.preventDefault();
      triggerKey(key, 'keyup');
  };

  // --- JOYSTICK LOGIC ---
  const handleStickStart = (e: React.TouchEvent) => {
      e.preventDefault();
      setIsDragging(true);
      updateStick(e.touches[0]);
  };

  const handleStickMove = (e: React.TouchEvent) => {
      if (!isDragging) return;
      updateStick(e.touches[0]);
  };

  const handleStickEnd = (e: React.TouchEvent) => {
      setIsDragging(false);
      setStickPos({ x: 0, y: 0 });
      // Release all direction keys
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].forEach(k => triggerKey(k, 'keyup'));
  };

  const updateStick = (touch: React.Touch) => {
      if (!stickBaseRef.current) return;
      const rect = stickBaseRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const maxDist = 40;
      let dx = touch.clientX - centerX;
      let dy = touch.clientY - centerY;
      
      const dist = Math.sqrt(dx*dx + dy*dy);
      if (dist > maxDist) {
          dx = (dx / dist) * maxDist;
          dy = (dy / dist) * maxDist;
      }

      setStickPos({ x: dx, y: dy });

      // Map to Keys
      // Threshold for activation
      const threshold = 15;
      
      if (dy < -threshold) triggerKey('ArrowUp', 'keydown'); else triggerKey('ArrowUp', 'keyup');
      if (dy > threshold) triggerKey('ArrowDown', 'keydown'); else triggerKey('ArrowDown', 'keyup');
      if (dx < -threshold) triggerKey('ArrowLeft', 'keydown'); else triggerKey('ArrowLeft', 'keyup');
      if (dx > threshold) triggerKey('ArrowRight', 'keydown'); else triggerKey('ArrowRight', 'keyup');
  };

  return (
    <div className="absolute inset-0 w-full h-full flex justify-between items-end px-4 pb-6 z-50 select-none bg-gradient-to-t from-black/80 to-transparent pointer-events-none">
        
        {/* SETTINGS TOGGLE (Top Center of Control Area) */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 pointer-events-auto">
            <button onClick={onToggleMode} className="bg-white/20 px-3 py-1 rounded-full text-[10px] font-bold backdrop-blur text-white border border-white/10">
                {mode === 'DPAD' ? 'SWITCH TO JOYSTICK 🕹️' : 'SWITCH TO D-PAD ✚'}
            </button>
        </div>

        {/* LEFT CONTROLLER (MOVEMENT) */}
        <div className="relative w-40 h-40 pointer-events-auto flex items-center justify-center">
            
            {mode === 'DPAD' ? (
                <div className="w-36 h-36 bg-white/5 rounded-full border border-white/10 backdrop-blur-sm relative">
                    {/* UP */}
                    <div 
                        className={`absolute top-1 left-1/2 -translate-x-1/2 w-12 h-12 bg-white/10 rounded-t-lg border border-white/20 flex items-center justify-center active:bg-nexus-accent/50 transition-colors ${activeKeysRef.current.has('ArrowUp') ? 'bg-nexus-accent/50' : ''}`}
                        onTouchStart={handleBtnStart('ArrowUp')} onTouchEnd={handleBtnEnd('ArrowUp')}
                    >
                        <span className="text-white text-xl font-bold">▲</span>
                    </div>
                    {/* DOWN */}
                    <div 
                        className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-12 h-12 bg-white/10 rounded-b-lg border border-white/20 flex items-center justify-center active:bg-nexus-accent/50 transition-colors ${activeKeysRef.current.has('ArrowDown') ? 'bg-nexus-accent/50' : ''}`}
                        onTouchStart={handleBtnStart('ArrowDown')} onTouchEnd={handleBtnEnd('ArrowDown')}
                    >
                        <span className="text-white text-xl font-bold">▼</span>
                    </div>
                    {/* LEFT */}
                    <div 
                        className={`absolute left-1 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 rounded-l-lg border border-white/20 flex items-center justify-center active:bg-nexus-accent/50 transition-colors ${activeKeysRef.current.has('ArrowLeft') ? 'bg-nexus-accent/50' : ''}`}
                        onTouchStart={handleBtnStart('ArrowLeft')} onTouchEnd={handleBtnEnd('ArrowLeft')}
                    >
                        <span className="text-white text-xl font-bold">◀</span>
                    </div>
                    {/* RIGHT */}
                    <div 
                        className={`absolute right-1 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 rounded-r-lg border border-white/20 flex items-center justify-center active:bg-nexus-accent/50 transition-colors ${activeKeysRef.current.has('ArrowRight') ? 'bg-nexus-accent/50' : ''}`}
                        onTouchStart={handleBtnStart('ArrowRight')} onTouchEnd={handleBtnEnd('ArrowRight')}
                    >
                        <span className="text-white text-xl font-bold">▶</span>
                    </div>
                    <div className="absolute inset-0 m-auto w-12 h-12 bg-black/30 rounded-full"></div>
                </div>
            ) : (
                <div 
                    ref={stickBaseRef}
                    className="w-32 h-32 rounded-full bg-white/10 border-2 border-white/20 relative backdrop-blur-md"
                    onTouchStart={handleStickStart}
                    onTouchMove={handleStickMove}
                    onTouchEnd={handleStickEnd}
                >
                    {/* Stick Knob */}
                    <div 
                        className="absolute w-14 h-14 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full shadow-lg border-2 border-white/50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-transform duration-75 ease-out"
                        style={{ transform: `translate(calc(-50% + ${stickPos.x}px), calc(-50% + ${stickPos.y}px))` }}
                    ></div>
                </div>
            )}
        </div>

        {/* RIGHT CONTROLLER (ACTIONS) */}
        <div className="relative w-40 h-40 pointer-events-auto">
             {/* Y (Top) - Special */}
             <div 
                className={`absolute top-0 left-1/2 -translate-x-1/2 w-14 h-14 rounded-full border-2 border-yellow-500/50 bg-yellow-900/40 flex items-center justify-center shadow-[0_0_15px_rgba(234,179,8,0.3)] active:bg-yellow-600 active:scale-95 transition-all ${activeKeysRef.current.has('x') ? 'bg-yellow-600 scale-95' : ''}`}
                onTouchStart={handleBtnStart('x')} onTouchEnd={handleBtnEnd('x')}
            >
                <span className="text-yellow-400 font-black text-xl">Y</span>
            </div>

            {/* X (Left) - Attack 2 */}
            <div 
                className={`absolute top-1/2 -translate-y-1/2 left-0 w-14 h-14 rounded-full border-2 border-blue-500/50 bg-blue-900/40 flex items-center justify-center shadow-[0_0_15px_rgba(59,130,246,0.3)] active:bg-blue-600 active:scale-95 transition-all ${activeKeysRef.current.has('z') ? 'bg-blue-600 scale-95' : ''}`}
                onTouchStart={handleBtnStart('z')} onTouchEnd={handleBtnEnd('z')}
            >
                <span className="text-blue-400 font-black text-xl">X</span>
            </div>

            {/* B (Right) - Back/Kick */}
            <div 
                className={`absolute top-1/2 -translate-y-1/2 right-0 w-14 h-14 rounded-full border-2 border-red-500/50 bg-red-900/40 flex items-center justify-center shadow-[0_0_15px_rgba(239,68,68,0.3)] active:bg-red-600 active:scale-95 transition-all ${activeKeysRef.current.has('Shift') ? 'bg-red-600 scale-95' : ''}`}
                onTouchStart={handleBtnStart('Shift')} onTouchEnd={handleBtnEnd('Shift')}
            >
                <span className="text-red-400 font-black text-xl">B</span>
            </div>

            {/* A (Bottom) - Jump/Select */}
            <div 
                className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-14 rounded-full border-2 border-green-500/50 bg-green-900/40 flex items-center justify-center shadow-[0_0_15px_rgba(34,197,94,0.3)] active:bg-green-600 active:scale-95 transition-all ${activeKeysRef.current.has(' ') ? 'bg-green-600 scale-95' : ''}`}
                onTouchStart={handleBtnStart(' ')} onTouchEnd={handleBtnEnd(' ')}
            >
                <span className="text-green-400 font-black text-xl">A</span>
            </div>
        </div>
    </div>
  );
};
