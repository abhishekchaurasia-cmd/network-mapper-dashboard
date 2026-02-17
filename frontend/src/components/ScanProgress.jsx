/**
 * Scan Progress Bar Component
 */

export default function ScanProgress({ progress, stage, isScanning }) {
    if (!isScanning && progress === 0) return null;

    return (
        <div className="w-full bg-[#0d1117] rounded-xl border border-white/5 p-4 mb-6 overflow-hidden">
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                    <span className="text-sm font-medium text-white">
                        {isScanning ? 'Scanning Network...' : 'Scan Complete'}
                    </span>
                </div>
                <span className="text-sm font-mono text-cyan-400">{progress}%</span>
            </div>

            {/* Progress Bar */}
            <div className="relative h-2 bg-white/5 rounded-full overflow-hidden">
                <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${progress}%` }}
                />
                {isScanning && (
                    <div
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-transparent via-white/20 to-transparent rounded-full animate-shimmer"
                        style={{ width: `${progress}%` }}
                    />
                )}
            </div>

            {/* Stage */}
            {stage && (
                <p className="mt-2 text-xs text-white/40">{stage}</p>
            )}
        </div>
    );
}

// Add shimmer animation
const style = document.createElement('style');
style.textContent = `
  @keyframes shimmer {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }
  .animate-shimmer {
    animation: shimmer 1.5s infinite;
  }
`;
document.head.appendChild(style);
