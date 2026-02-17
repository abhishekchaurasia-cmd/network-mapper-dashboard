/**
 * Network Monitor Dashboard
 * Full real-time features with WebSocket
 */

import { useState, useEffect } from 'react';
import {
  Wifi, Camera, WifiOff,
  Shield, RefreshCw, Server,
  AlertTriangle, Zap, Search, Radar, ChevronDown,
  Globe, Share2, Download
} from 'lucide-react';

import StatCard from './components/StatCard';
import DeviceTable from './components/DeviceTable';
import DeviceDrawer from './components/DeviceDrawer';
import AlertsPanel from './components/AlertsPanel';
import NetworkGlobe from './components/NetworkGlobe';
import TopologyMap from './components/TopologyMap';
import SpeedMonitor from './components/SpeedMonitor';
import ScanProgress from './components/ScanProgress';
import ConnectionStatus from './components/ConnectionStatus';
import ActivityFeed from './components/ActivityFeed';
import { ToastProvider, useToast } from './components/Toast';
import { DeviceTypesPieChart, OnlineHistoryChart, NewDevicesChart } from './components/Charts';

import { useDevices, useSummary, useAlerts, useChartData } from './hooks/useDevices';
import { useWebSocket } from './hooks/useWebSocket';
import { triggerScan, triggerQuickScan, triggerFullScan, getExportUrl } from './api/api';

const scanOptions = [
  { id: 'quick', label: 'Quick Scan', desc: 'ARP only (Fast)', icon: Zap, color: 'text-yellow-400' },
  { id: 'normal', label: 'Normal Scan', desc: 'ARP + ICMP + TCP Ping', icon: Search, color: 'text-cyan-400' },
  { id: 'full', label: 'Full Scan', desc: 'Comprehensive discovery', icon: Radar, color: 'text-purple-400' }
];

