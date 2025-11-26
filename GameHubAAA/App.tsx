
import React, { useState, useEffect, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { GameCard } from './components/GameCard';
import { GameView } from './components/GameView';
import { AiAssistant } from './components/AiAssistant';
import { GameId, ViewState, UserProfile, Language } from './types';
import { GAMES_DATA } from './constants';
import { playSfx } from './services/soundService';

const App: React.FC = () => {
  // State
  const [bootState, setBootState] = useState<'OFF' | 'BIOS' | 'ON'>('OFF');
  const [biosLines, setBiosLines] = useState<string[]>([]);
  
  const [view, setView] = useState<ViewState>('HUB');
  const [activeGameId, setActiveGameId] = useState<GameId | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile>({
    username: 'NeoPlayer_1',
    level: 1,
    xp: 0,
    coins: 500,
    avatarUrl: 'https://picsum.photos/id/64/200/200'
  });
  const [filter, setFilter] = useState('All');
  const [lang, setLang] = useState<Language>('EN');
  const [showStore, setShowStore] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [theme, setTheme] = useState<'DARK' | 'LIGHT' | 'GLASS' | 'NEON'>('DARK');
  const [panelOpacity, setPanelOpacity] = useState<number>(0.6);
  const [effectsIntensity, setEffectsIntensity] = useState<number>(0.8);
  const [fpsTarget, setFpsTarget] = useState<60 | 120>(60);

  // --- PERSISTENCE ---
  useEffect(() => {
      const savedProfile = localStorage.getItem('nexus_profile');
      if (savedProfile) {
          try {
              const parsed = JSON.parse(savedProfile);
              setUserProfile(prev => ({...prev, ...parsed}));
          } catch (e) { console.error("Failed to load profile"); }
      }

      const savedUi = localStorage.getItem('nexus_ui');
      if (savedUi) {
          try {
              const parsed = JSON.parse(savedUi) as {
                  theme?: 'DARK' | 'LIGHT' | 'GLASS' | 'NEON';
                  panelOpacity?: number;
                  effectsIntensity?: number;
                  fpsTarget?: 60 | 120;
              };
              if (parsed.theme) setTheme(parsed.theme);
              if (typeof parsed.panelOpacity === 'number') setPanelOpacity(parsed.panelOpacity);
              if (typeof parsed.effectsIntensity === 'number') setEffectsIntensity(parsed.effectsIntensity);
              if (parsed.fpsTarget === 120 || parsed.fpsTarget === 60) setFpsTarget(parsed.fpsTarget);
          } catch (e) {
              console.error('Failed to load UI settings');
          }
      }

      // Auto boot
      setBootState('BIOS');
  }, []);

  useEffect(() => {
      localStorage.setItem('nexus_profile', JSON.stringify(userProfile));
  }, [userProfile]);

  useEffect(() => {
      const uiState = {
          theme,
          panelOpacity,
          effectsIntensity,
          fpsTarget,
      };
      localStorage.setItem('nexus_ui', JSON.stringify(uiState));
  }, [theme, panelOpacity, effectsIntensity, fpsTarget]);

  // --- BOOT SEQUENCE ---
  useEffect(() => {
    if (bootState === 'BIOS') {
      const lines = [
        "CRYSTAL_OS v2.5 KERNEL INIT...",
        "Loading Drivers: [GPU] [AUDIO] [INPUT]... OK",
        "Mounting VFS... OK",
        "Checking Memory... 64TB OK",
        "Establishing Secure Link... SUCCESS",
        "Booting Hub Interface..."
      ];
      
      let delay = 0;
      lines.forEach((line, i) => {
         delay += 400 + Math.random() * 300;
         setTimeout(() => setBiosLines(prev => [...prev, line]), delay);
      });

      setTimeout(() => {
         playSfx('START');
         setBootState('ON');
      }, delay + 800);
    }
  }, [bootState]);

  // --- NAVIGATION ---
  const handlePlayGame = (id: GameId) => {
    playSfx('CLICK');
    setActiveGameId(id);
    setView('GAME');
  };

  const handleBackToHub = () => {
    playSfx('CLICK');
    setView('HUB');
    setActiveGameId(null);
  };

  const activeGame = activeGameId ? GAMES_DATA.find(g => g.id === activeGameId) : null;

  // Featured & Filtering
  const featuredGame = GAMES_DATA.find(g => g.id === 'hell_run');
  const displayedGames = filter === 'All' 
    ? GAMES_DATA.filter(g => g.id !== 'hell_run') 
    : GAMES_DATA.filter(g => g.category === filter || g.tags.includes(filter));

  // --- RENDER BIOS ---
  if (bootState !== 'ON') {
      return (
          <div className="w-screen h-screen bg-black font-mono text-green-500 p-8 text-sm md:text-base overflow-hidden">
              {biosLines.map((line, i) => (
                  <div key={i} className="mb-1">{line}</div>
              ))}
              <div className="animate-pulse">_</div>
          </div>
      );
  }

  // --- MAIN RENDER ---
  return (
    <div
      className={`flex h-full text-white overflow-hidden selection:bg-nexus-accent selection:text-white font-sans bg-nexus-950`}
      style={{
        // Simple visual mapping of theme/opacity/effects without romper Tailwind
        backdropFilter: theme === 'GLASS' ? 'blur(18px)' : undefined,
        WebkitBackdropFilter: theme === 'GLASS' ? 'blur(18px)' : undefined,
        opacity: 0.95,
      }}
    >
      {/* Dynamic Animated Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
         <div
           className="absolute top-[-20%] left-[-10%] w-[800px] h-[800px] rounded-full bg-purple-900/20 blur-[120px] animate-pulse-slow"
           style={{ opacity: effectsIntensity }}
         ></div>
         <div
           className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-cyan-900/20 blur-[100px] animate-float"
           style={{ animationDelay: '2s', opacity: effectsIntensity }}
         ></div>
         <div
           className="absolute top-[40%] left-[40%] w-[400px] h-[400px] rounded-full bg-pink-900/10 blur-[80px]"
           style={{ opacity: effectsIntensity * 0.8 }}
         ></div>
         {/* Grid Overlay */}
         <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10 mix-blend-overlay"></div>
      </div>

      {/* Sidebar Navigation (Dock) */}
      <Sidebar 
        currentView={view} 
        onNavigate={(v) => {
          if (v === 'HUB') handleBackToHub();
        }}
        userProfile={userProfile}
      />

      {/* Main Content Area */}
      <main
        className="flex-1 flex flex-col h-full overflow-hidden relative z-10"
        style={{
          backgroundColor:
            theme === 'LIGHT'
              ? 'rgba(15,23,42,0.2)'
              : theme === 'NEON'
              ? 'rgba(0,0,0,0.85)'
              : 'transparent',
          backdropFilter: theme === 'GLASS' ? `blur(${12 + panelOpacity * 20}px)` : undefined,
        }}
      >
        
        {/* Top Status Bar (Crystal OS Header) */}
        <header
          className="h-14 flex items-center justify-between px-6 border-b border-white/5 z-20"
          style={{
            backgroundColor:
              theme === 'LIGHT'
                ? `rgba(15,23,42,${0.06 + panelOpacity * 0.1})`
                : `rgba(0,0,0,${0.25 + panelOpacity * 0.3})`,
            backdropFilter: theme === 'GLASS' ? `blur(${10 + panelOpacity * 16}px)` : 'blur(10px)',
          }}
        >
           <div className="flex items-center gap-4 text-xs text-gray-400 font-mono">
              <span className="text-cyan-400 font-bold tracking-widest">CRYSTAL_OS v2.5</span>
              <span className="w-px h-3 bg-white/10"></span>
              <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              <span className="text-green-500 flex items-center gap-1 ml-2 animate-pulse">● ONLINE</span>
           </div>

           <div className="flex items-center gap-4">
             <button onClick={() => { playSfx('CLICK'); setLang(l => l === 'EN' ? 'ES' : 'EN'); }} className="text-xs font-bold bg-white/5 px-2 py-1 rounded border border-white/10 hover:bg-white/20 transition-colors">
                {lang === 'EN' ? '🇺🇸 EN' : '🇪🇸 ES'}
             </button>
             
             <div onClick={() => { playSfx('CLICK'); setShowStore(true); }} className="flex items-center gap-2 glass-panel px-3 py-1 rounded-full border border-white/10 bg-black/40 hover:bg-white/5 transition-colors cursor-pointer group">
                <span className="text-cyan-300 text-xs group-hover:scale-110 transition-transform">💎</span>
                <span className="font-bold font-mono text-xs text-white">{userProfile.coins}</span>
             </div>

             <button onClick={() => { playSfx('CLICK'); setShowSettings(true); }} className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors text-gray-300">
                ⚙️
             </button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8 scroll-smooth custom-scrollbar">
          {view === 'HUB' ? (
            <div className="max-w-[1600px] mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
              
              {/* Hero / Featured */}
              {featuredGame && (
                <section className="relative w-full h-[450px] rounded-3xl overflow-hidden group cursor-pointer shadow-2xl shadow-black/50 border border-white/10 ring-1 ring-white/5" onClick={() => handlePlayGame(featuredGame.id)}>
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent to-nexus-950/90 z-10" />
                  <img 
                    src={featuredGame.imageUrl} 
                    alt="Featured" 
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-[2s] group-hover:scale-105 opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-nexus-950 via-nexus-950/50 to-transparent z-10 flex flex-col justify-end p-10 md:p-16">
                    <div className="transform transition-transform duration-500 group-hover:-translate-y-2">
                        <div className="flex items-center gap-3 mb-4">
                          <span className="px-3 py-1 bg-red-600 text-white text-[10px] font-black rounded uppercase tracking-widest shadow-[0_0_15px_#dc2626] animate-pulse">Game of the Week</span>
                          <span className="px-3 py-1 bg-black/50 border border-white/10 text-gray-300 text-[10px] font-bold rounded uppercase tracking-widest backdrop-blur-md">FPS • Action</span>
                        </div>
                        <h1 className="text-5xl md:text-7xl font-black mb-4 text-white drop-shadow-2xl tracking-tight">
                          {featuredGame.title}
                        </h1>
                        <p className="text-gray-200 max-w-xl text-lg leading-relaxed mb-8 drop-shadow-md font-medium opacity-90">
                          {featuredGame.description}
                        </p>
                        <button className="px-10 py-4 bg-white text-black font-bold rounded-xl flex items-center gap-3 hover:scale-105 transition-transform shadow-[0_0_30px_rgba(255,255,255,0.3)]">
                          <span className="text-xl">▶</span> {lang === 'EN' ? 'PLAY NOW' : 'JUGAR AHORA'}
                        </button>
                    </div>
                  </div>
                </section>
              )}

              {/* Categories Filter */}
              <div className="sticky top-0 z-20 py-4 bg-nexus-950/80 backdrop-blur-xl border-b border-white/5 -mx-8 px-8 flex gap-2 overflow-x-auto no-scrollbar">
                  {['All', 'Action', 'Arcade', 'Strategy', 'Simulation', 'Puzzle', 'RPG', 'Shooter', 'Sports', 'Racing', 'Card', 'Board', 'Casino', 'Creative'].map((cat) => (
                      <button 
                        key={cat} 
                        onClick={() => { playSfx('HOVER'); setFilter(cat); }}
                        className={`px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 border whitespace-nowrap ${
                          filter === cat 
                           ? 'bg-white text-black border-white shadow-[0_0_15px_rgba(255,255,255,0.2)] scale-105' 
                           : 'bg-white/5 border-white/5 text-gray-400 hover:bg-white/10 hover:border-white/20 hover:text-white'
                        }`}
                      >
                          {cat}
                      </button>
                  ))}
              </div>

              {/* Games Grid */}
              <section>
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold flex items-center gap-3">
                        <span className="text-cyan-400 animate-spin-slow">💠</span> {lang === 'EN' ? 'Library' : 'Biblioteca'}
                    </h2>
                    <span className="text-xs text-gray-500 font-mono">{displayedGames.length} TITLES</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-20">
                  {displayedGames.map((game) => (
                    <GameCard 
                      key={game.id} 
                      game={game} 
                      onPlay={() => handlePlayGame(game.id)} 
                    />
                  ))}
                </div>
              </section>

            </div>
          ) : (
            <GameView 
              gameId={activeGameId} 
              onBack={handleBackToHub} 
              lang={lang}
              coins={userProfile.coins}
              setCoins={(val) => setUserProfile(p => ({...p, coins: typeof val === 'function' ? val(p.coins) : val}))}
            />
          )}
        </div>

        {/* Store Modal - PROFESSIONAL */}
        {showStore && (
            <div className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center backdrop-blur-sm animate-in zoom-in">
                <div className="bg-gradient-to-br from-slate-900 to-slate-950 p-8 rounded-3xl border border-white/20 shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                    {/* Header */}
                    <div className="flex justify-between items-center mb-8 pb-6 border-b border-white/10">
                        <div>
                            <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-yellow-300 italic">CRYSTAL STORE</h2>
                            <p className="text-xs text-gray-400 mt-1">Premium Virtual Currency & Packs</p>
                        </div>
                        <button onClick={() => setShowStore(false)} className="text-white text-2xl hover:text-red-400 transition-colors">✕</button>
                    </div>

                    {/* Current Balance */}
                    <div className="mb-8 p-4 bg-white/5 rounded-xl border border-cyan-500/30 flex items-center justify-between">
                        <span className="text-sm text-gray-300">Your Balance:</span>
                        <div className="flex items-center gap-2">
                            <span className="text-3xl">💎</span>
                            <span className="text-2xl font-bold text-cyan-400">{userProfile.coins}</span>
                        </div>
                    </div>

                    {/* Coin Packages */}
                    <div className="mb-8">
                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                            <span className="text-yellow-400">✨</span> Coin Packages
                        </h3>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            {[
                                { amt: 100, bonus: 0, label: 'Starter' },
                                { amt: 500, bonus: 50, label: 'Popular' },
                                { amt: 1000, bonus: 150, label: 'Best Value' },
                                { amt: 2500, bonus: 500, label: 'Pro' },
                                { amt: 5000, bonus: 1500, label: 'Ultra' },
                                { amt: 10000, bonus: 3000, label: 'Mega' },
                            ].map(pkg => (
                                <button
                                    key={pkg.amt}
                                    onClick={() => { playSfx('COIN'); setUserProfile(p => ({...p, coins: p.coins + pkg.amt + pkg.bonus})); }}
                                    className={`p-6 rounded-xl transition-all group border relative overflow-hidden ${
                                        pkg.label === 'Best Value'
                                            ? 'bg-gradient-to-br from-purple-600 to-purple-800 border-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.5)]'
                                            : 'bg-slate-800 hover:bg-slate-700 border-white/10 hover:border-white/20'
                                    }`}
                                >
                                    {pkg.bonus > 0 && (
                                        <div className="absolute top-2 right-2 bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded-full">
                                            +{pkg.bonus} BONUS
                                        </div>
                                    )}
                                    <div className="text-4xl mb-2 group-hover:scale-110 transition-transform">💎</div>
                                    <div className="font-bold text-white">{pkg.amt + pkg.bonus}</div>
                                    <div className="text-xs text-gray-400 mt-1">{pkg.label}</div>
                                    <div className="text-green-400 font-mono text-xs mt-2">FREE</div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Special Offers */}
                    <div className="mb-8">
                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                            <span className="text-red-400">🔥</span> Limited Time Offers
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="p-4 bg-gradient-to-r from-red-900/30 to-orange-900/30 rounded-xl border border-red-500/30 hover:border-red-500/60 transition-colors cursor-pointer group">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="font-bold text-white">Weekend Bonus</span>
                                    <span className="text-xs bg-red-600 text-white px-2 py-1 rounded">-50%</span>
                                </div>
                                <p className="text-xs text-gray-300">Get 50% extra coins on all purchases this weekend!</p>
                                <div className="mt-3 text-xs text-gray-400">Expires in 2 days</div>
                            </div>
                            <div className="p-4 bg-gradient-to-r from-blue-900/30 to-cyan-900/30 rounded-xl border border-blue-500/30 hover:border-blue-500/60 transition-colors cursor-pointer group">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="font-bold text-white">New Player Bonus</span>
                                    <span className="text-xs bg-blue-600 text-white px-2 py-1 rounded">+100</span>
                                </div>
                                <p className="text-xs text-gray-300">Claim your welcome bonus of 100 free coins!</p>
                                <div className="mt-3 text-xs text-gray-400">Claim once per account</div>
                            </div>
                        </div>
                    </div>

                    {/* Info Footer */}
                    <div className="pt-6 border-t border-white/10 text-xs text-gray-400 space-y-1">
                        <p>💳 All purchases are instant and secure</p>
                        <p>🔄 Coins never expire and carry over between sessions</p>
                        <p>📊 Your balance is saved automatically</p>
                    </div>
                </div>
            </div>
        )}

        {/* Settings Modal */}
        {showSettings && (
            <div className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center backdrop-blur-sm animate-in zoom-in">
                <div className="bg-slate-900 p-8 rounded-3xl border border-white/20 shadow-2xl max-w-2xl w-full space-y-6">
                    <div className="flex justify-between items-center mb-2">
                        <h2 className="text-2xl font-bold text-white">SYSTEM SETTINGS</h2>
                        <button onClick={() => setShowSettings(false)} className="text-white text-xl">✕</button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Theme</label>
                                <div className="flex flex-wrap gap-2">
                                    {[
                                      { id: 'DARK', label: 'Dark Gaming' },
                                      { id: 'LIGHT', label: 'Light Minimal' },
                                      { id: 'GLASS', label: 'Glass Futuristic' },
                                      { id: 'NEON', label: 'Neon Pro' },
                                    ].map((t) => (
                                      <button
                                        key={t.id}
                                        onClick={() => setTheme(t.id as any)}
                                        className={`px-3 py-1 rounded-full border text-xs font-bold tracking-wide transition-colors ${
                                          theme === t.id
                                            ? 'bg-white text-black border-white shadow-[0_0_15px_rgba(255,255,255,0.3)]'
                                            : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'
                                        }`}
                                      >
                                        {t.label}
                                      </button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Panel Opacity</label>
                                <input
                                  type="range"
                                  min={0.3}
                                  max={1}
                                  step={0.05}
                                  value={panelOpacity}
                                  onChange={(e) => setPanelOpacity(parseFloat(e.target.value))}
                                  className="w-full accent-cyan-500"
                                />
                                <p className="text-xs text-gray-400 mt-1">{Math.round(panelOpacity * 100)}%</p>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Effects Intensity</label>
                                <input
                                  type="range"
                                  min={0}
                                  max={1}
                                  step={0.05}
                                  value={effectsIntensity}
                                  onChange={(e) => setEffectsIntensity(parseFloat(e.target.value))}
                                  className="w-full accent-pink-500"
                                />
                                <p className="text-xs text-gray-400 mt-1">Particles & glows: {Math.round(effectsIntensity * 100)}%</p>
                            </div>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Audio Volume</label>
                                <input type="range" className="w-full accent-cyan-500" />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Screen Brightness</label>
                                <input type="range" className="w-full accent-cyan-500" />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Target FPS</label>
                                <div className="flex gap-2">
                                    {[60, 120].map((fps) => (
                                      <button
                                        key={fps}
                                        onClick={() => setFpsTarget(fps as 60 | 120)}
                                        className={`px-3 py-1 rounded-full border text-xs font-bold tracking-wide transition-colors ${
                                          fpsTarget === fps
                                            ? 'bg-green-500 text-white border-green-400'
                                            : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'
                                        }`}
                                      >
                                        {fps} FPS
                                      </button>
                                    ))}
                                </div>
                                <p className="text-xs text-gray-400 mt-1">Higher FPS may use more GPU, ideal for powerful devices.</p>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-white font-bold">Notifications</span>
                                <div className="w-10 h-6 bg-green-600 rounded-full relative cursor-pointer">
                                    <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* AI Assistant */}
        <AiAssistant activeGame={activeGame} />

      </main>
    </div>
  );
};

export default App;
