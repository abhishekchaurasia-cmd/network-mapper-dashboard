/**
 * StatCard Component - Responsive
 */

import { useEffect, useState } from 'react';

export default function StatCard({ title, value, icon: Icon, color = 'cyan' }) {
    const [displayValue, setDisplayValue] = useState(0);

    useEffect(() => {
        const target = value || 0;
        const duration = 1000;
        const startTime = Date.now();
        const startValue = displayValue;

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplayValue(Math.round(startValue + (target - startValue) * eased));

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        requestAnimationFrame(animate);
    }, [value]);

    const colors = {
        cyan: { bg: 'bg-cyan-500/10', border: 'border-cyan-500/20', icon: 'text-cyan-400', iconBg: 'bg-cyan-500/15' },
        blue: { bg: 'bg-blue-500/10', border: 'border-blue-500/20', icon: 'text-blue-400', iconBg: 'bg-blue-500/15' },
        pink: { bg: 'bg-pink-500/10', border: 'border-pink-500/20', icon: 'text-pink-400', iconBg: 'bg-pink-500/15' },
        red: { bg: 'bg-red-500/10', border: 'border-red-500/20', icon: 'text-red-400', iconBg: 'bg-red-500/15' },
    };

    const c = colors[color] || colors.cyan;

    return (
        <div className={`${c.bg} ${c.border} border rounded-xl p-4 md:p-5`}>
            <div className="flex items-center justify-between mb-3">
                <div className={`w-9 h-9 md:w-11 md:h-11 rounded-lg md:rounded-xl ${c.iconBg} flex items-center justify-center`}>
                    <Icon className={`w-4 h-4 md:w-5 md:h-5 ${c.icon}`} />
                </div>
            </div>
            <p className="text-2xl md:text-4xl font-bold text-white font-mono mb-1">
                {displayValue}
            </p>
            <p className="text-xs md:text-sm text-white/50">{title}</p>
        </div>
    );
}
