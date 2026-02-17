/**
 * Connection Status Component
 */

import { Wifi, WifiOff, Clock, RefreshCw } from 'lucide-react';

function formatTimeAgo(date) {
    if (!date) return 'Never';

    const now = new Date();
    const diff = now - date;

    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return date.toLocaleDateString();
}

export default function ConnectionStatus({
    isConnected,
    lastScanTime,
    autoScanEnabled,
    onToggleAutoScan
}) {
    return (
        <div className="flex items-center gap-4">
            {/* WebSocket Status */}
            <div className="flex items-center gap-2">
                {isConnected ? (
                    <>
                        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                        <span className="text-xs text-white/50">Live</span>
                    </>
                ) : (
                    <>
                        <div className="w-2 h-2 rounded-full bg-red-400" />
                        <span className="text-xs text-white/50">Offline</span>
                    </>
                )}
            </div>

            {/* Divider */}
            <div className="w-px h-4 bg-white/10" />

            {/* Last Scan Time */}
            <div className="flex items-center gap-1.5 text-xs text-white/40">
                <Clock size={12} />
                <span>Last scan: {formatTimeAgo(lastScanTime)}</span>
            </div>

            {/* Auto-Scan Toggle */}
            <button
                onClick={onToggleAutoScan}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium transition-colors ${autoScanEnabled
                        ? 'bg-green-500/15 text-green-400 hover:bg-green-500/25'
                        : 'bg-white/5 text-white/40 hover:bg-white/10'
                    }`}
            >
                <RefreshCw size={12} className={autoScanEnabled ? 'animate-spin-slow' : ''} />
                Auto
            </button>
        </div>
    );
}

// Add slow spin animation
const style = document.createElement('style');
style.textContent = `
  .animate-spin-slow {
    animation: spin 4s linear infinite;
  }
`;
document.head.appendChild(style);
