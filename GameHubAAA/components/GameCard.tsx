import React from 'react';
import { GameMetadata } from '../types';

interface GameCardProps {
  game: GameMetadata;
  onPlay: () => void;
}

export const GameCard: React.FC<GameCardProps> = ({ game, onPlay }) => {
  return (
    <div 
      className="group relative rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-2"
      onClick={onPlay}
    >
      {/* Image Background */}
      <div className="absolute inset-0">
        <img 
          src={game.imageUrl} 
          alt={game.title} 
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-80 group-hover:opacity-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-nexus-950 via-nexus-950/40 to-transparent" />
      </div>
      
      {/* Content */}
      <div className="relative h-64 p-5 flex flex-col justify-end">
        <div className="transform transition-transform duration-300 group-hover:-translate-y-2">
            <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-white/10 backdrop-blur-sm border border-white/10 text-white">
                    {game.category}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border bg-black/40 ${
                     game.difficulty === 'Easy' ? 'text-green-400 border-green-500/30' :
                     game.difficulty === 'Medium' ? 'text-yellow-400 border-yellow-500/30' :
                     'text-red-400 border-red-500/30'
                }`}>
                    {game.difficulty}
                </span>
            </div>
            <h3 className="text-xl font-bold text-white leading-tight mb-1 group-hover:text-nexus-accent transition-colors">{game.title}</h3>
            <p className="text-sm text-gray-400 line-clamp-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">
                {game.description}
            </p>
        </div>

        {/* Hover Play Button */}
        <div className="absolute bottom-5 right-5 opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 delay-100">
            <div className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center shadow-lg shadow-white/20">
                ▶
            </div>
        </div>
      </div>

      {/* Border Glow on Hover */}
      <div className="absolute inset-0 border-2 border-transparent group-hover:border-nexus-accent/50 rounded-2xl pointer-events-none transition-colors duration-300" />
    </div>
  );
};