
import React, { useRef, useState, useEffect } from 'react';

const FONTS = ['Inter', 'Courier New', 'Times New Roman', 'Arial', 'Georgia'];
const THEMES = {
    CYBER: { bg: 'bg-slate-950', paper: 'bg-slate-900 text-green-400 font-mono', ui: 'bg-slate-800 border-slate-700' },
    LIGHT: { bg: 'bg-gray-200', paper: 'bg-white text-black font-serif', ui: 'bg-gray-100 border-gray-300' },
    PARCHMENT: { bg: 'bg-amber-900', paper: 'bg-[#fdf6e3] text-[#5c4033]', ui: 'bg-[#e6dbb9] border-[#d4c4a8]' }
};

export const CrystalDocs: React.FC = () => {
    const editorRef = useRef<HTMLDivElement>(null);
    const [filename, setFilename] = useState('Untitled.txt');
    const [theme, setTheme] = useState<keyof typeof THEMES>('CYBER');
    const [coins, setCoins] = useState(300);
    const [stats, setStats] = useState({ words: 0, chars: 0 });
    const [activeFormat, setActiveFormat] = useState<string[]>([]);

    useEffect(() => {
        loadDoc();
        // Ensure focus
        if (editorRef.current) editorRef.current.focus();
    }, []);

    const handleInput = () => {
        if (!editorRef.current) return;
        const text = editorRef.current.innerText || '';
        setStats({
            chars: text.length,
            words: text.trim() === '' ? 0 : text.trim().split(/\s+/).length
        });
        // Detect active styles? Hard with contentEditable without selection change listener
    };

    const execCmd = (cmd: string, val?: string) => {
        document.execCommand(cmd, false, val);
        if (editorRef.current) editorRef.current.focus();
        
        // Update active state for UI feedback
        if (['bold', 'italic', 'underline'].includes(cmd)) {
            if (document.queryCommandState(cmd)) {
                setActiveFormat(prev => [...prev, cmd]);
            } else {
                setActiveFormat(prev => prev.filter(c => c !== cmd));
            }
        }
    };

    const saveDoc = () => {
        if (editorRef.current) {
            localStorage.setItem('crystal_doc_' + filename, editorRef.current.innerHTML);
            alert(`Saved ${filename} to LocalStorage`);
        }
    };

    const loadDoc = () => {
        const data = localStorage.getItem('crystal_doc_' + filename);
        if (data && editorRef.current) {
            editorRef.current.innerHTML = data;
            handleInput();
        }
    };

    const exportDoc = () => {
        if (!editorRef.current) return;
        const text = editorRef.current.innerText;
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    };

    const buyTheme = (t: keyof typeof THEMES) => {
        if (coins >= 100) {
            setCoins(c => c - 100);
            setTheme(t);
        } else {
            alert("Insufficient Funds!");
        }
    };

    return (
        <div className={`w-full h-full flex flex-col ${THEMES[theme].bg} transition-colors duration-500`}>
            
            {/* TOP TOOLBAR (RIBBON) */}
            <div className={`h-16 flex items-center px-4 gap-4 border-b ${THEMES[theme].ui} shadow-md z-10`}>
                {/* File Controls */}
                <div className="flex items-center gap-2 pr-4 border-r border-gray-500/20">
                    <input 
                        value={filename} 
                        onChange={e => setFilename(e.target.value)}
                        className="bg-black/20 border border-white/10 rounded px-2 py-1 text-xs w-32 text-white"
                    />
                    <button onClick={saveDoc} className="text-lg hover:scale-110 transition-transform" title="Save">💾</button>
                    <button onClick={exportDoc} className="text-lg hover:scale-110 transition-transform" title="Export">📥</button>
                </div>

                {/* Formatting */}
                <div className="flex gap-1 pr-4 border-r border-gray-500/20">
                    <button onClick={() => execCmd('bold')} className="w-8 h-8 rounded hover:bg-black/20 font-bold">B</button>
                    <button onClick={() => execCmd('italic')} className="w-8 h-8 rounded hover:bg-black/20 italic">I</button>
                    <button onClick={() => execCmd('underline')} className="w-8 h-8 rounded hover:bg-black/20 underline">U</button>
                </div>

                {/* Alignment */}
                <div className="flex gap-1 pr-4 border-r border-gray-500/20">
                    <button onClick={() => execCmd('justifyLeft')} className="w-8 h-8 rounded hover:bg-black/20">⇤</button>
                    <button onClick={() => execCmd('justifyCenter')} className="w-8 h-8 rounded hover:bg-black/20">↔</button>
                    <button onClick={() => execCmd('justifyRight')} className="w-8 h-8 rounded hover:bg-black/20">⇥</button>
                </div>

                {/* Lists & Indent */}
                <div className="flex gap-1 pr-4 border-r border-gray-500/20">
                    <button onClick={() => execCmd('insertUnorderedList')} className="w-8 h-8 rounded hover:bg-black/20">•</button>
                    <button onClick={() => execCmd('insertOrderedList')} className="w-8 h-8 rounded hover:bg-black/20">1.</button>
                </div>

                {/* Fonts */}
                <select onChange={(e) => execCmd('fontName', e.target.value)} className="bg-black/20 border border-white/10 rounded px-2 py-1 text-xs text-white">
                    {FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>

                {/* Theme Toggle */}
                <div className="ml-auto flex gap-2">
                    <div className="text-yellow-500 font-bold text-xs mt-2">{coins} 🪙</div>
                    {Object.keys(THEMES).map(t => (
                        <button 
                            key={t} 
                            onClick={() => t === 'CYBER' ? setTheme(t) : buyTheme(t as any)}
                            className={`px-2 py-1 text-[10px] font-bold rounded border ${theme===t ? 'bg-white text-black' : 'bg-transparent text-gray-500'}`}
                        >
                            {t}
                        </button>
                    ))}
                </div>
            </div>

            {/* EDITOR AREA */}
            <div className="flex-1 overflow-auto flex justify-center p-8 cursor-text" onClick={() => editorRef.current?.focus()}>
                <div 
                    ref={editorRef}
                    contentEditable
                    onInput={handleInput}
                    className={`w-[800px] min-h-[1000px] shadow-2xl p-12 outline-none ${THEMES[theme].paper}`}
                    style={{ boxShadow: '0 0 50px rgba(0,0,0,0.5)' }}
                >
                    {/* Content goes here */}
                    <h1>Welcome to Crystal Docs</h1>
                    <p>Start typing your masterpiece...</p>
                </div>
            </div>

            {/* STATUS BAR */}
            <div className={`h-8 flex items-center justify-between px-4 text-xs font-mono text-gray-500 ${THEMES[theme].ui} border-t`}>
                <span>Words: {stats.words} | Chars: {stats.chars}</span>
                <span>Crystal OS v2.0</span>
            </div>
        </div>
    );
};
