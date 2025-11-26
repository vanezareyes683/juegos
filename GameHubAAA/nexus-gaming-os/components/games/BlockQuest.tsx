
import React, { useRef, useEffect, useState } from 'react';

// --- CONFIG & TYPES ---
const CHUNK_SIZE = 32; // Not used for infinite, but for logic batching
const WORLD_WIDTH = 200;
const WORLD_HEIGHT = 100;
const BLOCK_SIZE = 32;

type BlockType = 
    'AIR' | 'GRASS' | 'DIRT' | 'STONE' | 'BEDROCK' | 
    'WOOD' | 'LEAVES' | 'SAND' | 'WATER' | 
    'COAL_ORE' | 'IRON_ORE' | 'GOLD_ORE' | 'DIAMOND_ORE' |
    'PLANKS' | 'BRICK' | 'GLASS' | 'TORCH' | 'TNT';

type ItemType = BlockType | 'STICK' | 'WOOD_PICKAXE' | 'STONE_PICKAXE' | 'IRON_PICKAXE' | 'DIAMOND_PICKAXE' | 'APPLE' | 'BREAD';

interface Block {
    type: BlockType;
    light: number; // 0-15
    bgLight: number; // Sky light
}

interface ItemStack {
    type: ItemType;
    count: number;
    durability?: number;
    maxDurability?: number;
}

interface Recipe {
    result: ItemType;
    count: number;
    req: { type: ItemType; count: number }[];
}

const RECIPES: Recipe[] = [
    { result: 'PLANKS', count: 4, req: [{type: 'WOOD', count: 1}] },
    { result: 'STICK', count: 4, req: [{type: 'PLANKS', count: 2}] },
    { result: 'TORCH', count: 4, req: [{type: 'COAL_ORE', count: 1}, {type: 'STICK', count: 1}] },
    { result: 'WOOD_PICKAXE', count: 1, req: [{type: 'PLANKS', count: 3}, {type: 'STICK', count: 2}] },
    { result: 'STONE_PICKAXE', count: 1, req: [{type: 'STONE', count: 3}, {type: 'STICK', count: 2}] },
    { result: 'IRON_PICKAXE', count: 1, req: [{type: 'IRON_ORE', count: 3}, {type: 'STICK', count: 2}] },
    { result: 'BRICK', count: 1, req: [{type: 'STONE', count: 1}] },
];

const BLOCK_COLORS: Record<BlockType, string> = {
    AIR: 'transparent',
    GRASS: '#4ade80', DIRT: '#5d4037', STONE: '#78716c', BEDROCK: '#000000',
    WOOD: '#451a03', LEAVES: '#15803d', SAND: '#fde047', WATER: 'rgba(56, 189, 248, 0.6)',
    COAL_ORE: '#262626', IRON_ORE: '#e5e7eb', GOLD_ORE: '#fbbf24', DIAMOND_ORE: '#22d3ee',
    PLANKS: '#a87952', BRICK: '#b91c1c', GLASS: 'rgba(200,255,255,0.3)', TORCH: '#f59e0b', TNT: '#ef4444'
};

const TOOL_POWER: Record<string, number> = {
    'WOOD_PICKAXE': 2, 'STONE_PICKAXE': 4, 'IRON_PICKAXE': 6, 'DIAMOND_PICKAXE': 10, 'HAND': 1
};

const TEXTURE_PACKS = {
    CLASSIC: { name: 'Classic', grass: '#4ade80' },
    RETRO: { name: 'Retro 8-Bit', grass: '#00ff00' },
    REALISTIC: { name: 'HD Texture', grass: '#14532d' }
};