function Dashboard() {
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showScanMenu, setShowScanMenu] = useState(false);
  const [scanType, setScanType] = useState('normal');
  const [viewMode, setViewMode] = useState('globe'); // 'globe' or 'map'

  // Data hooks
  const { devices, loading: devicesLoading, refetch: refetchDevices } = useDevices();
  const { summary, refetch: refetchSummary } = useSummary();
  const { alerts, loading: alertsLoading, acknowledge } = useAlerts();
  const { deviceTypes, onlineHistory, newDevices, loading: chartsLoading } = useChartData();

  // WebSocket hook
  const {
    isConnected,
    lastScanTime,
    isScanning,
    scanProgress,
    scanStage,
    autoScanEnabled,
    events
  } = useWebSocket();

  const handleToggleAutoScan = () => {
    // TODO: Implement backend endpoint for toggling auto-scan
    console.log('Toggle auto-scan not implemented yet');
  };

  const handleDeviceClick = (device) => {
    setSelectedDevice(device);
    setIsDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
    setSelectedDevice(null);
  };

  const handleScan = async (type = 'normal') => {
    try {
      setShowScanMenu(false);
      setScanType(type);

      if (type === 'quick') {
        await triggerQuickScan();
      } else if (type === 'full') {
        await triggerFullScan();
      } else {
        await triggerScan();
      }
    } catch (err) {
      console.error('Scan failed:', err);
    }
  };

  // ... (rest is same)

  // Header update with Export button and View toggle
  return (
    <div className="min-h-screen bg-[#0a0d12] p-4 lg:p-6">
      <div className="w-full max-w-[1600px] mx-auto">

        {/* Header */}
        <header className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 p-4 bg-[#0d1117] rounded-xl border border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
              <Wifi className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg md:text-xl font-bold text-white text-center sm:text-left">Network Monitor</h1>
              <ConnectionStatus
                isConnected={isConnected}
                lastScanTime={lastScanTime}
                autoScanEnabled={autoScanEnabled}
                onToggleAutoScan={handleToggleAutoScan}
              />
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-center">
            {/* View Toggle */}
            <div className="flex bg-[#111827] rounded-lg p-1 border border-white/10">
              <button
                onClick={() => setViewMode('globe')}
                className={`p-2 rounded-md transition-all ${viewMode === 'globe' ? 'bg-cyan-500/20 text-cyan-400' : 'text-white/40 hover:text-white'}`}
              >
                <Globe size={18} />
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`p-2 rounded-md transition-all ${viewMode === 'map' ? 'bg-cyan-500/20 text-cyan-400' : 'text-white/40 hover:text-white'}`}
              >
                <Share2 size={18} />
              </button>
            </div>

            {/* Export Button */}
            <a
              href="http://localhost:8000/export"
              target="_blank"
              rel="noreferrer"
              download="network_report.json"
              className="flex items-center justify-center w-10 h-12 rounded-lg bg-[#111827] border border-white/10 text-white/60 hover:text-cyan-400 hover:border-cyan-500/30 transition-all"
              title="Export Report"
            >
              <Download size={18} />
            </a>

            {/* Scan Button Group */}
            <div className="flex items-stretch relative w-full sm:w-auto">
              <button
                onClick={() => handleScan()}
                disabled={isScanning}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2.5 h-12 px-6 rounded-l-lg bg-gradient-to-b from-cyan-400 to-cyan-600 text-white text-sm font-bold uppercase tracking-wide shadow-lg hover:from-cyan-500 hover:to-cyan-700 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} strokeWidth={2.5} />
                {isScanning ? 'Scanning...' : 'Scan'}
              </button>

              <button
                onClick={() => setShowScanMenu(!showScanMenu)}
                disabled={isScanning}
                className="flex items-center justify-center w-11 h-12 rounded-r-lg bg-gradient-to-b from-cyan-500 to-cyan-700 border-l border-cyan-300/30 text-white shadow-lg hover:from-cyan-600 hover:to-cyan-800 active:scale-[0.98] transition-all disabled:opacity-60"
              >
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${showScanMenu ? 'rotate-180' : ''}`} />
              </button>

              {showScanMenu && !isScanning && (
                <div className="absolute top-full mt-2 right-0 w-72 bg-[#111827] rounded-xl border border-white/10 shadow-2xl z-50 overflow-hidden">
                  <div className="p-1.5">
                    <p className="px-3 py-2 text-[10px] font-semibold text-white/30 uppercase tracking-wider">Select Scan Type</p>
                    {scanOptions.map((option) => {
                      const Icon = option.icon;
                      const isActive = scanType === option.id;
                      return (
                        <button
                          key={option.id}
                          onClick={() => handleScan(option.id)}
                          className={`w-full flex items-center gap-3 p-3 rounded-lg transition-all ${isActive
                            ? 'bg-cyan-500/20 border border-cyan-500/30'
                            : 'hover:bg-white/5 border border-transparent'
                            }`}
                        >
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${option.id === 'quick' ? 'bg-green-500/15' :
                            option.id === 'normal' ? 'bg-cyan-500/15' : 'bg-purple-500/15'
                            }`}>
                            <Icon size={20} className={option.color} />
                          </div>
                          <div className="flex-1 text-left">
                            <p className="text-sm font-semibold text-white">{option.label}</p>
                            <p className="text-[11px] text-white/40">{option.desc}</p>
                          </div>
                          {isActive && (
                            <div className="w-5 h-5 rounded-full bg-cyan-500 flex items-center justify-center">
                              <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                              </svg>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {showScanMenu && (
          <div className="fixed inset-0 z-40" onClick={() => setShowScanMenu(false)} />
        )}

        {/* Scan Progress */}
        <ScanProgress progress={scanProgress} stage={scanStage} isScanning={isScanning} />

        {/* Stats and Speed Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <StatCard title="Total Devices" value={summary.total_devices || 0} icon={Server} color="cyan" />
          <StatCard title="Online Devices" value={summary.online_devices || 0} icon={Wifi} color="green" />
          <StatCard title="Offline Devices" value={summary.offline_devices || 0} icon={WifiOff} color="red" />
          <StatCard title="Unknown" value={summary.unknown_devices || 0} icon={AlertTriangle} color="pink" />
          <SpeedMonitor />
        </div>

        {/* Charts Row with Globe and Activity Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-10">
          {/* Globe/Map Toggle View */}
          <div className="lg:col-span-1 h-[280px] bg-[#0d1117] rounded-xl border border-white/5 overflow-hidden relative">
            {viewMode === 'globe' ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-4">
                <NetworkGlobe deviceCount={summary.total_devices || 0} size={200} />
                <p className="text-xs text-white/40 mt-2">Global Activity</p>
              </div>
            ) : (
              <TopologyMap devices={devices} />
            )}
          </div>

          <DeviceTypesPieChart data={deviceTypes} isLoading={chartsLoading} />
          <OnlineHistoryChart data={onlineHistory} isLoading={chartsLoading} />
          <NewDevicesChart data={newDevices} isLoading={chartsLoading} />

          {/* Activity Feed */}
          <ActivityFeed events={events} maxItems={6} />
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-cyan-400" />
                <h2 className="text-base font-semibold text-white">Network Devices</h2>
              </div>
              <span className="text-xs text-white/40 font-mono bg-white/5 px-2 py-1 rounded">
                {devices.length} devices
              </span>
            </div>
            <DeviceTable
              devices={devices}
              onDeviceClick={handleDeviceClick}
              isLoading={devicesLoading}
            />
          </div>

          <div className="xl:col-span-1">
            <AlertsPanel
              alerts={alerts}
              isLoading={alertsLoading}
              onAcknowledge={acknowledge}
            />
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-8 pt-4 border-t border-white/5 text-center">
          <p className="text-xs text-white/25">
            Network Monitor v3.0 • WebSocket Real-time • Auto-Scan Every 5 Minutes
          </p>
        </footer>
      </div>

      <DeviceDrawer
        device={selectedDevice}
        isOpen={isDrawerOpen}
        onClose={handleCloseDrawer}
      />
    </div>
  );
}

// Wrap with Toast Provider
function App() {
  return (
    <ToastProvider>
      <Dashboard />
    </ToastProvider>
  );
}

export default App;
