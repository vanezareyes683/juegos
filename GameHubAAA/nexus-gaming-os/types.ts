
export type GameId = 
  | 'neon_memory' 
  | 'geometry_runner' 
  | 'cyber_fighter' 
  | 'neon_snake' 
  | 'cyber_bricks' 
  | 'neon_tetris'
  | 'hell_run'
  | 'block_quest'
  | 'space_assault'
  | 'match_three'
  | 'miner_tycoon'
  | 'card_battle'
  | 'jump_quest'
  | 'city_builder'
  | 'agar_clone'
  | 'mines_pro'
  | 'pac_ex'
  | 'chef_rush'
  | 'color_tube'
  | 'neon_drift'
  | 'super_plumber'
  | 'barrel_kong'
  | 'wild_hunter'
  | 'crime_city'
  | 'zombie_horde'
  | 'penalty_shootout'
  | 'word_search'
  | 'neon_solitaire'
  | 'contra_run'
  | 'clash_wars'
  | 'hidden_mystery'
  | 'cuarenta'
  | 'neon_chess'
  | 'neon_checkers'
  | 'chinese_checkers'
  | 'neon_crossword'
  | 'neon_tennis'
  | 'moto_xtreme'
  | 'cyber_racer'
  | 'neon_monopoly'
  | 'parchis'
  | 'hangman'
  | 'snakes_ladders'
  | 'neon_roulette'
  | 'cyber_slots'
  | 'neon_poker'
  | 'cyber_pool'
  | 'neon_sudoku'
  | 'gyro_maze'
  | 'tangle_master'
  | 'parking_master'
  | 'crystal_paint'
  | 'crystal_docs'
  | 'bubble_shooter'
  | 'neon_cutter'
  | 'poly_paint'
  | 'cyber_puzzle'
  | 'zen_home'
  | 'dentist_sim'
  | 'doctor_sim'
  | 'makeup_artist'
  | 'paintball_arena'
  | 'neon_pipes'
  | 'among_sus'
  | 'neon_pinball'
  | 'cosmic_ascent'
  | 'tic_tac_toe'
  | 'neon_runner'
  | 'millionaire_lawyer';

export type ViewState = 'BOOT' | 'HUB' | 'GAME';
export type Language = 'EN' | 'ES';

export interface GameMetadata {
  id: GameId;
  title: string;
  description: string;
  category: 'Arcade' | 'Action' | 'Strategy' | 'Puzzle' | 'Simulation' | 'RPG' | 'Racing' | 'Shooter' | 'Sports' | 'Card' | 'Board' | 'Casino' | 'Creative' | 'Productivity' | 'Trivia';
  imageUrl: string;
  color: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Extreme';
  tags: string[];
}

export interface UserProfile {
  username: string;
  level: number;
  xp: number;
  coins: number;
  avatarUrl: string;
}

export interface GameStats {
  score: number;
  highScore: number;
  isGameOver: boolean;
}
