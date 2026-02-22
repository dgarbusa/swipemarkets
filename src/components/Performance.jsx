import { motion } from 'framer-motion';
import { Activity, Target, Flame, TrendingUp } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Performance({ points, t, history = [] }) {
    // Process history for chart
    // We want to show cumulative PnL over time.
    // If no history, show flat line or empty state logic (handled by empty array)

    // Sort history by timestamp just in case
    const sortedHistory = [...history]
        .filter(h => h.status !== 'Active') // Only settled bets count for PnL? Or maybe show potential? Let's show realized PnL.
        .sort((a, b) => a.timestamp - b.timestamp);

    let cumulativePnL = 0;
    const chartData = sortedHistory.map((vote, index) => {
        // Parse PnL amount (e.g. "+50 Pts" or "-50 Pts" or "0 Pts")
        // We stored it as string in App.jsx... let's try to parse or rely on potentialReward if won.
        // Actually App.jsx stores `pnl` as string.
        let amount = 0;
        if (vote.status === 'Won') {
            amount = vote.potentialReward || 0;
        } else if (vote.status === 'Lost') {
            // Did we subtract points? In App.jsx init, we just add points on win. 
            // So PnL is just going up. Loss is 0 change?
            // "Points" usually implies a score. If it's a betting game, usually you stake something.
            // But in App.jsx `points` state starts at 0 or saved value.
            // On Win: `setPoints(prev => prev + pointsWon)`.
            // So it's a score. It never goes down?
            // Then the chart is "Total Score Over Time".
            amount = 0;
        }

        cumulativePnL += amount;

        return {
            index: index,
            pnl: cumulativePnL,
            date: vote.date, // 'HH:MM'
            title: vote.title
        };
    });

    // If no data, maybe add a starting point of 0?
    if (chartData.length === 0) {
        chartData.push({ index: 0, pnl: 0, date: 'Start' });
    }

    // Mock Data
    const stats = [
        { label: t('performance.totalSwipes'), value: history.length.toString(), icon: Activity, color: 'text-blue-400' },
        { label: t('performance.winRate'), value: `${Math.round((history.filter(h => h.status === 'Won').length / (history.filter(h => h.status === 'Won' || h.status === 'Lost').length || 1)) * 100)}%`, icon: Target, color: 'text-green-400' },
        { label: t('performance.currentStreak'), value: '0', icon: Flame, color: 'text-orange-400' }, // Todo: calc streak
        { label: t('header.points'), value: points.toLocaleString(), icon: TrendingUp, color: 'text-cyan-400' },
    ];

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full max-w-4xl mx-auto p-6"
        >
            <h2 className="text-3xl font-bold text-white mb-2">{t('performance.title')}</h2>
            <p className="text-gray-400 mb-8">{t('performance.metrics')}</p>

            {/* Grid Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {stats.map((stat, i) => (
                    <div key={i} className="glass-panel p-6 rounded-2xl border border-white/5 bg-white/5">
                        <div className="flex items-center justify-between mb-4">
                            <stat.icon size={24} className={stat.color} />
                            <span className="text-xs text-gray-500 font-mono uppercase">Last 30 days</span>
                        </div>
                        <div className="text-3xl font-bold text-white">{stat.value}</div>
                        <div className="text-sm text-gray-400 mt-1">{stat.label}</div>
                    </div>
                ))}
            </div>

            {/* PnL Chart */}
            <div className="glass-panel p-6 rounded-3xl border border-white/5 bg-black/40 min-h-[300px] relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-t from-cyan-900/5 to-transparent pointer-events-none"></div>

                <div className="flex items-center justify-between mb-6 relative z-10">
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <TrendingUp size={20} className="text-cyan-400" />
                        PnL History
                    </h3>
                    <div className="flex gap-2">
                        {['1D', '1W', '1M', 'ALL'].map((period) => (
                            <button key={period} className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${period === 'ALL' ? 'bg-cyan-500/20 text-cyan-400' : 'text-gray-500 hover:text-white'}`}>
                                {period}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="w-full h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                            <defs>
                                <linearGradient id="colorPnL" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                            <XAxis
                                dataKey="index"
                                hide={true}
                            />
                            <YAxis
                                stroke="#6b7280"
                                fontSize={12}
                                tickFormatter={(value) => `${value}`}
                                axisLine={false}
                                tickLine={false}
                            />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '12px' }}
                                itemStyle={{ color: '#fff' }}
                                labelStyle={{ display: 'none' }}
                                formatter={(value) => [`${value} Pts`, 'PnL']}
                            />
                            <Line
                                type="monotone"
                                dataKey="pnl"
                                stroke="#06b6d4"
                                strokeWidth={3}
                                dot={{ r: 4, fill: '#06b6d4', strokeWidth: 2, stroke: '#fff' }}
                                activeDot={{ r: 6, fill: '#fff' }}
                                animationDuration={1500}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </motion.div>
    );
}
