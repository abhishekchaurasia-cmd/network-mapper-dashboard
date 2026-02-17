/**
 * DeviceDrawer Component - Fixed Spacing & Button
 */

import { X, Monitor, Camera, Router, Smartphone, Printer, Cpu, HelpCircle, Clock, Edit2, Shield, Search } from 'lucide-react';
import { useState, useEffect } from 'react';
import StatusPulse from './StatusPulse';
import { getDevice, updateDeviceNotes, updateDeviceName, scanDevicePorts } from '../api/api';
import { useToast } from '../components/Toast';

const icons = {
    Endpoint: Monitor,
    CCTV: Camera,
    Router: Router,
    Mobile: Smartphone,
    Printer: Printer,
    IoT: Cpu,
    Unknown: HelpCircle,
};

function formatDate(ts) {
    if (!ts) return 'Unknown';
    return new Date(ts).toLocaleString();
}

const riskColors = {
    Critical: 'text-red-400 bg-red-500/15',
    Medium: 'text-yellow-400 bg-yellow-500/15',
    Low: 'text-green-400 bg-green-500/15',
    Review: 'text-pink-400 bg-pink-500/15',
};

export default function DeviceDrawer({ device, isOpen, onClose }) {
    const [notes, setNotes] = useState('');
    const [customName, setCustomName] = useState('');
    const [saving, setSaving] = useState(false);
    const [scanningPorts, setScanningPorts] = useState(false);
    const [details, setDetails] = useState(null);
    const { addToast } = useToast();

    useEffect(() => {
        if (device?.ip && isOpen) {
            getDevice(device.ip)
                .then(data => {
                    setDetails(data);
                    setNotes(data.notes || '');
                    setCustomName(data.custom_name || '');
                })
                .catch(console.error);
        }
    }, [device?.ip, isOpen]);

    const handleSave = async () => {
        if (!device?.ip) return;
        setSaving(true);
        try {
            await Promise.all([
                updateDeviceNotes(device.ip, notes),
                customName !== (details?.custom_name || '') ? updateDeviceName(device.ip, customName) : Promise.resolve()
            ]);
            addToast('Device updated successfully', 'success');
            // Refresh details locally
            setDetails(prev => ({ ...prev, custom_name: customName, notes }));
        } catch (err) {
            console.error(err);
            addToast('Failed to save changes', 'error');
        }
        setSaving(false);
    };

    const handleScanPorts = async () => {
        if (!device?.ip) return;
        setScanningPorts(true);
        addToast('Scanning ports... this may take a moment', 'info');
        try {
            const res = await scanDevicePorts(device.ip);
            setDetails(prev => ({ ...prev, open_ports: res.open_ports }));
            addToast(`Port scan complete: ${res.open_ports}`, 'success');
        } catch (err) {
            addToast('Port scan failed', 'error');
        } finally {
            setScanningPorts(false);
        }
    };

    if (!isOpen) return null;

    const d = details || device;
    if (!d) return null;

    const Icon = icons[d.device_type] || HelpCircle;
    const isOnline = d.status === 'online';
    const riskClass = riskColors[d.risk_level] || riskColors.Review;

    return (
        <>
            {/* Overlay */}
            <div
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
                onClick={onClose}
            />

            {/* Drawer */}
            <div className="fixed right-0 top-0 bottom-0 w-full max-w-md z-50 bg-[#0a0d12] border-l border-white/10 flex flex-col transform transition-transform duration-300 ease-in-out">
                {/* Header */}
                <div className="flex items-center justify-between p-5 border-b border-white/10 bg-[#0d1117]">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center">
                            <Icon size={24} className="text-white/60" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold font-mono text-white">{d.ip}</h2>
                            <input
                                value={customName}
                                onChange={(e) => setCustomName(e.target.value)}
                                placeholder={d.vendor || 'Unknown Vendor'}
                                className="bg-transparent text-sm text-white/60 placeholder-white/30 focus:text-white focus:outline-none border-b border-transparent focus:border-cyan-500/50 transition-colors w-full"
                            />
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors"
                    >
                        <X size={18} className="text-white/50" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-5 space-y-6">
                    {/* Status */}
                    <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5">
                        <div className="flex items-center gap-3">
                            <StatusPulse status={d.status} />
                            <span className={`text-base font-semibold ${isOnline ? 'text-green-400' : 'text-red-400'}`}>
                                {isOnline ? 'Online' : 'Offline'}
                            </span>
                        </div>
                        {d.os_name && d.os_name !== 'Unknown' && (
                            <span className="text-xs font-mono text-white/40 px-2 py-1 rounded bg-black/20">
                                {d.os_name}
                            </span>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            onClick={handleScanPorts}
                            disabled={scanningPorts}
                            className="flex items-center justify-center gap-2 p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-cyan-500/30 transition-all group"
                        >
                            <Search size={16} className={scanningPorts ? "text-cyan-400 animate-spin" : "text-cyan-400"} />
                            <span className="text-sm font-medium text-white/80 group-hover:text-cyan-400">
                                {scanningPorts ? 'Scanning...' : 'Scan Ports'}
                            </span>
                        </button>
                        <button className="flex items-center justify-center gap-2 p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-green-500/30 transition-all group cursor-not-allowed opacity-50">
                            <Shield size={16} className="text-green-400" />
                            <span className="text-sm font-medium text-white/80">Security Check</span>
                        </button>
                    </div>

                    {/* Port Scan Results */}
                    {d.open_ports && (
                        <div>
                            <h3 className="text-xs font-bold text-white/40 uppercase tracking-wider mb-2">Open Ports</h3>
                            <div className="p-3 rounded-xl bg-white/5 font-mono text-xs text-cyan-300 border border-cyan-900/20">
                                {d.open_ports}
                            </div>
                        </div>
                    )}

                    {/* Device Information */}
                    <div>
                        <h3 className="text-xs font-bold text-white/40 uppercase tracking-wider mb-4">Device Information</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                                <p className="text-[11px] font-semibold text-white/40 uppercase tracking-wider mb-2">MAC Address</p>
                                <p className="text-sm text-white font-mono break-all">{d.mac || 'Unknown'}</p>
                            </div>
                            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                                <p className="text-[11px] font-semibold text-white/40 uppercase tracking-wider mb-2">Device Type</p>
                                <p className="text-sm text-white">{d.device_type || 'Unknown'}</p>
                            </div>
                            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                                <p className="text-[11px] font-semibold text-white/40 uppercase tracking-wider mb-2">Role</p>
                                <p className="text-sm text-white">{d.role || 'Unknown'}</p>
                            </div>
                            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                                <p className="text-[11px] font-semibold text-white/40 uppercase tracking-wider mb-2">Risk Level</p>
                                <span className={`inline-block px-3 py-1 rounded-lg text-sm font-semibold ${riskClass}`}>
                                    {d.risk_level || 'Review'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Timeline */}
                    <div>
                        <h3 className="text-xs font-bold text-white/40 uppercase tracking-wider mb-4">Timeline</h3>
                        <div className="space-y-3">
                            <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/5">
                                <Clock size={16} className="text-white/30" />
                                <div>
                                    <p className="text-[11px] font-semibold text-white/40 uppercase tracking-wider">First Seen</p>
                                    <p className="text-sm text-white">{formatDate(d.first_seen)}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/5">
                                <Clock size={16} className="text-white/30" />
                                <div>
                                    <p className="text-[11px] font-semibold text-white/40 uppercase tracking-wider">Last Seen</p>
                                    <p className="text-sm text-white">{formatDate(d.last_seen)}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Notes */}
                    <div>
                        <h3 className="text-xs font-bold text-white/40 uppercase tracking-wider mb-4">Notes</h3>
                        <div className="p-4 rounded-xl bg-white/5 border border-white/5 cursor-text" onClick={() => document.getElementById('notes-area').focus()}>
                            <textarea
                                id="notes-area"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Add notes about this device..."
                                className="w-full bg-transparent text-sm text-white placeholder-white/30 resize-none outline-none min-h-[100px] leading-relaxed"
                            />
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-5 border-t border-white/10 bg-[#0d1117]">
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="w-full h-12 rounded-lg bg-cyan-500 border-2 border-cyan-400 text-white text-sm font-bold uppercase tracking-wide shadow-[0_4px_0_0_#0891b2] hover:shadow-[0_2px_0_0_#0891b2] hover:translate-y-0.5 active:shadow-none active:translate-y-1 transition-all disabled:opacity-60"
                    >
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </>
    );
}
