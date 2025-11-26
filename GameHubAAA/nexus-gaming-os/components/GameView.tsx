
import React, { useEffect, useState } from 'react';
import { GameId, Language } from '../types';
import { getGameTip } from '../services/geminiService';
import { MobileControls } from './MobileControls';

// Import Games
import { GeometryRunner } from './games/GeometryRunner';
import { NeonMemory } from './games/NeonMemory';
import { CyberFighter } from './games/CyberFighter';
import { NeonSnake } from './games/NeonSnake';
import { CyberBricks } from './games/CyberBricks';
import { NeonTetris } from './games/NeonTetris';
import { HellRun } from './games/HellRun';
import { SpaceAssault } from './games/SpaceAssault';
import { BlockQuest } from './games/BlockQuest';
import { MinesPro } from './games/MinesPro';
import { PacEx } from './games/PacEx';
import { ChefRush } from './games/ChefRush';
import { JumpQuest } from './games/JumpQuest';
import { ColorTube } from './games/ColorTube';
import { MatchThree } from './games/MatchThree';
import { MinerTycoon } from './games/MinerTycoon';
import { CardBattle } from './games/CardBattle';
import { CityBuilder } from './games/CityBuilder';
import { AgarClone } from './games/AgarClone';
import { NeonDrift } from './games/NeonDrift';
import { SuperPlumber } from './games/SuperPlumber';
import { BarrelKong } from './games/BarrelKong';
import { WildHunter } from './games/WildHunter';
import { CrimeCity } from './games/CrimeCity';
import { ZombieHorde } from './games/ZombieHorde';
import { PenaltyPro } from './games/PenaltyPro';
import { WordSearch } from './games/WordSearch';
import { NeonSolitaire } from './games/NeonSolitaire';
import { ContraRun } from './games/ContraRun';
import { ClashWars } from './games/ClashWars';
import { HiddenMystery } from './games/HiddenMystery';
import { Cuarenta } from './games/Cuarenta';
import { NeonChess } from './games/NeonChess';
import { NeonCheckers } from './games/NeonCheckers';
import { ChineseCheckers } from './games/ChineseCheckers';
import { NeonCrossword } from './games/NeonCrossword';
import { NeonTennis } from './games/NeonTennis';
import { MotoXtreme } from './games/MotoXtreme';
import { CyberRacer } from './games/CyberRacer';
import { NeonMonopoly } from './games/NeonMonopoly';
import { Parchis } from './games/Parchis';
import { Hangman } from './games/Hangman';
import { SnakesLadders } from './games/SnakesLadders';
import { NeonRoulette } from './games/NeonRoulette';
import { CyberSlots } from './games/CyberSlots';
import { NeonPoker } from './games/NeonPoker';
import { CyberPool } from './games/CyberPool';
import { NeonSudoku } from './games/NeonSudoku';
import { GyroMaze } from './games/GyroMaze';
import { TangleMaster } from './games/TangleMaster';
import { ParkingMaster } from './games/ParkingMaster';
import { CrystalPaint } from './games/CrystalPaint';
import { CrystalDocs } from './games/CrystalDocs';
import { BubbleShooter } from './games/BubbleShooter';
import { NeonCutter } from './games/NeonCutter';
import { PolyPaint } from './games/PolyPaint';
import { CyberPuzzle } from './games/CyberPuzzle';
import { ZenHome } from './games/ZenHome';
import { DentistSim } from './games/DentistSim';
import { DoctorSim } from './games/DoctorSim';
import { MakeupArtist } from './games/MakeupArtist';
import { PaintballArena } from './games/PaintballArena';
import { NeonPipes } from './games/NeonPipes';
import { AmongSus } from './games/AmongSus';
import { NeonPinball } from './games/NeonPinball';
import { CosmicAscent } from './games/CosmicAscent';
import { TicTacToe } from './games/TicTacToe';
import { NeonRunner } from './games/NeonRunner';
import { LawyerQuiz } from './games/LawyerQuiz';

import { GAMES_DATA } from '../constants';

interface GameViewProps {
  gameId: GameId | null;
  onBack: () => void;
  lang: Language;
  coins: number;
  setCoins: React.Dispatch<React.SetStateAction<number>>;
}

