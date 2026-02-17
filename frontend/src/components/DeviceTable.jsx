/**
 * DeviceTable Component - Fixed column spacing
 */

import { Monitor, Camera, Router, Smartphone, Printer, Cpu, HelpCircle, ChevronRight } from 'lucide-react';
import StatusPulse from './StatusPulse';

const icons = {
    Endpoint: Monitor,
    CCTV: Camera,
    Router: Router,
    Mobile: Smartphone,
    Printer: Printer,
    IoT: Cpu,
    Unknown: HelpCircle,
};

const typeColors = {
    Router: 'bg-purple-500/20 text-purple-400',
    CCTV: 'bg-cyan-500/20 text-cyan-400',
    Endpoint: 'bg-blue-500/20 text-blue-400',
    Mobile: 'bg-green-500/20 text-green-400',
    Printer: 'bg-orange-500/20 text-orange-400',
    IoT: 'bg-yellow-500/20 text-yellow-400',
    Unknown: 'bg-pink-500/20 text-pink-400',
};

const riskColors = {
    Critical: 'bg-red-500/20 text-red-400',
    Medium: 'bg-yellow-500/20 text-yellow-400',
    Low: 'bg-green-500/20 text-green-400',
    Review: 'bg-pink-500/20 text-pink-400',
};

function formatTime(ts) {
    if (!ts) return 'Never';
    const diff = Date.now() - new Date(ts).getTime();
    if (diff < 60000) return 'Now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
    return new Date(ts).toLocaleDateString();
}

export default function DeviceTable({ devices, onDeviceClick, isLoading }) {
    if (isLoading) {
        return (
            <div className="bg-[#0d1117] rounded-xl border border-white/5 p-4">
                {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-12 rounded-lg bg-white/5 mb-2 animate-pulse" />
                ))}
            </div>
        );
    }

    return (
        <div className="bg-[#0d1117] rounded-xl border border-white/5 overflow-hidden">
            {/* Header */}
            <div className="grid grid-cols-[40px_130px_1fr_110px_90px_80px] gap-4 px-5 py-3 bg-[#080b0f] border-b border-white/5 text-[11px] font-semibold text-white/40 uppercase tracking-wider">
                <span></span>
                <span>IP Address</span>
                <span>Details / OS</span>
                <span>Type</span>
                <span>Risk</span>
                <span>Last Seen</span>
            </div>

            {/* Rows */}
            <div className="max-h-[400px] overflow-y-auto divide-y divide-white/[0.03]">
                {devices.length === 0 ? (
                    <div className="py-12 text-center text-white/30 text-sm">
                        <HelpCircle size={28} className="mx-auto mb-2 opacity-50" />
                        No devices found
                    </div>
                ) : (
                    devices.map((device) => {
                        const Icon = icons[device.device_type] || HelpCircle;
                        const typeClass = typeColors[device.device_type] || typeColors.Unknown;
                        const riskClass = riskColors[device.risk_level] || riskColors.Review;

                        return (
                            <div
                                key={device.ip}
                                onClick={() => onDeviceClick(device)}
                                className="grid grid-cols-[40px_130px_1fr_110px_90px_80px] gap-4 px-5 py-3.5 items-center hover:bg-white/[0.03] cursor-pointer transition-colors group"
                            >
                                <StatusPulse status={device.status} />

                                <span className="font-mono text-sm text-white/90 group-hover:text-cyan-400 transition-colors">
                                    {device.ip}
                                </span>

                                <div className="flex flex-col min-w-0 pr-4">
                                    <span className="text-sm text-white/70 truncate">
                                        {device.vendor || 'Unknown'}
                                    </span>
                                    {device.os_name && device.os_name !== 'Unknown' && (
                                        <span className="text-[10px] text-white/40 font-mono mt-0.5 truncate flex items-center gap-1.5">
                                            {device.os_name}
                                        </span>
                                    )}
                                </div>

                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold ${typeClass} w-fit`}>
                                    <Icon size={11} />
                                    {device.device_type || 'Unknown'}
                                </span>

                                <span className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-semibold ${riskClass} w-fit`}>
                                    {device.risk_level || 'Review'}
                                </span>

                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-white/30">{formatTime(device.last_seen)}</span>
                                    <ChevronRight size={14} className="text-white/0 group-hover:text-white/30 transition-colors" />
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
