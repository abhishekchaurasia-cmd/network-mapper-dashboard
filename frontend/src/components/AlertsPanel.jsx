/**
 * AlertsPanel Component - More visible dismiss button
 */

import { Bell, Wifi, WifiOff, AlertTriangle, HelpCircle, CheckCircle, X } from 'lucide-react';

const icons = {
    new_device: Wifi,
    device_offline: WifiOff,
    mac_change: AlertTriangle,
    scan_error: AlertTriangle,
    unknown_vendor: HelpCircle,
};

function formatTime(ts) {
    if (!ts) return '';
    return new Date(ts).toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', hour12: true
    });
}

export default function AlertsPanel({ alerts, isLoading, onAcknowledge }) {
    if (isLoading) {
        return (
            <div className="bg-[#0d1117] rounded-xl border border-white/5 p-4">
                {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-14 rounded-lg bg-white/5 mb-2 animate-pulse" />
                ))}
            </div>
        );
    }

    return (
        <div className="bg-[#0d1117] rounded-xl border border-white/5 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 bg-[#080b0f] border-b border-white/5">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-red-500/15 flex items-center justify-center">
                        <Bell size={16} className="text-red-400" />
                    </div>
                    <h3 className="text-base font-semibold text-white">Alerts</h3>
                </div>
                <span className="text-sm text-white/50 font-mono px-2.5 py-1 bg-white/5 rounded-md">
                    {alerts?.length || 0}
                </span>
            </div>

            {/* List */}
            <div className="max-h-[380px] overflow-y-auto divide-y divide-white/[0.03]">
                {!alerts || alerts.length === 0 ? (
                    <div className="py-12 text-center">
                        <CheckCircle size={28} className="mx-auto mb-2 text-green-500/50" />
                        <p className="text-sm text-white/30">No alerts</p>
                    </div>
                ) : (
                    alerts.slice(0, 20).map((alert) => {
                        const Icon = icons[alert.alert_type] || AlertTriangle;
                        const isError = alert.severity === 'error';
                        const isWarning = alert.severity === 'warning';

                        return (
                            <div
                                key={alert.id}
                                className={`px-5 py-4 hover:bg-white/[0.02] transition-colors ${alert.acknowledged ? 'opacity-40' : ''}`}
                            >
                                <div className="flex gap-3">
                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isError ? 'bg-red-500/15 text-red-400' :
                                            isWarning ? 'bg-yellow-500/15 text-yellow-400' :
                                                'bg-blue-500/15 text-blue-400'
                                        }`}>
                                        <Icon size={14} />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm text-white/80 leading-relaxed line-clamp-2">
                                            {alert.message}
                                        </p>
                                        <div className="flex items-center gap-2 mt-1.5">
                                            <span className="text-[11px] text-white/30">
                                                {formatTime(alert.timestamp)}
                                            </span>
                                            {alert.device_ip && (
                                                <>
                                                    <span className="text-white/20">•</span>
                                                    <span className="font-mono text-[11px] text-white/40">{alert.device_ip}</span>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {!alert.acknowledged && onAcknowledge && (
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onAcknowledge(alert.id); }}
                                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white/5 text-[11px] font-medium text-white/50 hover:text-white hover:bg-white/10 transition-colors self-start"
                                        >
                                            <X size={12} />
                                            Dismiss
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
