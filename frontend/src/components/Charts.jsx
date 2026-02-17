/**
 * Charts Component
 */

import {
    PieChart, Pie, Cell, ResponsiveContainer,
    XAxis, YAxis, Tooltip,
    BarChart, Bar, CartesianGrid, Area, AreaChart, Line
} from 'recharts';
import { PieChart as PieIcon, TrendingUp, BarChart3 } from 'lucide-react';

const COLORS = {
    Router: '#A855F7',
    CCTV: '#06B6D4',
    Endpoint: '#3B82F6',
    Mobile: '#10B981',
    Printer: '#F97316',
    IoT: '#FBBF24',
    Unknown: '#EC4899',
};

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-[#0d1117] border border-white/10 rounded-lg px-3 py-2 shadow-xl">
                <p className="text-white/50 text-xs mb-1">{label}</p>
                {payload.map((entry, i) => (
                    <p key={i} className="text-sm font-medium" style={{ color: entry.color }}>
                        {entry.name}: {entry.value}
                    </p>
                ))}
            </div>
        );
    }
    return null;
};

export function DeviceTypesPieChart({ data, isLoading }) {
    if (isLoading) return <ChartSkeleton />;

    const chartData = data?.map(item => ({
        ...item,
        color: COLORS[item.name] || COLORS.Unknown,
    })) || [];

    const total = chartData.reduce((sum, item) => sum + item.value, 0);

    return (
        <div className="chart-container">
            <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-lg bg-cyan-500/15 flex items-center justify-center">
                    <PieIcon size={18} className="text-cyan-400" />
                </div>
                <div>
                    <h3 className="text-sm font-semibold text-white">Device Types</h3>
                    <p className="text-xs text-white/40">{total} total</p>
                </div>
            </div>

            <div className="h-[160px]">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={40}
                            outerRadius={65}
                            paddingAngle={2}
                            dataKey="value"
                            stroke="none"
                        >
                            {chartData.map((entry, index) => (
                                <Cell key={index} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                </ResponsiveContainer>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-2 mt-4 justify-center">
                {chartData.map((item, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-xs text-white/50">{item.name}</span>
                        <span className="text-xs text-white/30">({item.value})</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function OnlineHistoryChart({ data, isLoading }) {
    if (isLoading) return <ChartSkeleton />;

    const chartData = data?.map(item => ({
        time: new Date(item.timestamp).toLocaleTimeString('en-US', {
            hour: '2-digit', minute: '2-digit', hour12: false
        }),
        online: item.online_count,
        total: item.total_count,
    })) || [];

    return (
        <div className="chart-container">
            <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-lg bg-green-500/15 flex items-center justify-center">
                    <TrendingUp size={18} className="text-green-400" />
                </div>
                <div>
                    <h3 className="text-sm font-semibold text-white">Online History</h3>
                    <p className="text-xs text-white/40">Last 24 hours</p>
                </div>
            </div>

            <div className="h-[160px]">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                        <defs>
                            <linearGradient id="onlineGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#10B981" stopOpacity={0.3} />
                                <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis
                            dataKey="time"
                            tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                            axisLine={false}
                            tickLine={false}
                        />
                        <YAxis
                            tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                            axisLine={false}
                            tickLine={false}
                            width={30}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Area
                            type="monotone"
                            dataKey="online"
                            name="Online"
                            stroke="#10B981"
                            strokeWidth={2}
                            fill="url(#onlineGrad)"
                            dot={false}
                        />
                        <Line
                            type="monotone"
                            dataKey="total"
                            name="Total"
                            stroke="#3B82F6"
                            strokeWidth={1.5}
                            strokeDasharray="4 4"
                            dot={false}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            <div className="flex items-center justify-center gap-5 mt-4">
                <div className="flex items-center gap-2">
                    <div className="w-4 h-0.5 bg-green-500 rounded" />
                    <span className="text-xs text-white/50">Online</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-4 h-0.5 bg-blue-500 rounded opacity-60" style={{
                        background: 'repeating-linear-gradient(to right, #3B82F6 0px, #3B82F6 4px, transparent 4px, transparent 8px)'
                    }} />
                    <span className="text-xs text-white/50">Total</span>
                </div>
            </div>
        </div>
    );
}

export function NewDevicesChart({ data, isLoading }) {
    if (isLoading) return <ChartSkeleton />;

    const chartData = data?.map(item => ({
        day: new Date(item.date).toLocaleDateString('en-US', { weekday: 'short' }),
        count: item.count,
    })) || [];

    return (
        <div className="chart-container">
            <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-lg bg-cyan-500/15 flex items-center justify-center">
                    <BarChart3 size={18} className="text-cyan-400" />
                </div>
                <div>
                    <h3 className="text-sm font-semibold text-white">New Devices</h3>
                    <p className="text-xs text-white/40">Last 7 days</p>
                </div>
            </div>

            <div className="h-[160px]">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} barCategoryGap="20%">
                        <defs>
                            <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#06B6D4" />
                                <stop offset="100%" stopColor="#0891B2" />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis
                            dataKey="day"
                            tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                            axisLine={false}
                            tickLine={false}
                        />
                        <YAxis
                            tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
                            axisLine={false}
                            tickLine={false}
                            width={30}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar
                            dataKey="count"
                            name="New Devices"
                            fill="url(#barGrad)"
                            radius={[14, 14, 5, 5]}
                            maxBarSize={250}
                        
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}

function ChartSkeleton() {
    return (
        <div className="chart-container">
            <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-lg bg-white/5" />
                <div>
                    <div className="h-4 w-20 rounded bg-white/5 mb-1" />
                    <div className="h-3 w-14 rounded bg-white/5" />
                </div>
            </div>
            <div className="h-[160px] flex items-center justify-center">
                <div className="w-24 h-24 rounded-full border-4 border-white/5 animate-pulse" />
            </div>
        </div>
    );
}
