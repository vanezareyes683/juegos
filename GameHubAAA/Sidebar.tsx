import React from 'react';
import { ViewState, UserProfile } from '../types';

interface SidebarProps {
  currentView: ViewState;
  onNavigate: (view: ViewState) => void;
  userProfile: UserProfile;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate, userProfile }) => {
  const navItems = [
    { id: 'HUB', icon: '💠', label: 'Dashboard' },
    { id: 'ARCADE', icon: '🕹️', label: 'Arcade' },
    { id: 'SIMULATION', icon: '🏗️', label: 'Construction' },
    { id: 'STRATEGY', icon: '♟️', label: 'Strategy' },
    { id: 'PUZZLE', icon: '🧩', label: 'Puzzle & Mind' },
    { id: 'ACTION', icon: '⚔️', label: 'Action' },
  ];

  return (
    <aside className="hidden md:flex flex-col w-20 lg:w-64 h-full glass-panel border-r-0 lg:border-r z-20">
      {/* Brand */}
      <div className="h-20 flex items-center justify-center lg:justify-start lg:px-6">
        <div className="w-10 h-10 bg-gradient-to-br from-nexus-accent to-nexus-secondary rounded-xl flex items-center justify-center shadow-lg shadow-nexus-accent/20 animate-pulse-fast">
          <span className="font-bold text-white text-lg">C</span>
        </div>
        <div className="ml-3 hidden lg:block">
           <span className="text-xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white to-cyan-400">CRYSTAL OS</span>
           <p className="text-[10px] text-gray-500 tracking-[0.2em] uppercase">Ultimate Gaming Hub</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-6 space-y-2 px-2 lg:px-4">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => item.id === 'HUB' ? onNavigate('HUB') : null} // Filtering usually handled in parent, for now reset to hub
            className={`w-full flex items-center justify-center lg:justify-start gap-4 px-3 py-3 rounded-xl transition-all duration-200 group ${
              currentView === 'HUB' && item.id === 'HUB'
                ? 'bg-white/10 text-white shadow-[0_0_20px_rgba(255,255,255,0.1)] border border-white/10'
                : 'text-gray-400 hover:text-white hover:bg-white/5 hover:translate-x-1'
            }`}
          >
            <span className="text-xl group-hover:scale-110 transition-transform">{item.icon}</span>
            <span className="font-medium hidden lg:block">{item.label}</span>
            
            {/* Active Indicator */}
            {currentView === 'HUB' && item.id === 'HUB' && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400 hidden lg:block shadow-[0_0_10px_#22d3ee]" />
            )}
          </button>
        ))}

        <div className="pt-8 pb-4 px-4 hidden lg:block">
            <h3 className="text-xs font-bold text-gray-600 uppercase tracking-widest mb-4">System Info</h3>
            <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>CPU Load</span>
                    <span className="text-green-400">12%</span>
                </div>
                 <div className="w-full bg-gray-800 h-1 rounded-full overflow-hidden">
                    <div className="bg-green-500 h-full w-[12%]"></div>
                 </div>
                <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>Memory</span>
                    <span className="text-nexus-secondary">4.2GB</span>
                </div>
                <div className="w-full bg-gray-800 h-1 rounded-full overflow-hidden">
                    <div className="bg-nexus-secondary h-full w-[45%]"></div>
                </div>
            </div>
        </div>
      </nav>

      {/* User Profile Mini */}
      <div className="p-4 border-t border-white/5">
        <div className="bg-white/5 rounded-2xl p-3 flex items-center gap-3 hover:bg-white/10 transition-colors cursor-pointer border border-white/5 group">
           <div className="relative">
             <img src={userProfile.avatarUrl} className="w-10 h-10 rounded-full border border-cyan-500" alt="Avatar" />
             <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-black rounded-full"></div>
           </div>
           <div className="hidden lg:block overflow-hidden">
              <p className="text-sm font-bold text-white truncate group-hover:text-cyan-400 transition-colors">{userProfile.username}</p>
              <p className="text-xs text-gray-400">Lvl {userProfile.level} • PRO</p>
           </div>
        </div>
      </div>
    </aside>
  );
};