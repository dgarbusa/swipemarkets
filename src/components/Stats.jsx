import { motion } from 'framer-motion';
import { Activity, Target, Flame, TrendingUp } from 'lucide-react';

export default function Stats({ points }) {
    // Mock Data
    const stats = [
        { label: 'Total Swipes', value: '1,248', icon: Activity, color: 'text-blue-400' },
        { label: 'Win Rate', value: '64%', icon: Target, color: 'text-green-400' },
        { label: 'Current Streak', value: '12', icon: Flame, color: 'text-orange-400' },
        { label: 'Total Points', value: points.toLocaleString(), icon: TrendingUp, color: 'text-cyan-400' },
    ];

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full max-w-4xl mx-auto p-6"
        >
            <h2 className="text-3xl font-bold text-white mb-2">Your Performance</h2>
            <p className="text-gray-400 mb-8">Detailed breakdown of your betting activity.</p>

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

            {/* Big Chart Placeholder */}
            <div className="glass-panel p-8 rounded-3xl border border-white/5 bg-black/40 min-h-[300px] flex items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-t from-cyan-900/5 to-transparent pointer-events-none"></div>
                <div className="text-center">
                    <Activity size={48} className="mx-auto text-gray-700 mb-4" />
                    <p className="text-gray-500 font-mono text-sm">ADVANCED ANALYTICS CHART</p>
                    <p className="text-gray-700 text-xs mt-2">(Coming in Pro Version)</p>
                </div>
            </div>
        </motion.div>
    );
}
