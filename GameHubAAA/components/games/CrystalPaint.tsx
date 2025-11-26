
import React, { useRef, useEffect, useState } from 'react';

type Tool = 'PEN' | 'ERASER' | 'LINE' | 'RECT' | 'CIRCLE' | 'TEXT' | 'FILL' | 'GLOW_PEN';

export const CrystalPaint: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const tempCanvasRef = useRef<HTMLCanvasElement>(null); // For previewing shapes
    const [tool, setTool] = useState<Tool>('PEN');
    const [color, setColor] = useState('#ffffff');
    const [size, setSize] = useState(5);
    const [isDrawing, setIsDrawing] = useState(false);
    const [startPos, setStartPos] = useState({ x: 0, y: 0 });
    const [history, setHistory] = useState<ImageData[]>([]);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const [textInput, setTextInput] = useState('');
    const [showTextInput, setShowTextInput] = useState(false);
    const [textPos, setTextPos] = useState({ x: 0, y: 0 });
    const [coins, setCoins] = useState(200);

    // Initialize Canvas
    useEffect(() => {
        const canvas = canvasRef.current;
        const tempCanvas = tempCanvasRef.current;
        if (!canvas || !tempCanvas) return;
        
        // Set resolution
        canvas.width = 800;
        canvas.height = 600;
        tempCanvas.width = 800;
        tempCanvas.height = 600;
        
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            saveHistory();
        }
    }, []);

    const saveHistory = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        
        // Slice history if we undid
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(data);
        
        // Cap history
        if (newHistory.length > 20) newHistory.shift();
        
        setHistory(newHistory);
        setHistoryIndex(newHistory.length - 1);
    };

    const undo = () => {
        if (historyIndex > 0) {
            const newIndex = historyIndex - 1;
            setHistoryIndex(newIndex);
            const canvas = canvasRef.current;
            const ctx = canvas?.getContext('2d');
            if (ctx && canvas) {
                ctx.putImageData(history[newIndex], 0, 0);
            }
        }
    };

    // Mouse Handlers
    const getPos = (e: React.MouseEvent) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        // Scale for canvas resolution vs display size
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    };

    const startDrawing = (e: React.MouseEvent) => {
        const { x, y } = getPos(e);
        setStartPos({ x, y });
        setIsDrawing(true);

        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) return;

        if (tool === 'PEN' || tool === 'ERASER' || tool === 'GLOW_PEN') {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = size;
            
            if (tool === 'ERASER') {
                ctx.globalCompositeOperation = 'destination-out'; // Transparent eraser
                // Or stick to black painting for simplicity in this OS
                ctx.globalCompositeOperation = 'source-over';
                ctx.strokeStyle = '#000000';
            } else {
                ctx.globalCompositeOperation = 'source-over';
                ctx.strokeStyle = color;
                if (tool === 'GLOW_PEN') {
                    ctx.shadowBlur = 20;
                    ctx.shadowColor = color;
                } else {
                    ctx.shadowBlur = 0;
                }
            }
        } else if (tool === 'FILL') {
            floodFill(Math.floor(x), Math.floor(y), color);
            setIsDrawing(false); // Instant action
        } else if (tool === 'TEXT') {
            setTextPos({ x, y });
            setShowTextInput(true);
            setIsDrawing(false);
        }
    };

    const draw = (e: React.MouseEvent) => {
        if (!isDrawing) return;
        const { x, y } = getPos(e);
        const ctx = canvasRef.current?.getContext('2d');
        const tempCtx = tempCanvasRef.current?.getContext('2d');
        if (!ctx || !tempCtx) return;

        if (tool === 'PEN' || tool === 'ERASER' || tool === 'GLOW_PEN') {
            ctx.lineTo(x, y);
            ctx.stroke();
        } else {
            // Shape Preview on Temp Canvas
            tempCtx.clearRect(0, 0, 800, 600);
            tempCtx.strokeStyle = color;
            tempCtx.lineWidth = size;
            tempCtx.beginPath();

            if (tool === 'LINE') {
                tempCtx.moveTo(startPos.x, startPos.y);
                tempCtx.lineTo(x, y);
            } else if (tool === 'RECT') {
                tempCtx.rect(startPos.x, startPos.y, x - startPos.x, y - startPos.y);
            } else if (tool === 'CIRCLE') {
                const radius = Math.hypot(x - startPos.x, y - startPos.y);
                tempCtx.arc(startPos.x, startPos.y, radius, 0, Math.PI * 2);
            }
            tempCtx.stroke();
        }
    };

    const stopDrawing = (e: React.MouseEvent) => {
        if (!isDrawing) return;
        setIsDrawing(false);
        const { x, y } = getPos(e);

        const ctx = canvasRef.current?.getContext('2d');
        const tempCtx = tempCanvasRef.current?.getContext('2d');
        if (!ctx || !tempCtx) return;

        if (tool !== 'PEN' && tool !== 'ERASER' && tool !== 'GLOW_PEN' && tool !== 'FILL') {
            // Commit Temp to Main
            ctx.strokeStyle = color;
            ctx.lineWidth = size;
            ctx.beginPath();
            if (tool === 'LINE') {
                ctx.moveTo(startPos.x, startPos.y);
                ctx.lineTo(x, y);
            } else if (tool === 'RECT') {
                ctx.rect(startPos.x, startPos.y, x - startPos.x, y - startPos.y);
            } else if (tool === 'CIRCLE') {
                const radius = Math.hypot(x - startPos.x, y - startPos.y);
                ctx.arc(startPos.x, startPos.y, radius, 0, Math.PI * 2);
            }
            ctx.stroke();
            // Clear temp
            tempCtx.clearRect(0, 0, 800, 600);
        }
        
        ctx.shadowBlur = 0; // Reset glow
        saveHistory();
    };

    // Flood Fill Algo
    const floodFill = (startX: number, startY: number, fillColor: string) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Parse hex color to r,g,b
        const r = parseInt(fillColor.slice(1, 3), 16);
        const g = parseInt(fillColor.slice(3, 5), 16);
        const b = parseInt(fillColor.slice(5, 7), 16);
        
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;
        
        const startPos = (startY * canvas.width + startX) * 4;
        const startR = data[startPos];
        const startG = data[startPos + 1];
        const startB = data[startPos + 2];
        const startA = data[startPos + 3];

        if (startR === r && startG === g && startB === b && startA === 255) return; // Same color

        const matchStartColor = (pos: number) => {
            return data[pos] === startR && data[pos+1] === startG && data[pos+2] === startB && data[pos+3] === startA;
        };

        const colorPixel = (pos: number) => {
            data[pos] = r;
            data[pos+1] = g;
            data[pos+2] = b;
            data[pos+3] = 255;
        };

        const stack = [[startX, startY]];

        while (stack.length) {
            const pop = stack.pop();
            if (!pop) break;
            const x = pop[0];
            let y = pop[1];
            let pixelPos = (y * canvas.width + x) * 4;
            
            while (y >= 0 && matchStartColor(pixelPos)) {
                y--;
                pixelPos -= canvas.width * 4;
            }
            pixelPos += canvas.width * 4;
            y++;
            
            let reachLeft = false;
            let reachRight = false;
            
            while (y < canvas.height && matchStartColor(pixelPos)) {
                colorPixel(pixelPos);
                
                if (x > 0) {
                    if (matchStartColor(pixelPos - 4)) {
                        if (!reachLeft) { stack.push([x - 1, y]); reachLeft = true; }
                    } else if (reachLeft) {
                        reachLeft = false;
                    }
                }
                
                if (x < canvas.width - 1) {
                    if (matchStartColor(pixelPos + 4)) {
                        if (!reachRight) { stack.push([x + 1, y]); reachRight = true; }
                    } else if (reachRight) {
                        reachRight = false;
                    }
                }
                
                y++;
                pixelPos += canvas.width * 4;
            }
        }
        ctx.putImageData(imgData, 0, 0);
        saveHistory();
    };

    const insertText = () => {
        if (!textInput) return;
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) return;
        
        ctx.font = `${size * 5}px sans-serif`;
        ctx.fillStyle = color;
        ctx.fillText(textInput, textPos.x, textPos.y);
        
        setShowTextInput(false);
        setTextInput('');
        saveHistory();
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const ctx = canvasRef.current?.getContext('2d');
                if (!ctx) return;
                // Center image
                const x = (800 - img.width) / 2;
                const y = (600 - img.height) / 2;
                ctx.drawImage(img, Math.max(0, x), Math.max(0, y), Math.min(800, img.width), Math.min(600, img.height));
                saveHistory();
            };
            img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
    };

    const downloadImage = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const link = document.createElement('a');
        link.download = 'crystal-art.png';
        link.href = canvas.toDataURL();
        link.click();
    };

    const buyGlowPen = () => {
        if (coins >= 100) {
            setCoins(c => c - 100);
            setTool('GLOW_PEN');
        } else {
            alert("Need 100 Coins!");
        }
    };

    return (
        <div className="w-full h-full bg-slate-900 flex flex-col items-center relative overflow-hidden">
            {/* TOOLBAR TOP */}
            <div className="w-full bg-slate-800 p-2 flex justify-between items-center border-b border-white/10 z-20">
                <div className="flex items-center gap-4">
                    <div className="text-xl font-black text-fuchsia-400 italic mr-4">CRYSTAL PAINT</div>
                    
                    {/* Basic Tools */}
                    <div className="flex bg-black/30 rounded-lg p-1 gap-1">
                        <button onClick={() => setTool('PEN')} className={`p-2 rounded ${tool==='PEN'?'bg-blue-600 text-white':'text-gray-400 hover:text-white'}`}>✏️</button>
                        <button onClick={() => setTool('ERASER')} className={`p-2 rounded ${tool==='ERASER'?'bg-blue-600 text-white':'text-gray-400 hover:text-white'}`}>🧹</button>
                        <button onClick={() => setTool('FILL')} className={`p-2 rounded ${tool==='FILL'?'bg-blue-600 text-white':'text-gray-400 hover:text-white'}`}>🪣</button>
                        <button onClick={() => setTool('TEXT')} className={`p-2 rounded ${tool==='TEXT'?'bg-blue-600 text-white':'text-gray-400 hover:text-white'}`}>T</button>
                    </div>

                    {/* Shapes */}
                    <div className="flex bg-black/30 rounded-lg p-1 gap-1">
                        <button onClick={() => setTool('RECT')} className={`p-2 rounded ${tool==='RECT'?'bg-blue-600 text-white':'text-gray-400 hover:text-white'}`}>⬜</button>
                        <button onClick={() => setTool('CIRCLE')} className={`p-2 rounded ${tool==='CIRCLE'?'bg-blue-600 text-white':'text-gray-400 hover:text-white'}`}>⚪</button>
                        <button onClick={() => setTool('LINE')} className={`p-2 rounded ${tool==='LINE'?'bg-blue-600 text-white':'text-gray-400 hover:text-white'}`}>📏</button>
                    </div>
                    
                    {/* Color & Size */}
                    <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-8 h-8 bg-transparent border-none cursor-pointer" />
                    <input type="range" min="1" max="50" value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-24" />
                </div>

                <div className="flex items-center gap-4">
                    <div className="text-yellow-400 font-bold">{coins} 🪙</div>
                    <button onClick={undo} className="text-gray-400 hover:text-white text-xl">↩️</button>
                    <label className="cursor-pointer bg-slate-700 px-3 py-1 rounded text-xs font-bold text-white hover:bg-slate-600">
                        IMPORT IMG
                        <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                    </label>
                    <button onClick={downloadImage} className="bg-green-600 px-3 py-1 rounded text-xs font-bold text-white hover:bg-green-500">SAVE PNG</button>
                </div>
            </div>

            {/* WORKSPACE */}
            <div className="flex-1 flex items-center justify-center bg-slate-950 relative overflow-auto w-full p-4 cursor-crosshair">
                <div className="relative shadow-2xl border border-slate-800 bg-black">
                    <canvas 
                        ref={canvasRef} 
                        onMouseDown={startDrawing} 
                        onMouseMove={draw} 
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                        className="block"
                    />
                    {/* Overlay Canvas for Shapes/Preview */}
                    <canvas 
                        ref={tempCanvasRef}
                        className="absolute top-0 left-0 pointer-events-none"
                    />

                    {/* Text Input Overlay */}
                    {showTextInput && (
                        <div 
                            className="absolute bg-black/80 p-2 rounded border border-white/20 flex gap-2"
                            style={{ left: textPos.x, top: textPos.y }}
                        >
                            <input 
                                autoFocus 
                                value={textInput} 
                                onChange={(e) => setTextInput(e.target.value)} 
                                className="bg-transparent text-white border-b border-white/50 outline-none"
                                placeholder="Type here..."
                            />
                            <button onClick={insertText} className="text-green-400 font-bold">OK</button>
                            <button onClick={() => setShowTextInput(false)} className="text-red-400 font-bold">X</button>
                        </div>
                    )}
                </div>
            </div>

            {/* PREMIUM TOOLS BOTTOM */}
            <div className="w-full bg-slate-900 border-t border-white/5 p-2 flex justify-center gap-4">
                <button 
                    onClick={buyGlowPen}
                    className={`px-6 py-2 rounded-full border-2 flex items-center gap-2 font-bold transition-all
                        ${tool === 'GLOW_PEN' ? 'bg-fuchsia-600 border-fuchsia-400 shadow-[0_0_15px_#d946ef] text-white' : 'border-slate-600 text-gray-400 hover:border-fuchsia-500 hover:text-white'}
                    `}
                >
                    <span>✨</span> NEON BRUSH {tool !== 'GLOW_PEN' && '(100 🪙)'}
                </button>
            </div>
        </div>
    );
};
