/**
 * TopologyMap Component - Network Visualization
 */

import { useMemo, useRef, useEffect, useState } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { Maximize2, Minimize2, ZoomIn, ZoomOut } from 'lucide-react';

export default function TopologyMap({ devices, width, height }) {
    const fgRef = useRef();
    const [isFullscreen, setIsFullscreen] = useState(false);
    const containerRef = useRef();
    const [dimensions, setDimensions] = useState({ width: 10, height: 10 });

    useEffect(() => {
        if (!containerRef.current) return;

        const resizeObserver = new ResizeObserver(entries => {
            for (const entry of entries) {
                const { width, height } = entry.contentRect;
                setDimensions({ width, height });
            }
        });

        resizeObserver.observe(containerRef.current);
        return () => resizeObserver.disconnect();
    }, []);

    const data = useMemo(() => {
        // Find gateway (usually ending in .1)
        const gateway = devices.find(d => d.ip.endsWith('.1')) || {
            id: 'gateway',
            ip: 'Gateway',
            device_type: 'Router',
            val: 20
        };

        const nodes = devices.map(d => ({
            id: d.ip,
            name: d.custom_name || d.vendor || d.ip,
            val: d.device_type === 'Router' ? 15 : 8,
            color: getTypeColor(d.device_type),
            device: d
        }));

        // Ensure gateway is a node
        if (!nodes.find(n => n.id === gateway.ip)) {
            nodes.push({
                id: gateway.ip,
                name: 'Gateway',
                val: 20,
                color: '#A855F7', // Purple
                device: gateway
            });
        }

        const links = devices
            .filter(d => d.ip !== gateway.ip)
            .map(d => ({
                source: gateway.ip,
                target: d.ip,
                color: '#334155'
            }));

        return { nodes, links };
    }, [devices]);

    function getTypeColor(type) {
        const colors = {
            'Router': '#A855F7', // Purple
            'CCTV': '#06B6D4',   // Cyan
            'Endpoint': '#3B82F6', // Blue
            'Mobile': '#10B981',   // Green
            'Printer': '#F97316',  // Orange
            'IoT': '#FBBF24',      // Yellow
            'Unknown': '#EC4899',  // Pink
        };
        return colors[type] || '#EC4899';
    }

    // Auto-zoom on data change
    useEffect(() => {
        if (fgRef.current) {
            fgRef.current.d3Force('charge').strength(-100);
            fgRef.current.d3Force('link').distance(70);
            setTimeout(() => fgRef.current.zoomToFit(400, 50), 500);
        }
    }, [data]);

    return (
        <div
            ref={containerRef}
            className={`bg-[#0d1117] rounded-xl border border-white/5 overflow-hidden relative transition-all duration-300 ${isFullscreen ? 'fixed inset-4 z-[999] border-cyan-500/30 shadow-2xl' : 'h-full'
                }`}
        >
            <div className="absolute top-3 left-4 z-10 pointer-events-none">
                <h3 className="text-sm font-semibold text-white/90">Network Topology</h3>
                <p className="text-xs text-white/40">{data.nodes.length} Nodes • Star Topology</p>
            </div>

            <div className="absolute top-3 right-3 z-10 flex gap-2">
                <button
                    onClick={() => fgRef.current?.zoomToFit(400)}
                    className="p-1.5 rounded-lg bg-black/40 text-white/70 hover:bg-white/10"
                >
                    <ZoomOut size={14} />
                </button>
                <button
                    onClick={() => setIsFullscreen(!isFullscreen)}
                    className="p-1.5 rounded-lg bg-black/40 text-white/70 hover:text-cyan-400 hover:bg-white/10"
                >
                    {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                </button>
            </div>

            <ForceGraph2D
                ref={fgRef}
                width={isFullscreen ? window.innerWidth - 32 : dimensions.width}
                height={isFullscreen ? window.innerHeight - 32 : dimensions.height}
                graphData={data}
                nodeLabel="name"
                nodeColor="color"
                nodeRelSize={6}
                linkColor={() => '#334155'}
                linkWidth={1}
                backgroundColor="#0d1117"
                enableNodeDrag={true}
                enableZoom={true}
                onNodeClick={(node) => {
                    fgRef.current.centerAt(node.x, node.y, 400);
                    fgRef.current.zoom(3, 200);
                }}
                nodeCanvasObject={(node, ctx, globalScale) => {
                    const label = node.name;
                    const fontSize = 12 / globalScale;
                    ctx.font = `${fontSize}px Sans-Serif`;
                    const textWidth = ctx.measureText(label).width;
                    const bckgDimensions = [textWidth, fontSize].map(n => n + fontSize * 0.2);

                    // Draw Circle
                    ctx.beginPath();
                    ctx.arc(node.x, node.y, 5, 0, 2 * Math.PI, false);
                    ctx.fillStyle = node.color;
                    ctx.fill();

                    // Ring for router
                    if (node.val > 10) {
                        ctx.beginPath();
                        ctx.arc(node.x, node.y, 8, 0, 2 * Math.PI, false);
                        ctx.strokeStyle = node.color;
                        ctx.lineWidth = 1;
                        ctx.stroke();
                    }

                    // Draw Text
                    if (globalScale > 1.2 || node.val > 10) {
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                        ctx.fillText(label, node.x, node.y + 10);
                    }
                }}
            />
        </div>
    );
}
