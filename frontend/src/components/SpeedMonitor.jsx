/**
 * SpeedMonitor Component - Real-time internet speed
 */

import { useState } from 'react';
import { Gauge, ArrowDown, ArrowUp, Activity, Play } from 'lucide-react';
import { useToast } from '../components/Toast';

export default function SpeedMonitor() {
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState(null);
    const { addToast } = useToast();

    const runSpeedTest = async () => {
        setLoading(true);
        setData(null);
        try {
            const res = await fetch('/api/speedtest');
            const result = await res.json();

            if (result.error) throw new Error(result.error);

            setData(result);
            addToast('Speed test complete!', 'success');
        } catch (err) {
            addToast('Speed test failed: ' + err.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-[#0d1117] rounded-xl border border-white/5 p-4 flex flex-col justify-between h-full relative overflow-hidden group">
            {/* Background Gradient */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />

            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Activity size={16} className="text-cyan-400" />
                    Internet Speed
                </h3>
                {!loading && (
                    <button
                        onClick={runSpeedTest}
                        className="p-1.5 rounded-lg hover:bg-white/5 text-xs text-cyan-400 border border-cyan-500/20 transition-colors flex items-center gap-1"
                    >
                        <Play size={10} fill="currentColor" />
                        Test
                    </button>
                )}
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center flex-1 py-4 space-y-3">
                    <div className="relative w-12 h-12">
                        <div className="absolute inset-0 border-2 border-cyan-500/20 rounded-full" />
                        <div className="absolute inset-0 border-2 border-cyan-400 rounded-full border-t-transparent animate-spin" />
                        <div className="absolute inset-0 flex items-center justify-center">
                            <Activity size={16} className="text-cyan-400 animate-pulse" />
                        </div>
                    </div>
                    <p className="text-xs text-white/40 animate-pulse">Running speedtest...</p>
                </div>
            ) : (
                <div className="grid grid-cols-3 gap-2 flex-1 items-center">
                    {/* Download */}
                    <div className="text-center p-2 rounded-lg bg-white/[0.02] border border-white/5">
                        <p className="text-[10px] text-white/40 mb-1 flex items-center justify-center gap-1">
                            <ArrowDown size={10} /> Download
                        </p>
                        <p className="text-lg font-bold text-white">
                            {data ? data.download : '--'}
                            <span className="text-[10px] font-normal text-white/40 ml-1">Mbps</span>
                        </p>
                    </div>

                    {/* Upload */}
                    <div className="text-center p-2 rounded-lg bg-white/[0.02] border border-white/5">
                        <p className="text-[10px] text-white/40 mb-1 flex items-center justify-center gap-1">
                            <ArrowUp size={10} /> Upload
                        </p>
                        <p className="text-lg font-bold text-white">
                            {data ? data.upload : '--'}
                            <span className="text-[10px] font-normal text-white/40 ml-1">Mbps</span>
                        </p>
                    </div>

                    {/* Ping */}
                    <div className="text-center p-2 rounded-lg bg-white/[0.02] border border-white/5">
                        <p className="text-[10px] text-white/40 mb-1 flex items-center justify-center gap-1">
                            <Gauge size={10} /> Ping
                        </p>
                        <p className="text-lg font-bold text-cyan-400">
                            {data ? data.ping : '--'}
                            <span className="text-[10px] font-normal text-white/40 ml-1">ms</span>
                        </p>
                    </div>
                </div>
            )}

            {data && !loading && (
                <div className="mt-3 pt-3 border-t border-white/5 text-[10px] text-white/30 truncate text-center">
                    ISP: {data.isp} • {data.server.split(',')[0]}
                </div>
            )}
        </div>
    );
}