export const GameView: React.FC<GameViewProps> = ({ gameId, onBack, lang, coins, setCoins }) => {
  const [tip, setTip] = useState<string>("Booting system...");
  const [showMobileControls, setShowMobileControls] = useState(false);
  const [controlMode, setControlMode] = useState<'DPAD' | 'JOYSTICK'>('DPAD');
  
  const gameData = GAMES_DATA.find(g => g.id === gameId);

  useEffect(() => {
    if (gameData) {
        setTip(lang === 'EN' ? `Loading ${gameData.title}...` : `Cargando ${gameData.title}...`);
        getGameTip(gameData.title).then(setTip);
    }
  }, [gameData, lang]);

  useEffect(() => {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    // Default enable controls for action/arcade/racing
    if (isTouch && gameData && ['Action', 'Arcade', 'Racing', 'Shooter', 'Sports', 'Platformer'].includes(gameData.category)) {
        setShowMobileControls(true);
    } else {
        setShowMobileControls(false);
    }
  }, [gameId]);

  if (!gameId || !gameData) return null;

  const toggleControls = () => {
      setShowMobileControls(!showMobileControls);
  };

  const toggleControlMode = () => {
      setControlMode(prev => prev === 'DPAD' ? 'JOYSTICK' : 'DPAD');
  };

  // Helper to render game with props if it accepts them
  const renderGame = () => {
    const commonProps = { coins, setCoins, lang };
    
    switch (gameId) {
        case 'neon_snake': return <NeonSnake {...commonProps} />;
        case 'crime_city': return <CrimeCity {...commonProps} />;
        case 'cosmic_ascent': return <CosmicAscent {...commonProps} />;
        case 'tic_tac_toe': return <TicTacToe {...commonProps} />;
        case 'neon_runner': return <NeonRunner {...commonProps} />;
        case 'cyber_racer': return <CyberRacer {...commonProps} />;
        case 'millionaire_lawyer': return <LawyerQuiz {...commonProps} />;
        
        case 'word_search': return React.cloneElement(<WordSearch /> as any, { lang });
        case 'neon_crossword': return React.cloneElement(<NeonCrossword /> as any, { lang });
        case 'neon_monopoly': return React.cloneElement(<NeonMonopoly /> as any, { lang });
        case 'hangman': return React.cloneElement(<Hangman /> as any, { lang });
        
        case 'geometry_runner': return <GeometryRunner {...commonProps} />;
        case 'neon_memory': return <NeonMemory {...commonProps} />;
        case 'cyber_fighter': return <CyberFighter />;
        case 'cyber_bricks': return <CyberBricks {...commonProps} />;
        case 'neon_tetris': return <NeonTetris {...commonProps} />;
        case 'hell_run': return <HellRun />;
        case 'space_assault': return <SpaceAssault {...commonProps} />;
        case 'block_quest': return <BlockQuest />;
        case 'mines_pro': return <MinesPro {...commonProps} />;
        case 'pac_ex': return <PacEx />;
        case 'chef_rush': return <ChefRush />;
        case 'jump_quest': return <JumpQuest />;
        case 'color_tube': return <ColorTube />;
        case 'match_three': return <MatchThree coins={coins} setCoins={setCoins} />;
        case 'miner_tycoon': return <MinerTycoon />;
        case 'card_battle': return <CardBattle />;
        case 'city_builder': return <CityBuilder />;
        case 'agar_clone': return <AgarClone />;
        case 'neon_drift': return <NeonDrift />;
        case 'super_plumber': return <SuperPlumber />;
        case 'barrel_kong': return <BarrelKong />;
        case 'wild_hunter': return <WildHunter />;
        case 'zombie_horde': return <ZombieHorde />;
        case 'penalty_shootout': return <PenaltyPro />;
        case 'neon_solitaire': return <NeonSolitaire />;
        case 'contra_run': return <ContraRun />;
        case 'clash_wars': return <ClashWars />;
        case 'hidden_mystery': return <HiddenMystery />;
        case 'cuarenta': return <Cuarenta />;
        case 'neon_chess': return <NeonChess />;
        case 'neon_checkers': return <NeonCheckers />;
        case 'chinese_checkers': return <ChineseCheckers />;
        case 'neon_tennis': return <NeonTennis />;
        case 'moto_xtreme': return <MotoXtreme />;
        case 'parchis': return <Parchis />;
        case 'snakes_ladders': return <SnakesLadders />;
        case 'neon_roulette': return <NeonRoulette />;
        case 'cyber_slots': return <CyberSlots />;
        case 'neon_poker': return <NeonPoker />;
        case 'cyber_pool': return <CyberPool />;
        case 'neon_sudoku': return <NeonSudoku />;
        case 'gyro_maze': return <GyroMaze />;
        case 'tangle_master': return <TangleMaster />;
        case 'parking_master': return <ParkingMaster />;
        case 'crystal_paint': return <CrystalPaint />;
        case 'crystal_docs': return <CrystalDocs />;
        case 'bubble_shooter': return <BubbleShooter />;
        case 'neon_cutter': return <NeonCutter />;
        case 'poly_paint': return <PolyPaint />;
        case 'cyber_puzzle': return <CyberPuzzle />;
        case 'zen_home': return <ZenHome />;
        case 'dentist_sim': return <DentistSim />;
        case 'doctor_sim': return <DoctorSim />;
        case 'makeup_artist': return <MakeupArtist />;
        case 'paintball_arena': return <PaintballArena />;
        case 'neon_pipes': return <NeonPipes />;
        case 'among_sus': return <AmongSus />;
        case 'neon_pinball': return <NeonPinball />;
        default: return <div className="text-white">Game Not Found</div>;
    }
  };

  return (
    <div className="flex flex-col h-full animate-in zoom-in-95 duration-300 relative">
      {/* Window Controls Header */}
      <div className="flex items-center justify-between mb-2 px-2 z-20 shrink-0">
        <div className="flex items-center gap-4">
             <button 
                onClick={onBack}
                className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 group"
             >
               <span className="group-hover:-translate-x-1 transition-transform">←</span> {lang === 'EN' ? 'Exit' : 'Salir'}
             </button>
             <div className="flex flex-col">
                 <h2 className="text-lg font-bold text-white/90 tracking-tight">{gameData.title}</h2>
                 <span className="text-xs font-black text-white/50">{gameData.category}</span>
             </div>
        </div>
        
        {/* Controls & Settings */}
        <div className="flex items-center gap-2">
            {/* Mobile Controls Toggle */}
            <button 
                onClick={toggleControls}
                className={`px-3 py-1 rounded text-xs font-bold border flex items-center gap-2 transition-colors ${showMobileControls ? 'bg-green-600 text-white border-green-500' : 'bg-gray-800 text-gray-400 border-gray-600'}`}
                title="Toggle On-Screen Controls"
            >
                <span>🎮</span> {showMobileControls ? 'ON' : 'OFF'}
            </button>
            
            {/* Control Mode Switch (Only visible if controls are on) */}
            {showMobileControls && (
                <button 
                    onClick={toggleControlMode}
                    className="px-3 py-1 rounded text-xs font-bold border bg-blue-600 text-white border-blue-500 hidden md:block"
                    title="Switch Control Type"
                >
                    {controlMode === 'DPAD' ? '✚ D-PAD' : '🕹️ ANALOG'}
                </button>
            )}
        </div>
      </div>

      {/* Game Container - Responsive Layout */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* The Game Canvas Area - Auto Scale */}
        <div className="flex-1 bg-nexus-950 rounded-xl border border-white/10 shadow-2xl overflow-hidden relative flex flex-col items-center justify-center mx-2 mb-2 ring-1 ring-white/5 group z-10">
            {/* This container ensures the game fits nicely */}
            <div className="w-full h-full flex items-center justify-center [&>canvas]:max-w-full [&>canvas]:max-h-full [&>canvas]:object-contain [&>canvas]:w-auto [&>canvas]:h-auto">
                {renderGame()}
            </div>

            {/* CRT Scanline Effect Overlay */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.02] bg-[url('https://upload.wikimedia.org/wikipedia/commons/1/1c/Scanline_Monitor_Effect.png')] bg-cover mix-blend-overlay z-40" />
        </div>

        {/* Mobile Controls Area - Controlled by Toggle */}
        {showMobileControls && (
            <div className="h-48 md:h-0 w-full shrink-0 relative md:hidden animate-in slide-in-from-bottom z-50">
                 <MobileControls mode={controlMode} onToggleMode={toggleControlMode} />
            </div>
        )}
      </div>
    </div>
  );
};
