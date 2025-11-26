import React from 'react';
import { UserProfile } from '../types';

interface UserProfilePanelProps {
  userProfile: UserProfile;
  onClose: () => void;
}

export const UserProfilePanel: React.FC<UserProfilePanelProps> = ({ userProfile, onClose }) => {
  // Simulated stats
  const stats = {
    totalPlaytime: 247,
    gamesCompleted: 12,
    achievements: 48,
    level: userProfile.level,
    nextLevelXp: 1000,
    currentXp: userProfile.xp,
    winRate: 67,
    favoriteGenre: 'Action',
  };

  const xpPercentage = (stats.currentXp / stats.nextLevelXp) * 100;

  return (
    <div className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center backdrop-blur-sm animate-in zoom-in">
      <div className="bg-gradient-to-br from-slate-900 to-slate-950 p-8 rounded-3xl border border-white/20 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-start mb-8 pb-6 border-b border-white/10">
          <div>
            <h2 className="text-3xl font-black text-white">Player Profile</h2>
            <p className="text-xs text-gray-400 mt-1">Your gaming statistics & achievements</p>
          </div>
          <button onClick={onClose} className="text-white text-2xl hover:text-red-400 transition-colors">
            ✕
          </button>
        </div>

        {/* Profile Header */}
        <div className="flex items-center gap-6 mb-8 p-6 bg-white/5 rounded-xl border border-white/10">
          <img
            src={userProfile.avatarUrl}
            alt={userProfile.username}
            className="w-24 h-24 rounded-full border-4 border-cyan-500 shadow-[0_0_20px_rgba(34,211,238,0.5)]"
          />
          <div className="flex-1">
            <h3 className="text-2xl font-bold text-white">{userProfile.username}</h3>
            <p className="text-sm text-gray-400 mt-1">Pro Member • Joined 45 days ago</p>
            <div className="flex gap-4 mt-3 text-sm">
              <span className="text-cyan-400 font-bold">⭐ Level {stats.level}</span>
              <span className="text-yellow-400 font-bold">🏆 {stats.achievements} Achievements</span>
            </div>
          </div>
        </div>

        {/* XP Progress */}
        <div className="mb-8 p-6 bg-gradient-to-r from-purple-900/30 to-blue-900/30 rounded-xl border border-purple-500/30">
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-white">Experience Progress</span>
            <span className="text-xs text-gray-400">
              {stats.currentXp} / {stats.nextLevelXp} XP
            </span>
          </div>
          <div className="w-full bg-black/40 rounded-full h-3 overflow-hidden border border-purple-500/20">
            <div
              className="bg-gradient-to-r from-purple-500 to-blue-500 h-full transition-all duration-500"
              style={{ width: `${xpPercentage}%` }}
            />
          </div>
          <p className="text-xs text-gray-400 mt-2">
            {Math.round(100 - xpPercentage)}% until Level {stats.level + 1}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="p-4 bg-white/5 rounded-lg border border-white/10 text-center">
            <div className="text-2xl font-bold text-cyan-400">{stats.totalPlaytime}h</div>
            <div className="text-xs text-gray-400 mt-1">Total Playtime</div>
          </div>
          <div className="p-4 bg-white/5 rounded-lg border border-white/10 text-center">
            <div className="text-2xl font-bold text-green-400">{stats.gamesCompleted}</div>
            <div className="text-xs text-gray-400 mt-1">Games Completed</div>
          </div>
          <div className="p-4 bg-white/5 rounded-lg border border-white/10 text-center">
            <div className="text-2xl font-bold text-yellow-400">{stats.winRate}%</div>
            <div className="text-xs text-gray-400 mt-1">Win Rate</div>
          </div>
          <div className="p-4 bg-white/5 rounded-lg border border-white/10 text-center">
            <div className="text-2xl font-bold text-pink-400">{stats.achievements}</div>
            <div className="text-xs text-gray-400 mt-1">Achievements</div>
          </div>
        </div>

        {/* Recent Achievements */}
        <div className="mb-8">
          <h4 className="font-bold text-white mb-4 flex items-center gap-2">
            <span>🏅</span> Recent Achievements
          </h4>
          <div className="space-y-2">
            {[
              { name: 'Speed Runner', desc: 'Complete a game in under 5 minutes', icon: '⚡' },
              { name: 'Collector', desc: 'Unlock 50 achievements', icon: '🎯' },
              { name: 'Night Owl', desc: 'Play for 10 hours in one week', icon: '🌙' },
            ].map((ach, i) => (
              <div key={i} className="p-3 bg-white/5 rounded-lg border border-white/10 flex items-center gap-3">
                <span className="text-2xl">{ach.icon}</span>
                <div className="flex-1">
                  <div className="text-sm font-bold text-white">{ach.name}</div>
                  <div className="text-xs text-gray-400">{ach.desc}</div>
                </div>
                <span className="text-xs bg-green-600/30 text-green-400 px-2 py-1 rounded">Unlocked</span>
              </div>
            ))}
          </div>
        </div>

        {/* Favorite Genres */}
        <div className="mb-8">
          <h4 className="font-bold text-white mb-4 flex items-center gap-2">
            <span>🎮</span> Favorite Genres
          </h4>
          <div className="flex flex-wrap gap-2">
            {['Action', 'Arcade', 'Puzzle', 'Racing', 'Strategy'].map((genre) => (
              <span
                key={genre}
                className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors ${
                  genre === stats.favoriteGenre
                    ? 'bg-cyan-600 border-cyan-400 text-white'
                    : 'bg-white/5 border-white/10 text-gray-300'
                }`}
              >
                {genre}
              </span>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-6 border-t border-white/10 text-xs text-gray-400 space-y-1">
          <p>🎯 Keep playing to unlock more achievements and level up!</p>
          <p>💾 Your profile is automatically saved to the cloud</p>
        </div>
      </div>
    </div>
  );
};
