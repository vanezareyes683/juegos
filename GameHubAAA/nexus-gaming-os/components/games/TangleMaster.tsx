
import React, { useRef, useEffect, useState } from 'react';

interface Node {
    id: number;
    x: number;
    y: number;
    radius: number;
}

interface Line {
    start: number; // Node ID
    end: number; // Node ID
    intersecting: boolean;
}

export const TangleMaster: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [level, setLevel] = useState(1);
    const [nodes, setNodes] = useState<Node[]>([]);
    const [lines, setLines] = useState<Line[]>([]);
    const [isSolved, setIsSolved] = useState(false);
    const [dragging, setDragging] = useState<number | null>(null);

    // Ref for drag state
    const dragNode = useRef<number | null>(null);

    useEffect(() => {
        generateLevel(level);
    }, [level]);

    const generateLevel = (lvl: number) => {
        // 1. Create Planar Graph (Circle)
        const count = 5 + lvl;
        const newNodes: Node[] = [];
        const newLines: Line[] = [];
        
        const center = { x: 400, y: 300 };
        const radius = 150;

        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count;
            newNodes.push({
                id: i,
                x: center.x + Math.cos(angle) * radius,
                y: center.y + Math.sin(angle) * radius,
                radius: 12
            });
            // Connect loop
            newLines.push({ start: i, end: (i + 1) % count, intersecting: false });
        }

        // Add Random Chords (Non-intersecting in original layout)
        // Simplified: Connect i to i+2 if safe
        for (let i = 0; i < count; i++) {
            if (Math.random() > 0.5) {
                const target = (i + 2) % count;
                if (!newLines.some(l => (l.start === i && l.end === target) || (l.start === target && l.end === i))) {
                    newLines.push({ start: i, end: target, intersecting: false });
                }
            }
        }

        // 2. Scramble Positions
        newNodes.forEach(n => {
            n.x = 100 + Math.random() * 600;
            n.y = 100 + Math.random() * 400;
        });

        setNodes(newNodes);
        setLines(newLines);
        setIsSolved(false);
    };

    const checkIntersections = (currentNodes: Node[], currentLines: Line[]) => {
        let intersectCount = 0;
        
        // Reset
        const updatedLines = currentLines.map(l => ({ ...l, intersecting: false }));

        for (let i = 0; i < updatedLines.length; i++) {
            for (let j = i + 1; j < updatedLines.length; j++) {
                const l1 = updatedLines[i];
                const l2 = updatedLines[j];
                
                // Share a node? Ignore
                if (l1.start === l2.start || l1.start === l2.end || l1.end === l2.start || l1.end === l2.end) continue;

                const n1 = currentNodes[l1.start];
                const n2 = currentNodes[l1.end];
                const n3 = currentNodes[l2.start];
                const n4 = currentNodes[l2.end];

                if (doIntersect(n1, n2, n3, n4)) {
                    updatedLines[i].intersecting = true;
                    updatedLines[j].intersecting = true;
                    intersectCount++;
                }
            }
        }
        return { lines: updatedLines, count: intersectCount };
    };

    // Math Helper: Line Segment Intersection
    const doIntersect = (p1: Node, q1: Node, p2: Node, q2: Node) => {
        const orientation = (p: Node, q: Node, r: Node) => {
            const val = (q.y - p.y) * (r.x - q.x) - (q.x - p.x) * (r.y - q.y);
            if (val === 0) return 0;
            return (val > 0) ? 1 : 2;
        };
        
        const onSegment = (p: Node, q: Node, r: Node) => {
             return q.x <= Math.max(p.x, r.x) && q.x >= Math.min(p.x, r.x) &&
                    q.y <= Math.max(p.y, r.y) && q.y >= Math.min(p.y, r.y);
        };

        const o1 = orientation(p1, q1, p2);
        const o2 = orientation(p1, q1, q2);
        const o3 = orientation(p2, q2, p1);
        const o4 = orientation(p2, q2, q1);

        if (o1 !== o2 && o3 !== o4) return true;
        return false;
    };

    // Loop
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Logic Update
        const { lines: checkedLines, count } = checkIntersections(nodes, lines);
        
        if (count === 0 && !isSolved && !dragNode.current) {
            setIsSolved(true);
        }

        // Render
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw Lines
        checkedLines.forEach(l => {
            const n1 = nodes[l.start];
            const n2 = nodes[l.end];
            ctx.beginPath();
            ctx.moveTo(n1.x, n1.y);
            ctx.lineTo(n2.x, n2.y);
            ctx.strokeStyle = l.intersecting ? '#ef4444' : '#22c55e'; // Red / Green
            ctx.lineWidth = 4;
            ctx.stroke();
        });

        // Draw Nodes
        nodes.forEach(n => {
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
            // Glow
            ctx.shadowColor = '#fff'; ctx.shadowBlur = 10;
            ctx.stroke();
            ctx.shadowBlur = 0;
        });

    }, [nodes, lines, isSolved]); // Re-render on state change

    // Interaction
    const handleDown = (e: React.MouseEvent) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const clicked = nodes.findIndex(n => Math.hypot(n.x - x, n.y - y) < 20);
        if (clicked !== -1) {
            dragNode.current = clicked;
            setDragging(clicked);
        }
    };

    const handleMove = (e: React.MouseEvent) => {
        if (dragNode.current === null) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        setNodes(prev => prev.map(n => n.id === dragNode.current ? { ...n, x, y } : n));
    };

    const handleUp = () => {
        dragNode.current = null;
        setDragging(null);
    };

    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 relative">
            <div className="absolute top-4 left-4 text-white font-bold z-10">
                LEVEL {level}
            </div>

            <canvas 
                ref={canvasRef} 
                width={800} 
                height={600} 
                onMouseDown={handleDown}
                onMouseMove={handleMove}
                onMouseUp={handleUp}
                onMouseLeave={handleUp}
                className="rounded-xl shadow-2xl border border-slate-700 bg-slate-950 cursor-pointer"
            />

            {isSolved && (
                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center backdrop-blur-sm animate-in zoom-in">
                    <h1 className="text-6xl font-black text-green-400 mb-4">UNTANGLED!</h1>
                    <button onClick={() => setLevel(l => l+1)} className="px-10 py-4 bg-white text-black font-bold rounded-xl text-xl hover:scale-105 transition-transform">NEXT LEVEL</button>
                </div>
            )}
        </div>
    );
};