export const BlockQuest: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    
    // --- GAME STATE ---
    const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'INVENTORY' | 'SHOP'>('MENU');
    const [health, setHealth] = useState(10);
    const [hunger, setHunger] = useState(10);
    const [inventory, setInventory] = useState<ItemStack[]>(Array(9).fill(null).map((_, i) => 
        i === 0 ? {type: 'WOOD_PICKAXE', count: 1, durability: 50, maxDurability: 50} : null
    ));
    const [selectedSlot, setSelectedSlot] = useState(0);
    const [gems, setGems] = useState(100); // Premium Currency
    const [coins, setCoins] = useState(0);
    const [unlockedSkins, setUnlockedSkins] = useState(['Steve']);
    const [currentSkin, setCurrentSkin] = useState('Steve');
    const [texturePack, setTexturePack] = useState<keyof typeof TEXTURE_PACKS>('CLASSIC');
    const [perks, setPerks] = useState({ nightVision: false, autoSmelt: false, veinMiner: false });

    // --- ENGINE REFS ---
    const world = useRef<Block[][]>([]);
    const player = useRef({ x: WORLD_WIDTH/2 * BLOCK_SIZE, y: 0, vx: 0, vy: 0, w: 20, h: 56, grounded: false, facing: 1 });
    const camera = useRef({ x: 0, y: 0 });
    const keys = useRef<Record<string, boolean>>({});
    const mouse = useRef({ x: 0, y: 0, left: false, right: false });
    const time = useRef(0); // 0 - 24000
    const lightUpdateQueue = useRef<{x:number, y:number}[]>([]);
    
    // --- INITIALIZATION ---
    useEffect(() => {
        loadGame();
    }, []);

    const initWorld = () => {
        const w: Block[][] = [];
        for(let x=0; x<WORLD_WIDTH; x++) {
            const col: Block[] = [];
            // Terrain Generation
            const baseHeight = 40 + Math.sin(x * 0.05) * 10 + Math.sin(x * 0.2) * 2;
            const biome = x < 50 ? 'DESERT' : x > 150 ? 'SNOW' : 'PLAINS';
            
            for(let y=0; y<WORLD_HEIGHT; y++) {
                let type: BlockType = 'AIR';
                if (y >= WORLD_HEIGHT - 2) type = 'BEDROCK';
                else if (y > baseHeight) {
                    if (y < baseHeight + 4) type = biome === 'DESERT' ? 'SAND' : 'DIRT';
                    else type = 'STONE';

                    // Ores
                    if (type === 'STONE') {
                        const rand = Math.random();
                        if (rand > 0.98) type = 'COAL_ORE';
                        else if (rand > 0.99 && y > 60) type = 'IRON_ORE';
                        else if (rand > 0.995 && y > 80) type = 'GOLD_ORE';
                        else if (rand > 0.998 && y > 90) type = 'DIAMOND_ORE';
                    }
                } else if (Math.floor(y) === Math.floor(baseHeight)) {
                    type = biome === 'DESERT' ? 'SAND' : 'GRASS';
                }
                
                col.push({ type, light: 0, bgLight: 0 });
            }
            w.push(col);
        }
        // Trees
        for(let x=20; x<WORLD_WIDTH-20; x+= Math.floor(Math.random() * 10 + 5)) {
             let y = 0;
             while(y < WORLD_HEIGHT && w[x][y].type === 'AIR') y++;
             if(w[x][y].type === 'GRASS') {
                 const height = 4 + Math.floor(Math.random() * 3);
                 for(let i=1; i<=height; i++) w[x][y-i].type = 'WOOD';
                 // Leaves
                 for(let lx=x-2; lx<=x+2; lx++) {
                     for(let ly=y-height-2; ly<=y-height; ly++) {
                         if (lx >= 0 && lx < WORLD_WIDTH && ly >= 0 && w[lx][ly].type === 'AIR') {
                             w[lx][ly].type = 'LEAVES';
                         }
                     }
                 }
             }
        }

        world.current = w;
        player.current.y = 20 * BLOCK_SIZE; // Spawn high
        updateLighting();
    };

    const loadGame = () => {
        const save = localStorage.getItem('blockquest_save');
        if (save) {
            const data = JSON.parse(save);
            setGems(data.gems);
            setCoins(data.coins);
            setPerks(data.perks);
            setInventory(data.inv);
            setUnlockedSkins(data.skins);
            initWorld(); // For now regen world to save space, usually saving voxels is heavy
        } else {
            initWorld();
        }
    };

    const saveGame = () => {
        const data = {
            gems, coins, perks, inv: inventory, skins: unlockedSkins
        };
        localStorage.setItem('blockquest_save', JSON.stringify(data));
    };

    // --- LIGHTING ENGINE ---
    const updateLighting = () => {
        // Simple sky light propagation
        for(let x=0; x<WORLD_WIDTH; x++) {
            let light = 15;
            for(let y=0; y<WORLD_HEIGHT; y++) {
                const block = world.current[x][y];
                if (block.type !== 'AIR' && block.type !== 'GLASS' && block.type !== 'LEAVES') light = Math.max(0, light - 3);
                block.bgLight = light;
            }
        }
    };

    // --- PHYSICS LOOP ---
    useEffect(() => {
        if (gameState !== 'PLAYING') return;
        const loop = setInterval(update, 1000/60);
        const saveLoop = setInterval(saveGame, 10000); // Auto save 10s
        return () => { clearInterval(loop); clearInterval(saveLoop); };
    }, [gameState, perks, texturePack]);

    const update = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const p = player.current;
        const w = world.current;

        // Time
        time.current = (time.current + 0.5) % 2400; // 2400 ticks per day
        const brightness = perks.nightVision ? 1 : Math.max(0.2, Math.min(1, Math.abs(time.current - 1200) / 800));

        // Movement
        if (keys.current['a'] || keys.current['ArrowLeft']) { p.vx = -5; p.facing = -1; }
        else if (keys.current['d'] || keys.current['ArrowRight']) { p.vx = 5; p.facing = 1; }
        else p.vx *= 0.7;

        p.vy += 0.5; // Gravity
        if ((keys.current[' '] || keys.current['ArrowUp']) && p.grounded) { p.vy = -10; p.grounded = false; }

        // Collision X
        p.x += p.vx;
        checkCollision(0);
        // Collision Y
        p.y += p.vy;
        p.grounded = false;
        checkCollision(1);

        // Camera
        camera.current.x += (p.x - 400 - camera.current.x) * 0.1;
        camera.current.y += (p.y - 250 - camera.current.y) * 0.1;

        // Interaction
        handleInteraction();

        // --- RENDER ---
        ctx.fillStyle = `rgba(135, 206, 235, ${brightness})`; // Sky
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        if (time.current > 1800 || time.current < 600) { // Stars
             ctx.fillStyle = '#fff';
             for(let i=0; i<20; i++) ctx.fillRect(Math.random()*800, Math.random()*300, 2, 2);
        }

        const startX = Math.floor(Math.max(0, camera.current.x / BLOCK_SIZE));
        const startY = Math.floor(Math.max(0, camera.current.y / BLOCK_SIZE));
        const endX = Math.min(WORLD_WIDTH, startX + 27);
        const endY = Math.min(WORLD_HEIGHT, startY + 18);

        for (let x = startX; x < endX; x++) {
            for (let y = startY; y < endY; y++) {
                const block = w[x][y];
                if (block.type !== 'AIR') {
                    const px = Math.floor(x * BLOCK_SIZE - camera.current.x);
                    const py = Math.floor(y * BLOCK_SIZE - camera.current.y);
                    
                    // Block Color
                    let color = BLOCK_COLORS[block.type];
                    if (block.type === 'GRASS') color = TEXTURE_PACKS[texturePack].grass;

                    ctx.fillStyle = color;
                    ctx.fillRect(px, py, BLOCK_SIZE, BLOCK_SIZE);
                    
                    // Texture details
                    if (block.type === 'BRICK') {
                        ctx.fillStyle = 'rgba(0,0,0,0.2)';
                        ctx.fillRect(px, py+10, 32, 2); ctx.fillRect(px+10, py, 2, 32);
                    } else if (block.type.includes('ORE')) {
                        ctx.fillStyle = block.type === 'DIAMOND_ORE' ? '#fff' : '#000';
                        ctx.fillRect(px+10, py+10, 5, 5); ctx.fillRect(px+20, py+20, 4, 4);
                    }

                    // Lighting overlay
                    if (!perks.nightVision) {
                         const lightLevel = Math.max(block.light, block.bgLight * brightness);
                         const darkness = 1 - (lightLevel / 15);
                         if (darkness > 0) {
                             ctx.fillStyle = `rgba(0,0,0,${darkness})`;
                             ctx.fillRect(px, py, BLOCK_SIZE, BLOCK_SIZE);
                         }
                    }
                }
            }
        }

        // Player
        const px = p.x - camera.current.x;
        const py = p.y - camera.current.y;
        
        // Skin
        ctx.fillStyle = currentSkin === 'Steve' ? '#3b82f6' : currentSkin === 'Zombie' ? '#22c55e' : '#ef4444';
        ctx.fillRect(px, py, p.w, p.h);
        // Head
        ctx.fillStyle = '#fcd34d'; // Skin
        ctx.fillRect(px, py, p.w, 16);
        // Eyes
        ctx.fillStyle = '#000';
        ctx.fillRect(px + (p.facing===1 ? 12 : 4), py+4, 4, 4);

        // Selection Box
        const mx = mouse.current.x + camera.current.x;
        const my = mouse.current.y + camera.current.y;
        const bx = Math.floor(mx / BLOCK_SIZE);
        const by = Math.floor(my / BLOCK_SIZE);
        
        if (bx >= 0 && bx < WORLD_WIDTH && by >= 0 && by < WORLD_HEIGHT) {
            const dist = Math.hypot(p.x - bx*BLOCK_SIZE, p.y - by*BLOCK_SIZE);
            if (dist < 200) {
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 2;
                ctx.strokeRect(bx * BLOCK_SIZE - camera.current.x, by * BLOCK_SIZE - camera.current.y, BLOCK_SIZE, BLOCK_SIZE);
            }
        }
    };

    const checkCollision = (axis: number) => {
        const p = player.current;
        const w = world.current;
        
        const minX = Math.floor(p.x / BLOCK_SIZE);
        const maxX = Math.floor((p.x + p.w) / BLOCK_SIZE);
        const minY = Math.floor(p.y / BLOCK_SIZE);
        const maxY = Math.floor((p.y + p.h) / BLOCK_SIZE);

        for(let x=minX; x<=maxX; x++) {
            for(let y=minY; y<=maxY; y++) {
                if (x>=0 && x<WORLD_WIDTH && y>=0 && y<WORLD_HEIGHT) {
                    const block = w[x][y];
                    if (block.type !== 'AIR' && block.type !== 'TORCH' && block.type !== 'WATER') {
                        if (axis === 0) {
                            if (p.vx > 0) p.x = x * BLOCK_SIZE - p.w - 0.1;
                            else if (p.vx < 0) p.x = (x + 1) * BLOCK_SIZE + 0.1;
                            p.vx = 0;
                        } else {
                            if (p.vy > 0) { p.y = y * BLOCK_SIZE - p.h - 0.1; p.grounded = true; p.vy = 0; }
                            else if (p.vy < 0) { p.y = (y + 1) * BLOCK_SIZE + 0.1; p.vy = 0; }
                        }
                    }
                }
            }
        }
    };

    const handleInteraction = () => {
        const mx = mouse.current.x + camera.current.x;
        const my = mouse.current.y + camera.current.y;
        const bx = Math.floor(mx / BLOCK_SIZE);
        const by = Math.floor(my / BLOCK_SIZE);

        if (bx < 0 || bx >= WORLD_WIDTH || by < 0 || by >= WORLD_HEIGHT) return;
        
        // Range check
        const p = player.current;
        if (Math.hypot((p.x + p.w/2) - (bx * BLOCK_SIZE + BLOCK_SIZE/2), (p.y + p.h/2) - (by * BLOCK_SIZE + BLOCK_SIZE/2)) > 150) return;

        if (mouse.current.left) {
            // MINE
            const block = world.current[bx][by];
            if (block.type !== 'AIR') {
                // Check tool
                const held = inventory[selectedSlot];
                const toolPower = held && TOOL_POWER[held.type as string] ? TOOL_POWER[held.type as string] : 1;
                
                // Instant break in creative or if tool strong enough (simplified durability)
                if (Math.random() < 0.1 * toolPower) {
                    addToInventory(block.type, 1);
                    world.current[bx][by].type = 'AIR';
                    
                    // Reduce durability
                    if (held && held.durability && held.durability > 0) {
                        const newInv = [...inventory];
                        // @ts-ignore
                        newInv[selectedSlot].durability--;
                         // @ts-ignore
                        if (newInv[selectedSlot].durability <= 0) newInv[selectedSlot] = null;
                        setInventory(newInv);
                    }
                }
            }
            mouse.current.left = false; // Debounce
        }

        if (mouse.current.right) {
            // PLACE
            const held = inventory[selectedSlot];
            if (held && world.current[bx][by].type === 'AIR') {
                // Check intersection with player
                if (!(p.x < bx*BLOCK_SIZE+BLOCK_SIZE && p.x+p.w > bx*BLOCK_SIZE && p.y < by*BLOCK_SIZE+BLOCK_SIZE && p.y+p.h > by*BLOCK_SIZE)) {
                    world.current[bx][by].type = held.type as BlockType;
                    removeFromInventory(selectedSlot, 1);
                }
            }
            mouse.current.right = false;
        }
    };

    const addToInventory = (type: ItemType, count: number) => {
        setInventory(prev => {
            const next = [...prev];
            // Stack logic
            for(let i=0; i<9; i++) {
                if (next[i] && next[i]?.type === type && (next[i]?.count || 0) < 64) {
                     // @ts-ignore
                    next[i].count += count;
                    return next;
                }
            }
            // Empty slot
            for(let i=0; i<9; i++) {
                if (!next[i]) {
                    next[i] = { type, count };
                    return next;
                }
            }
            return next;
        });
        
        // Gems random drop
        if (Math.random() < 0.05) setGems(g => g + 1);
    };

    const removeFromInventory = (slot: number, count: number) => {
        setInventory(prev => {
            const next = [...prev];
            if (next[slot]) {
                 // @ts-ignore
                next[slot].count -= count;
                 // @ts-ignore
                if (next[slot].count <= 0) next[slot] = null;
            }
            return next;
        });
    };

    const craft = (recipe: Recipe) => {
        // Check reqs
        const hasReqs = recipe.req.every(r => {
            const inInv = inventory.find(i => i?.type === r.type);
            return inInv && inInv.count >= r.count;
        });

        if (hasReqs) {
            // Remove ingredients
            // Simplified: assumes first stack found has enough.
            const newInv = [...inventory];
            recipe.req.forEach(r => {
                const idx = newInv.findIndex(i => i?.type === r.type);
                if (idx > -1 && newInv[idx]) {
                     // @ts-ignore
                    newInv[idx].count -= r.count;
                     // @ts-ignore
                    if (newInv[idx].count <= 0) newInv[idx] = null;
                }
            });
            setInventory(newInv);
            addToInventory(recipe.result, recipe.count);
        }
    };

    // --- UI RENDERERS ---
    const renderHUD = () => (
        <div className="absolute inset-x-0 bottom-4 flex flex-col items-center z-10 pointer-events-none">
            {/* Hearts / Hunger */}
            <div className="flex justify-between w-[400px] mb-2 bg-black/50 p-2 rounded-lg">
                <div className="flex gap-1">{Array(10).fill(0).map((_,i) => <span key={i} className={i < health ? "text-red-500" : "text-gray-800"}>❤</span>)}</div>
                <div className="flex gap-1">{Array(10).fill(0).map((_,i) => <span key={i} className={i < hunger ? "text-orange-500" : "text-gray-800"}>🍗</span>)}</div>
            </div>
            
            {/* Hotbar */}
            <div className="flex bg-gray-800/90 p-2 rounded-xl border-4 border-gray-600 pointer-events-auto">
                {inventory.slice(0,9).map((item, i) => (
                    <div 
                        key={i} 
                        onClick={() => setSelectedSlot(i)}
                        className={`w-12 h-12 border-2 mx-1 flex items-center justify-center relative cursor-pointer ${selectedSlot === i ? 'border-white bg-white/20' : 'border-gray-600'}`}
                    >
                        {item && (
                            <>
                                <div className="w-6 h-6" style={{backgroundColor: BLOCK_COLORS[item.type as BlockType] || '#fff'}}></div>
                                <span className="absolute bottom-0 right-1 text-xs text-white font-bold">{item.count}</span>
                                {item.durability && (
                                    <div className="absolute bottom-0 left-0 w-full h-1 bg-red-900">
                                        <div className="h-full bg-green-500" style={{width: `${(item.durability/item.maxDurability!)*100}%`}}></div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );

    const renderInventory = () => (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 animate-in fade-in">
            <div className="bg-gray-700 p-8 rounded-xl border-4 border-gray-500 w-[800px] h-[500px] flex gap-8">
                {/* Crafting */}
                <div className="w-1/3 bg-gray-800 p-4 rounded overflow-y-auto">
                    <h3 className="text-white font-bold mb-4 border-b border-gray-600 pb-2">CRAFTING</h3>
                    <div className="space-y-2">
                        {RECIPES.map((r, i) => (
                            <button key={i} onClick={() => craft(r)} className="w-full bg-gray-600 p-2 rounded flex items-center justify-between hover:bg-gray-500">
                                <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 bg-white/10 rounded"></div>
                                    <span className="text-white text-sm">{r.result} x{r.count}</span>
                                </div>
                                <div className="text-xs text-gray-300">
                                    {r.req.map(rq => `${rq.count} ${rq.type}`).join(', ')}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Main Inventory */}
                <div className="flex-1">
                     <h3 className="text-white font-bold mb-4">INVENTORY</h3>
                     <div className="grid grid-cols-9 gap-2">
                         {inventory.map((item, i) => (
                             <div key={i} className={`w-12 h-12 bg-gray-600 border-2 border-gray-500 flex items-center justify-center relative ${selectedSlot === i ? 'border-yellow-400' : ''}`}>
                                 {item && (
                                     <>
                                        <div className="w-6 h-6" style={{backgroundColor: BLOCK_COLORS[item.type as BlockType] || '#fff'}}></div>
                                        <span className="absolute bottom-1 right-1 text-xs text-white">{item.count}</span>
                                     </>
                                 )}
                             </div>
                         ))}
                     </div>

                     <div className="mt-8 flex gap-4">
                         <button onClick={() => setGameState('PLAYING')} className="px-6 py-2 bg-green-600 text-white font-bold rounded hover:bg-green-500">RESUME</button>
                         <button onClick={() => setGameState('SHOP')} className="px-6 py-2 bg-purple-600 text-white font-bold rounded hover:bg-purple-500">GEM SHOP 💎</button>
                     </div>
                </div>
            </div>
        </div>
    );

    const renderShop = () => (
        <div className="absolute inset-0 bg-purple-900/90 flex items-center justify-center z-30">
            <div className="bg-white p-8 rounded-xl shadow-2xl max-w-2xl w-full">
                <div className="flex justify-between items-center mb-8">
                    <h2 className="text-3xl font-black text-purple-600">BLOCK STORE</h2>
                    <div className="text-xl font-bold">💎 {gems}</div>
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                    {/* Skins */}
                    <div className="space-y-4">
                        <h3 className="font-bold text-gray-500 uppercase">Character Skins</h3>
                        {['Steve', 'Zombie', 'Knight'].map(skin => (
                            <div key={skin} className="flex justify-between items-center p-3 bg-gray-100 rounded">
                                <span>{skin}</span>
                                {unlockedSkins.includes(skin) ? (
                                    <button 
                                        onClick={() => setCurrentSkin(skin)} 
                                        className={`px-3 py-1 text-xs rounded font-bold ${currentSkin === skin ? 'bg-green-500 text-white' : 'bg-gray-300'}`}
                                    >
                                        {currentSkin === skin ? 'EQUIPPED' : 'EQUIP'}
                                    </button>
                                ) : (
                                    <button 
                                        onClick={() => { if (gems >= 50) { setGems(g => g-50); setUnlockedSkins(s => [...s, skin]); }}}
                                        className="px-3 py-1 bg-purple-600 text-white text-xs rounded font-bold"
                                    >
                                        BUY 50💎
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Perks */}
                    <div className="space-y-4">
                        <h3 className="font-bold text-gray-500 uppercase">Gadgets</h3>
                        <div className="flex justify-between items-center p-3 bg-gray-100 rounded">
                            <span>Night Vision Goggles</span>
                            {perks.nightVision ? <span className="text-green-500 text-xs font-bold">OWNED</span> : 
                            <button onClick={() => {if(gems>=100){setGems(g=>g-100); setPerks(p=>({...p, nightVision:true}))}}} className="px-3 py-1 bg-purple-600 text-white text-xs rounded font-bold">100💎</button>}
                        </div>
                        
                         <div className="space-y-4 mt-4">
                            <h3 className="font-bold text-gray-500 uppercase">Texture Packs</h3>
                            {Object.keys(TEXTURE_PACKS).map(k => (
                                <button key={k} onClick={() => setTexturePack(k as any)} className={`w-full p-2 rounded border text-left text-sm font-bold ${texturePack===k ? 'bg-blue-100 border-blue-500' : 'bg-white'}`}>
                                    {TEXTURE_PACKS[k as keyof typeof TEXTURE_PACKS].name}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
                
                <button onClick={() => setGameState('INVENTORY')} className="mt-8 w-full py-3 bg-gray-200 font-bold rounded hover:bg-gray-300">BACK TO INVENTORY</button>
            </div>
        </div>
    );

    // --- INPUT HANDLING ---
    useEffect(() => {
        const kd = (e: KeyboardEvent) => {
            keys.current[e.key] = true;
            if (e.key === 'e') setGameState(prev => prev === 'PLAYING' ? 'INVENTORY' : 'PLAYING');
            if (e.key >= '1' && e.key <= '9') setSelectedSlot(parseInt(e.key) - 1);
        };
        const ku = (e: KeyboardEvent) => keys.current[e.key] = false;
        const mm = (e: MouseEvent) => {
            const r = canvasRef.current?.getBoundingClientRect();
            if (r) { mouse.current.x = e.clientX - r.left; mouse.current.y = e.clientY - r.top; }
        };
        const md = (e: MouseEvent) => {
            if (e.button === 0) mouse.current.left = true;
            if (e.button === 2) mouse.current.right = true;
        };
        const mu = (e: MouseEvent) => {
             if (e.button === 0) mouse.current.left = false;
             if (e.button === 2) mouse.current.right = false;
        };
        
        window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
        window.addEventListener('mousemove', mm); window.addEventListener('mousedown', md); window.addEventListener('mouseup', mu);
        return () => {
             window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
             window.removeEventListener('mousemove', mm); window.removeEventListener('mousedown', md); window.removeEventListener('mouseup', mu);
        }
    }, []);

    return (
        <div className="relative w-full h-full bg-black" onContextMenu={e => e.preventDefault()}>
            <canvas ref={canvasRef} width={800} height={500} className="w-full h-full image-pixelated" />
            
            {gameState === 'PLAYING' && renderHUD()}
            {gameState === 'INVENTORY' && renderInventory()}
            {gameState === 'SHOP' && renderShop()}
            {gameState === 'MENU' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-green-900 z-50">
                    <h1 className="text-6xl font-black text-white mb-4 drop-shadow-[0_5px_0_#000] italic">BLOCK QUEST 3D</h1>
                    <button onClick={() => { initWorld(); setGameState('PLAYING'); }} className="px-10 py-4 bg-green-500 border-b-8 border-green-700 text-white font-black text-2xl rounded hover:translate-y-1 active:border-b-0 active:translate-y-2 transition-all">PLAY GAME</button>
                    <div className="mt-4 text-white/50 font-mono">WASD to Move • E for Inventory • CLICK to Mine</div>
                </div>
            )}
        </div>
    );
};
