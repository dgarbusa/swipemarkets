import { useState, useEffect, useCallback } from 'react';
import { Trophy, Medal, Crown, RefreshCw } from 'lucide-react';
import LadderIcon from './icons/LadderIcon';
import { leaderboardService } from '../services/leaderboardService';

// ... (MOCK_DATA remains same)

export default function Leaderboard({ userPoints, t, userId }) {
    const [timePeriod, setTimePeriod] = useState('week'); // allTime, year, month, week

    const [leaderboardData, setLeaderboardData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadLeaderboard = useCallback(async (force = false) => {
        if (leaderboardData.length === 0) {
            setLoading(true);
        } else {
            setRefreshing(true);
        }

        try {
            // Determine current user ID if available (needs auth prop or context)
            const rankData = await leaderboardService.getGlobalRankings(userId, userPoints, force);
            setLeaderboardData(rankData);
        } catch (error) {
            console.error("Failed to load leaderboard:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [userId, userPoints, leaderboardData.length]);

    useEffect(() => {
        loadLeaderboard();
    }, [loadLeaderboard, timePeriod]);

    const displayData = leaderboardData.slice(0, 50); // Show top 50, scrollable

    return (
        <div className="w-full max-w-sm glass-panel rounded-3xl p-8 border-t border-white/20 shadow-[0_0_50px_rgba(0,0,0,0.5)] relative overflow-hidden">
            {/* Background Decor - Cyan Only */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-900/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>

            <div className="flex flex-col gap-4 mb-6 relative z-10">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-yellow-500/10 rounded-2xl border border-yellow-500/20 shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                            <LadderIcon size={24} className="text-yellow-400" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-white tracking-wide">{t('leaderboard.title')}</h2>
                            <p className="text-xs text-gray-500 font-mono uppercase tracking-widest">{t('leaderboard.topTraders')}</p>
                        </div>
                    </div>
                    <button
                        onClick={() => loadLeaderboard(true)}
                        className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                        title="Force Refresh"
                        disabled={refreshing || loading}
                    >
                        <RefreshCw size={18} className={refreshing || loading ? "animate-spin text-cyan-400" : ""} />
                    </button>
                </div>

                {/* Time Period Tabs */}
                <div className="flex p-1 bg-black/40 rounded-xl">
                    {['week', 'month', 'year', 'allTime'].map((period) => (
                        <button
                            key={period}
                            onClick={() => setTimePeriod(period)}
                            className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${timePeriod === period
                                ? "bg-cyan-500/20 text-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                                : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
                                }`}
                        >
                            {t(`leaderboard.${period}`)}
                        </button>
                    ))}
                </div>
            </div>

            <div className="space-y-3 relative z-10 min-h-[300px] max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                {loading ? (
                    // Skeleton Loader
                    Array.from({ length: 8 }).map((_, i) => (
                        <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 animate-pulse">
                            <div className="flex items-center gap-4">
                                <div className="w-8 h-8 rounded-lg bg-white/10"></div>
                                <div className="flex flex-col gap-2">
                                    <div className="w-24 h-4 bg-white/10 rounded"></div>
                                </div>
                            </div>
                            <div className="w-16 h-5 bg-white/10 rounded"></div>
                        </div>
                    ))
                ) : (
                    displayData.map((player, index) => (
                        <div
                            key={player.id || player.name}
                            className={`flex items-center justify-between p-4 rounded-2xl transition-all duration-300 group ${player.isUser
                                ? "bg-cyan-950/40 border border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.1)]"
                                : "bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/20"
                                }`}
                        >
                            <div className="flex items-center gap-4">
                                <div className={`w-8 h-8 flex items-center justify-center font-bold rounded-lg text-sm ${player.rank === 1 ? "bg-gradient-to-br from-yellow-400 to-yellow-600 text-black shadow-lg shadow-yellow-500/20" :
                                    player.rank === 2 ? "bg-gradient-to-br from-gray-300 to-gray-500 text-black" :
                                        player.rank === 3 ? "bg-gradient-to-br from-orange-400 to-orange-600 text-black" :
                                            "text-gray-500 font-mono"
                                    }`}>
                                    {player.rank}
                                </div>
                                <div className="flex flex-col">
                                    <span className={`font-medium tracking-wide ${player.isUser ? "text-cyan-400" : "text-gray-300"}`}>
                                        {player.name}
                                    </span>
                                    {player.isUser && <span className="text-[10px] text-cyan-500/70 font-mono uppercase">Current User</span>}
                                </div>
                            </div>

                            <div className={`font-mono font-bold tracking-tighter ${player.rank === 1 ? "text-yellow-400 drop-shadow-[0_0_5px_rgba(250,204,21,0.5)]" : "text-gray-500"
                                }`}>
                                {player.points.toLocaleString()}
                            </div>
                        </div>
                    ))
                )}

            </div>

            {/* User Rank Pin (Always show if user exists) */}
            {!loading && (() => {
                const userEntry = leaderboardData.find(p => p.isUser);
                if (!userEntry) return null;
                return (
                    <div className="pt-2 border-t border-white/10 mt-2">
                        <div className="flex justify-center py-2">
                            <span className="text-gray-600 text-xs tracking-[0.2em]">•••</span>
                        </div>
                        <div
                            key={userEntry.name}
                            className="flex items-center justify-between p-4 rounded-2xl bg-cyan-950/40 border border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.1)] relative z-20"
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-8 h-8 flex items-center justify-center font-bold rounded-lg text-sm text-gray-500 font-mono">
                                    {userEntry.rank}
                                </div>
                                <div className="flex flex-col">
                                    <span className="font-medium tracking-wide text-cyan-400">
                                        {userEntry.name}
                                    </span>
                                    <span className="text-[10px] text-cyan-500/70 font-mono uppercase">Current User</span>
                                </div>
                            </div>
                            <div className="font-mono font-bold tracking-tighter text-gray-400">
                                {userEntry.points.toLocaleString()}
                            </div>
                        </div>
                    </div>
                );
            })()}
        </div>
    );
}
