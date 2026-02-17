/**
 * StatusPulse Component - Larger dots
 */

export default function StatusPulse({ status }) {
    const isOnline = status === 'online';

    return (
        <div className="flex items-center justify-center">
            <div
                className={`w-3 h-3 rounded-full ${isOnline ? 'bg-green-400' : 'bg-red-400'}`}
                style={{
                    boxShadow: isOnline
                        ? '0 0 10px rgba(74, 222, 128, 0.7)'
                        : '0 0 8px rgba(248, 113, 113, 0.6)',
                    animation: isOnline ? 'pulse 2s ease-in-out infinite' : 'none'
                }}
            />
        </div>
    );
}
