/**
 * Activity Feed Component - Shows real-time events
 */

import { Wifi, WifiOff, AlertTriangle, CheckCircle, Info, Radar } from 'lucide-react';

const icons = {
    new: Wifi,
    offline: WifiOff,
    warning: AlertTriangle,
    success: CheckCircle,
    scan: Radar,
    error: AlertTriangle,
    info: Info
};

const colors = {
    new: 'bg-cyan-500/15 text-cyan-400',
    offline: 'bg-red-500/15 text-red-400',
    warning: 'bg-yellow-500/15 text-yellow-400',
    success: 'bg-green-500/15 text-green-400',
    scan: 'bg-blue-500/15 text-blue-400',
    error: 'bg-red-500/15 text-red-400',
    info: 'bg-blue-500/15 text-blue-400'
};

function formatTime(date) {
    return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    });
}

export default function ActivityFeed({ events = [], maxItems = 8 }) {
    if (events.length === 0) {
        return (
            <div className="bg-[#0d1117] rounded-xl border border-white/5 p-4">
                <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                    <Radar size={16} className="text-cyan-400" />
                    Activity Feed
                </h3>
                <p className="text-xs text-white/30 text-center py-4">No recent activity</p>
            </div>
        );
    }

    return (
        <div className="bg-[#0d1117] rounded-xl border border-white/5 p-4">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                <Radar size={16} className="text-cyan-400" />
                Activity Feed
                <span className="ml-auto text-[10px] text-white/30 font-mono">
                    {events.length} events
                </span>
            </h3>

            <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {events.slice(0, maxItems).map((event) => {
                    const Icon = icons[event.type] || Info;
                    const colorClass = colors[event.type] || colors.info;

                    return (
                        <div
                            key={event.id}
                            className="flex items-start gap-2 p-2 rounded-lg hover:bg-white/[0.02] transition-colors"
                        >
                            <div className={`w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 ${colorClass}`}>
                                <Icon size={12} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-xs text-white/70 leading-relaxed truncate">
                                    {event.message}
                                </p>
                                <p className="text-[10px] text-white/30 font-mono">
                                    {formatTime(event.timestamp)}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
