
import { GameMetadata } from './types';

export const GAMES_DATA: GameMetadata[] = [
  // --- ACTION & SHOOTER ---
  {
    id: 'hell_run',
    title: 'HellRun Retro FPS',
    description: 'Survive the maze. Blast demons into diamond shards. A modernized raycasting shooter with explorable levels.',
    category: 'Action',
    imageUrl: 'https://picsum.photos/id/237/600/400',
    color: 'from-red-600 to-orange-900',
    difficulty: 'Hard',
    tags: ['FPS', 'Retro', 'Shooter']
  },
  {
    id: 'paintball_arena',
    title: 'Paintball Arena Pro',
    description: 'Tactical splatter combat. Upgrade your marker, cover the arena in color, and defeat the rival team.',
    category: 'Shooter',
    imageUrl: 'https://picsum.photos/id/1067/600/400',
    color: 'from-yellow-400 to-orange-600',
    difficulty: 'Hard',
    tags: ['Shooter', 'Sports', 'Action']
  },
  {
    id: 'among_sus',
    title: 'Space Traitors',
    description: 'Social Deduction. Find the Impostor or Sabotage the ship. Includes Voting and Tasks.',
    category: 'Action',
    imageUrl: 'https://picsum.photos/id/1002/600/400',
    color: 'from-red-600 to-red-900',
    difficulty: 'Medium',
    tags: ['Strategy', 'Social', 'Survival']
  },
  {
    id: 'contra_run',
    title: 'Jungle Commando',
    description: 'Classic Run & Gun action. Collect the Spread Gun, defeat the Red Falcon army, and destroy the alien wall.',
    category: 'Action',
    imageUrl: 'https://picsum.photos/id/230/600/400',
    color: 'from-blue-700 to-red-700',
    difficulty: 'Extreme',
    tags: ['Retro', 'Shooter', 'Platformer']
  },
  {
    id: 'wild_hunter',
    title: 'Wild Hunter Extreme',
    description: 'Precision hunting with Wind Physics and Scopes. Duck Hunt style arcade action.',
    category: 'Shooter',
    imageUrl: 'https://picsum.photos/id/237/600/400',
    color: 'from-green-700 to-green-900',
    difficulty: 'Medium',
    tags: ['Shooter', 'Hunting', 'Simulation']
  },
  {
    id: 'crime_city',
    title: 'Crime City Crisis',
    description: 'Tactical cover shooter. Use sniper scopes, avoid civilians, and take down armored bosses.',
    category: 'Shooter',
    imageUrl: 'https://picsum.photos/id/203/600/400',
    color: 'from-slate-700 to-slate-900',
    difficulty: 'Hard',
    tags: ['Shooter', 'Action', 'Tactical']
  },
  {
    id: 'space_assault',
    title: 'Triangle Void Shooter',
    description: '360° geometric chaos. Survive waves of neon shapes in this asteroid-style shooter.',
    category: 'Arcade',
    imageUrl: 'https://picsum.photos/id/43/600/400',
    color: 'from-indigo-600 to-violet-800',
    difficulty: 'Hard',
    tags: ['Space', 'Shooter', 'Arcade']
  },
  {
    id: 'zombie_horde',
    title: 'Zombie Horde Multiplier',
    description: 'Run, Jump Mines, Shoot Barriers. Multiply your squad to destroy the base.',
    category: 'Action',
    imageUrl: 'https://picsum.photos/id/100/600/400',
    color: 'from-green-600 to-lime-900',
    difficulty: 'Medium',
    tags: ['Runner', 'Math', 'Zombies']
  },
  {
    id: 'neon_runner',
    title: 'Neon Runner 3D',
    description: 'Infinite high-speed run. Dodge barriers, slide under beams, and jump trains in a cyberpunk city.',
    category: 'Action',
    imageUrl: 'https://picsum.photos/id/299/600/400',
    color: 'from-cyan-600 to-blue-900',
    difficulty: 'Hard',
    tags: ['Runner', '3D', 'Endless']
  },

  // --- ARCADE & PLATFORMER ---
  {
    id: 'neon_pinball',
    title: 'Cyber Pinball',
    description: 'Retro Arcade Action. Bumpers, Flippers, and Multiball madness.',
    category: 'Arcade',
    imageUrl: 'https://picsum.photos/id/133/600/400',
    color: 'from-purple-600 to-blue-600',
    difficulty: 'Medium',
    tags: ['Arcade', 'Physics', 'Classic']
  },
  {
    id: 'cosmic_ascent',
    title: 'Cosmic Ascent',
    description: 'Jump higher and higher. Avoid black holes and use jetpacks.',
    category: 'Arcade',
    imageUrl: 'https://picsum.photos/id/200/600/400',
    color: 'from-blue-600 to-cyan-600',
    difficulty: 'Medium',
    tags: ['Platformer', 'Jumper', 'Endless']
  },
  {
    id: 'super_plumber',
    title: 'Super Pixel Bros',
    description: 'Advanced Platformer. Eat Mushrooms, throw Fireballs, and defeat the boss.',
    category: 'Action',
    imageUrl: 'https://picsum.photos/id/158/600/400',
    color: 'from-red-500 to-blue-600',
    difficulty: 'Medium',
    tags: ['Platformer', 'Classic', 'Adventure']
  },
  {
    id: 'barrel_kong',
    title: 'Barrel Kong Legacy',
    description: 'Climb ladders, avoid barrels, and save the princess.',
    category: 'Arcade',
    imageUrl: 'https://picsum.photos/id/1060/600/400',
    color: 'from-red-800 to-red-950',
    difficulty: 'Hard',
    tags: ['Arcade', 'Retro', 'Platformer']
  },
  {
    id: 'geometry_runner',
    title: 'Geometry Runner Prime',
    description: 'High-speed rhythm platformer. Fly rockets and jump spikes to the beat.',
    category: 'Action',
    imageUrl: 'https://picsum.photos/id/20/600/400',
    color: 'from-green-500 to-emerald-700',
    difficulty: 'Hard',
    tags: ['Rhythm', 'Runner', 'Reflexes']
  },
  {
    id: 'pac_ex',
    title: 'Pac-Ex World',
    description: 'Evolved maze runner. Dynamic Dungeons and Smart Ghosts.',
    category: 'Arcade',
    imageUrl: 'https://picsum.photos/id/56/600/400',
    color: 'from-yellow-400 to-yellow-600',
    difficulty: 'Medium',
    tags: ['Arcade', 'Maze', 'Classic']
  },
  {
    id: 'neon_snake',
    title: 'Neon Snake Evolution',
    description: 'The classic evolved. Collect energy nodes to grow.',
    category: 'Arcade',
    imageUrl: 'https://picsum.photos/id/133/600/400',
    color: 'from-yellow-400 to-orange-500',
    difficulty: 'Medium',
    tags: ['Classic', 'Retro', 'Skill']
  },
  {
    id: 'cyber_bricks',
    title: 'Cyber Bricks Breaker',
    description: 'Smash through firewalls in this breakout-style arcade hit.',
    category: 'Arcade',
    imageUrl: 'https://picsum.photos/id/119/600/400',
    color: 'from-blue-500 to-cyan-600',
    difficulty: 'Easy',
    tags: ['Classic', 'Physics', 'Casual']
  },
  {
    id: 'bubble_shooter',
    title: 'Neon Bubbles',
    description: 'Match 3 colors to clear the matrix. Use the cannon to launch energy orbs.',
    category: 'Arcade',
    imageUrl: 'https://picsum.photos/id/20/600/400',
    color: 'from-pink-500 to-purple-600',
    difficulty: 'Medium',
    tags: ['Arcade', 'Puzzle', 'Shooter']
  },
  {
    id: 'neon_cutter',
    title: 'Neon Cutter: Map Slice',
    description: 'Slice the map to claim territory. Avoid the cyber-spiders.',
    category: 'Arcade',
    imageUrl: 'https://picsum.photos/id/132/600/400',
    color: 'from-cyan-500 to-blue-600',
    difficulty: 'Hard',
    tags: ['Arcade', 'Strategy', 'Skill']
  },
  {
    id: 'agar_clone',
    title: 'Grow.IO Universe',
    description: 'Eat smaller cells, avoid larger ones. Dominate the server.',
    category: 'Action',
    imageUrl: 'https://picsum.photos/id/112/600/400',
    color: 'from-lime-500 to-green-700',
    difficulty: 'Hard',
    tags: ['IO', 'Survival', 'Multiplayer']
  },
  {
    id: 'cyber_fighter',
    title: 'Cyber Fighter',
    description: 'Arcade fighting game. Use combos and special moves to defeat opponents.',
    category: 'Action',
    imageUrl: 'https://picsum.photos/id/1022/600/400',
    color: 'from-red-500 to-purple-900',
    difficulty: 'Medium',
    tags: ['Fighting', 'Action', 'Arcade']
  },

  // --- RACING & SPORTS ---
  {
    id: 'neon_drift',
    title: 'Neon GT Racing',
    description: 'Pro Racing Sim. Drive Lotus-style supercars, drift on dirt tracks, and upgrade your engine.',
    category: 'Racing',
    imageUrl: 'https://picsum.photos/id/111/600/400',
    color: 'from-fuchsia-600 to-purple-900',
    difficulty: 'Hard',
    tags: ['Racing', 'Cars', 'Tuning']
  },
  {
    id: 'moto_xtreme',
    title: 'Moto Xtreme Trials',
    description: 'Physics-based bike balancing. Lean, jump, and crash through neon hills.',
    category: 'Racing',
    imageUrl: 'https://picsum.photos/id/191/600/400',
    color: 'from-orange-500 to-red-800',
    difficulty: 'Hard',
    tags: ['Racing', 'Physics', 'Simulation']
  },
  {
    id: 'cyber_racer',
    title: 'Cyber Traffic Racer F1',
    description: 'Formula 1 style dodging. Use Nitro, weave through traffic, and unlock tracks.',
    category: 'Racing',
    imageUrl: 'https://picsum.photos/id/183/600/400',
    color: 'from-cyan-500 to-blue-800',
    difficulty: 'Medium',
    tags: ['Racing', 'Action', 'Endless']
  },
  {
    id: 'penalty_shootout',
    title: 'World Penalty Pro',
    description: 'The ultimate soccer showdown. Pick your country and win the world cup.',
    category: 'Sports',
    imageUrl: 'https://picsum.photos/id/1055/600/400',
    color: 'from-green-500 to-blue-600',
    difficulty: 'Medium',
    tags: ['Soccer', 'Sports', 'Physics']
  },
  {
    id: 'neon_tennis',
    title: 'Neon Tennis League',
    description: 'High-speed futuristic ping pong. Multiplayer supported.',
    category: 'Sports',
    imageUrl: 'https://picsum.photos/id/160/600/400',
    color: 'from-pink-600 to-purple-900',
    difficulty: 'Hard',
    tags: ['Sports', 'Arcade', 'Multiplayer']
  },
  {
    id: 'cyber_pool',
    title: 'Cyber 8-Ball Pool',
    description: 'Realistic billiards physics with neon aesthetics.',
    category: 'Sports',
    imageUrl: 'https://picsum.photos/id/390/600/400',
    color: 'from-green-700 to-emerald-900',
    difficulty: 'Medium',
    tags: ['Sports', 'Physics', 'Simulation']
  },

  // --- PUZZLE & BRAIN ---
  {
    id: 'millionaire_lawyer',
    title: 'Legal Eagle: Millionaire',
    description: 'The ultimate legal trivia challenge. Answer 15 questions to win $1,000,000. Use your Lifelines!',
    category: 'Trivia',
    imageUrl: 'https://picsum.photos/id/1010/600/400',
    color: 'from-blue-900 to-slate-900',
    difficulty: 'Hard',
    tags: ['Trivia', 'Quiz', 'Law']
  },
  {
    id: 'tic_tac_toe',
    title: 'Neon Tac Toe',
    description: 'Classic strategy. Play against an unbeatable AI or a friend.',
    category: 'Board',
    imageUrl: 'https://picsum.photos/id/1045/600/400',
    color: 'from-cyan-600 to-blue-900',
    difficulty: 'Easy',
    tags: ['Board', 'Classic', 'Strategy']
  },
  {
    id: 'neon_pipes',
    title: 'Neon Pipes: Cyber Flow',
    description: 'Connect the cooling systems before the reactor overheats.',
    category: 'Puzzle',
    imageUrl: 'https://picsum.photos/id/250/600/400',
    color: 'from-cyan-500 to-blue-700',
    difficulty: 'Medium',
    tags: ['Puzzle', 'Logic', 'Time']
  },
  {
    id: 'neon_tetris',
    title: 'Tetris Crystal DX',
    description: 'The definitive block stacker. 12 Themes, Ghost Pieces, and particle effects.',
    category: 'Puzzle',
    imageUrl: 'https://picsum.photos/id/236/600/400',
    color: 'from-purple-600 to-pink-600',
    difficulty: 'Hard',
    tags: ['Puzzle', 'Classic', 'Strategy']
  },
  {
    id: 'mines_pro',
    title: 'Mines Pro Max',
    description: 'Tactical minesweeper with Tech-Scanner and Blast Shields.',
    category: 'Puzzle',
    imageUrl: 'https://picsum.photos/id/134/600/400',
    color: 'from-gray-700 to-gray-900',
    difficulty: 'Extreme',
    tags: ['Puzzle', 'Logic', 'Tactical']
  },
  {
    id: 'color_tube',
    title: 'Color Tube Master',
    description: 'Relaxing liquid physics puzzle. Sort the neon fluids.',
    category: 'Puzzle',
    imageUrl: 'https://picsum.photos/id/106/600/400',
    color: 'from-cyan-400 to-blue-600',
    difficulty: 'Easy',
    tags: ['Puzzle', 'Relaxing', 'Logic']
  },
  {
    id: 'match_three',
    title: 'Sweet Dimension',
    description: 'Match the neon candies to overload the sugar matrix.',
    category: 'Puzzle',
    imageUrl: 'https://picsum.photos/id/88/600/400',
    color: 'from-pink-500 to-rose-600',
    difficulty: 'Easy',
    tags: ['Puzzle', 'Match-3', 'Casual']
  },
  {
    id: 'neon_sudoku',
    title: 'Neon Sudoku',
    description: 'Classic logic puzzle with a modern twist.',
    category: 'Puzzle',
    imageUrl: 'https://picsum.photos/id/20/600/400',
    color: 'from-blue-600 to-indigo-800',
    difficulty: 'Hard',
    tags: ['Puzzle', 'Brain', 'Logic']
  },
  {
    id: 'word_search',
    title: 'Word Hunt Pro',
    description: 'Professional Word Search. Multiple categories and challenges.',
    category: 'Puzzle',
    imageUrl: 'https://picsum.photos/id/366/600/400',
    color: 'from-indigo-500 to-blue-600',
    difficulty: 'Medium',
    tags: ['Word', 'Puzzle', 'Brain']
  },
  {
    id: 'neon_crossword',
    title: 'Crypto Crossword',
    description: 'Crack the code. Solve tech and gaming themed clues.',
    category: 'Puzzle',
    imageUrl: 'https://picsum.photos/id/435/600/400',
    color: 'from-emerald-600 to-teal-900',
    difficulty: 'Medium',
    tags: ['Word', 'Puzzle', 'Brain']
  },
  {
    id: 'gyro_maze',
    title: 'Gyro Maze: Ball Balance',
    description: 'Guide the ball through the labyrinth. Tilt the board to avoid traps.',
    category: 'Puzzle',
    imageUrl: 'https://picsum.photos/id/10/600/400',
    color: 'from-stone-800 to-stone-950',
    difficulty: 'Hard',
    tags: ['Physics', 'Maze', 'Skill']
  },
  {
    id: 'tangle_master',
    title: 'Tangle Master: Neon Knots',
    description: 'Untangle the cyber-threads. Drag nodes until no lines intersect.',
    category: 'Puzzle',
    imageUrl: 'https://picsum.photos/id/20/600/400',
    color: 'from-violet-600 to-fuchsia-900',
    difficulty: 'Medium',
    tags: ['Logic', 'Brain', 'Relaxing']
  },
  {
    id: 'cyber_puzzle',
    title: 'Cyber Jigsaw',
    description: 'Reassemble corrupted data images.',
    category: 'Puzzle',
    imageUrl: 'https://picsum.photos/id/215/600/400',
    color: 'from-teal-500 to-emerald-600',
    difficulty: 'Medium',
    tags: ['Puzzle', 'Relaxing', 'Brain']
  },
  {
    id: 'hidden_mystery',
    title: 'Noir Files: Hidden Crimes',
    description: 'Find hidden clues in cluttered crime scenes.',
    category: 'Puzzle',
    imageUrl: 'https://picsum.photos/id/201/600/400',
    color: 'from-slate-800 to-gray-900',
    difficulty: 'Hard',
    tags: ['Puzzle', 'Hidden Object', 'Detective']
  },
  {
    id: 'neon_memory',
    title: 'Neural Memory Link',
    description: 'Hack the system by matching data pairs.',
    category: 'Puzzle',
    imageUrl: 'https://picsum.photos/id/16/600/400',
    color: 'from-indigo-500 to-purple-800',
    difficulty: 'Easy',
    tags: ['Brain', 'Memory', 'Casual']
  },

  // --- STRATEGY & BOARD ---
  {
    id: 'clash_wars',
    title: 'Clash Wars: Kingdoms',
    description: 'Build your fortress, train armies, and raid enemy bases for loot.',
    category: 'Strategy',
    imageUrl: 'https://picsum.photos/id/1040/600/400',
    color: 'from-yellow-600 to-orange-800',
    difficulty: 'Hard',
    tags: ['Strategy', 'Base Building', 'RTS']
  },
  {
    id: 'card_battle',
    title: 'Elemental Royale',
    description: 'Strategic card battler. Master Fire, Ice, and Void elements.',
    category: 'Strategy',
    imageUrl: 'https://picsum.photos/id/104/600/400',
    color: 'from-blue-600 to-purple-700',
    difficulty: 'Medium',
    tags: ['Cards', 'Strategy', 'PvP']
  },
  {
    id: 'neon_monopoly',
    title: 'Neon Poly: Cyber Tycoon',
    description: 'The ultimate property trading board game.',
    category: 'Board',
    imageUrl: 'https://picsum.photos/id/1076/600/400',
    color: 'from-indigo-600 to-blue-900',
    difficulty: 'Hard',
    tags: ['Board', 'Strategy', 'Economy']
  },
  {
    id: 'parchis',
    title: 'Neon Ludo: Parchís Pro',
    description: 'The classic board game evolved. 4 Player support.',
    category: 'Board',
    imageUrl: 'https://picsum.photos/id/1025/600/400',
    color: 'from-red-600 to-blue-600',
    difficulty: 'Medium',
    tags: ['Board', 'Classic', 'Multiplayer']
  },
  {
    id: 'neon_chess',
    title: 'Neon Chess Grandmaster',
    description: 'Classic strategy with a cyberpunk aesthetic.',
    category: 'Board',
    imageUrl: 'https://picsum.photos/id/1047/600/400',
    color: 'from-blue-600 to-indigo-900',
    difficulty: 'Hard',
    tags: ['Board', 'Strategy', 'Classic']
  },
  {
    id: 'neon_checkers',
    title: 'Cyber Checkers',
    description: 'Jump, capture, and king your pieces.',
    category: 'Board',
    imageUrl: 'https://picsum.photos/id/1042/600/400',
    color: 'from-red-600 to-rose-900',
    difficulty: 'Medium',
    tags: ['Board', 'Strategy', 'Classic']
  },
  {
    id: 'chinese_checkers',
    title: 'Star Tactics',
    description: 'Race your marbles across the hex-grid star.',
    category: 'Board',
    imageUrl: 'https://picsum.photos/id/406/600/400',
    color: 'from-yellow-500 to-orange-700',
    difficulty: 'Hard',
    tags: ['Board', 'Strategy', 'Logic']
  },
  {
    id: 'snakes_ladders',
    title: 'Dragons & Ladders',
    description: 'Climb ladders, avoid dragons.',
    category: 'Board',
    imageUrl: 'https://picsum.photos/id/1021/600/400',
    color: 'from-emerald-600 to-teal-800',
    difficulty: 'Easy',
    tags: ['Board', 'Luck', 'Classic']
  },
  {
    id: 'cuarenta',
    title: 'Ecuavoley Cards: 40 Pro',
    description: 'The classic Ecuadorian card game. Caída, Limpia, and Cartón!',
    category: 'Card',
    imageUrl: 'https://picsum.photos/id/443/600/400',
    color: 'from-blue-800 to-yellow-600',
    difficulty: 'Hard',
    tags: ['Card', 'Traditional', 'Strategy']
  },
  {
    id: 'neon_solitaire',
    title: 'Neon Solitaire',
    description: 'Classic Klondike with a cyberpunk twist.',
    category: 'Card',
    imageUrl: 'https://picsum.photos/id/26/600/400',
    color: 'from-indigo-500 to-fuchsia-600',
    difficulty: 'Medium',
    tags: ['Card', 'Classic', 'Brain']
  },
  {
    id: 'neon_poker',
    title: 'Neon Hold\'em Poker',
    description: 'High stakes Texas Hold\'em. Bluff, bet, and win against pro AI.',
    category: 'Card',
    imageUrl: 'https://picsum.photos/id/445/600/400',
    color: 'from-red-800 to-black',
    difficulty: 'Hard',
    tags: ['Card', 'Casino', 'Strategy']
  },

  // --- SIMULATION & CREATIVE ---
  {
    id: 'block_quest',
    title: 'Block Quest World',
    description: 'Mine, craft, and build in an infinite procedural voxel world.',
    category: 'Simulation',
    imageUrl: 'https://picsum.photos/id/28/600/400',
    color: 'from-green-600 to-emerald-800',
    difficulty: 'Medium',
    tags: ['Sandbox', 'Building', 'Voxel']
  },
  {
    id: 'city_builder',
    title: 'Mega City Builder',
    description: 'Construct your neon metropolis. Manage power and population.',
    category: 'Simulation',
    imageUrl: 'https://picsum.photos/id/216/600/400',
    color: 'from-cyan-600 to-blue-800',
    difficulty: 'Medium',
    tags: ['Tycoon', 'City', 'Management']
  },
  {
    id: 'miner_tycoon',
    title: 'DeepDrill Tycoon',
    description: 'Dig deep, upgrade your laser drill, and find rare crystals.',
    category: 'Simulation',
    imageUrl: 'https://picsum.photos/id/76/600/400',
    color: 'from-yellow-600 to-orange-800',
    difficulty: 'Easy',
    tags: ['Idle', 'Clicker', 'Mining']
  },
  {
    id: 'chef_rush',
    title: 'Chef Rush XXL',
    description: 'High-speed kitchen management. Serve orders before customers leave!',
    category: 'Simulation',
    imageUrl: 'https://picsum.photos/id/292/600/400',
    color: 'from-orange-500 to-red-500',
    difficulty: 'Medium',
    tags: ['Cooking', 'Time Management', 'Casual']
  },
  {
    id: 'parking_master',
    title: 'Precision Parking: Valet Pro',
    description: 'Master the art of parking. Realistic steering physics.',
    category: 'Simulation',
    imageUrl: 'https://picsum.photos/id/183/600/400',
    color: 'from-zinc-700 to-stone-900',
    difficulty: 'Hard',
    tags: ['Driving', 'Physics', 'Cars']
  },
  {
    id: 'zen_home',
    title: 'Zen Home Designer',
    description: 'Interior design simulator. Arrange furniture, lights, and gadgets.',
    category: 'Simulation',
    imageUrl: 'https://picsum.photos/id/201/600/400',
    color: 'from-amber-500 to-orange-600',
    difficulty: 'Easy',
    tags: ['Design', 'Creative', 'Decor']
  },
  {
    id: 'dentist_sim',
    title: 'Pro Dentist Cyber',
    description: 'Fix cybernetic teeth. Drill cavities, clean plaque, and install neon fillings.',
    category: 'Simulation',
    imageUrl: 'https://picsum.photos/id/338/600/400',
    color: 'from-blue-400 to-cyan-500',
    difficulty: 'Medium',
    tags: ['Simulation', 'Medical', 'Job']
  },
  {
    id: 'doctor_sim',
    title: 'Cyber Surgeon',
    description: 'Perform operations on androids. Monitor vitals, make incisions.',
    category: 'Simulation',
    imageUrl: 'https://picsum.photos/id/400/600/400',
    color: 'from-green-500 to-emerald-700',
    difficulty: 'Hard',
    tags: ['Simulation', 'Medical', 'Job']
  },
  {
    id: 'crystal_paint',
    title: 'Crystal Paint Studio',
    description: 'Professional creative suite. Draw, edit, and create pixel art.',
    category: 'Creative',
    imageUrl: 'https://picsum.photos/id/450/600/400',
    color: 'from-fuchsia-600 to-purple-800',
    difficulty: 'Easy',
    tags: ['Art', 'Tool', 'Creative']
  },
  {
    id: 'poly_paint',
    title: 'Poly Paint: Art by Number',
    description: 'Relax and color complex low-poly 3D models.',
    category: 'Creative',
    imageUrl: 'https://picsum.photos/id/102/600/400',
    color: 'from-indigo-500 to-violet-600',
    difficulty: 'Easy',
    tags: ['Art', 'Relaxing', 'Coloring']
  },
  {
    id: 'makeup_artist',
    title: 'Glamour Studio',
    description: 'Professional styling suite. Hair, makeup, and accessories.',
    category: 'Creative',
    imageUrl: 'https://picsum.photos/id/342/600/400',
    color: 'from-fuchsia-500 to-pink-600',
    difficulty: 'Easy',
    tags: ['Creative', 'Fashion', 'Style']
  },
  {
    id: 'crystal_docs',
    title: 'Crystal Docs: Cyber Writer',
    description: 'A professional-grade word processor embedded in the OS.',
    category: 'Productivity',
    imageUrl: 'https://picsum.photos/id/160/600/400',
    color: 'from-blue-600 to-cyan-800',
    difficulty: 'Easy',
    tags: ['Tool', 'Writing', 'Office']
  },

  // --- CASINO ---
  {
    id: 'neon_roulette',
    title: 'Neon Royale Roulette',
    description: 'Place your bets on the spinning neon wheel. High stakes, huge rewards.',
    category: 'Casino',
    imageUrl: 'https://picsum.photos/id/453/600/400',
    color: 'from-purple-600 to-pink-600',
    difficulty: 'Medium',
    tags: ['Casino', 'Luck', 'Betting']
  },
  {
    id: 'cyber_slots',
    title: 'Cyber Slots 777',
    description: 'Spin the holographic reels. Match the neon 7s for the Mega Jackpot.',
    category: 'Casino',
    imageUrl: 'https://picsum.photos/id/430/600/400',
    color: 'from-yellow-500 to-amber-700',
    difficulty: 'Easy',
    tags: ['Casino', 'Slots', 'Jackpot']
  }
];
