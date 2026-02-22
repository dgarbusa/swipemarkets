import { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';

export default function Portfolio({ votes = [], onUpdateVotes, t }) {
    const [filter, setFilter] = useState('active');

    // Filter votes based on status (for now all are active, but we can filter by logic later)
    // We treat all local votes as "Active" for MVP until resolution logic is added
    const filteredBets = filter === 'active'
        ? votes.filter(v => v.status === 'Active')
        : votes.filter(v => v.status !== 'Active');

    const toggleVote = (voteId) => {
        if (!onUpdateVotes) return;
        const updatedVotes = votes.map(v => {
            if (v.id === voteId) {
                return { ...v, type: v.type === 'up' ? 'down' : 'up' };
            }
            return v;
        });
        onUpdateVotes(updatedVotes);
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full max-w-3xl mx-auto p-4 md:p-6 pb-24"
        >
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h2 className="text-3xl font-bold text-white tracking-tight">{t('portfolio.title')}</h2>
                    <p className="text-gray-400 text-sm">Track your active bets.</p>
                </div>
            </div>



            {/* Tabs */}
            <div className="flex gap-4 mb-6 border-b border-white/10 pb-4">
                <button
                    onClick={() => setFilter('active')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all ${filter === 'active' ? 'bg-white text-black' : 'text-gray-500 hover:text-white'}`}
                >
                    <Clock size={16} />
                    {t('portfolio.active')}
                </button>
                <button
                    onClick={() => setFilter('history')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all ${filter === 'history' ? 'bg-white text-black' : 'text-gray-500 hover:text-white'}`}
                >
                    <Clock size={16} />
                    {t('portfolio.history')}
                </button>
            </div>

            {/* List */}
            <div className="space-y-3">
                {filteredBets.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                        {filter === 'active' ? t('portfolio.emptyActive') : t('portfolio.emptyHistory')}
                    </div>
                ) : (
                    filteredBets.map((bet) => (
                        <div key={bet.id} className="bg-white/5 p-4 rounded-2xl flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="relative">
                                    {/* Icon / Status */}
                                    {bet.status === 'Active' ? (
                                        <div
                                            className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center font-black text-xs leading-none ${bet.type === 'up' ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                                                bet.type === 'down' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                                                    'bg-gray-500/20 text-gray-400'
                                                } ${bet.isSuperLike ? 'border-2 shadow-[0_0_10px_currentColor]' : ''}`}>
                                            {bet.isSuperLike && <span className="text-[8px] opacity-80 mb-0.5">SUPER</span>}
                                            <span className="text-lg">{bet.type === 'up' ? t('markets.yes') : bet.type === 'down' ? t('markets.no') : '-'}</span>
                                        </div>
                                    ) : (
                                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-xl border ${bet.status === 'Won' ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-red-500/20 text-red-400 border-red-500/30'}`}>
                                            {bet.status === 'Won' ? 'W' : 'L'}
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <div className="font-bold text-white leading-tight mb-1">{bet.title}</div>
                                    <div className="text-xs text-gray-400 flex items-center gap-2">
                                        {bet.status === 'Active' ? (
                                            <>
                                                <span>Potential: <span className="text-cyan-400 font-bold">{bet.potentialReward} Pts</span></span>
                                                <span className="w-1 h-1 bg-gray-600 rounded-full"></span>
                                                <span>{bet.probabilityAtBet}% Prob</span>
                                            </>
                                        ) : (
                                            <>
                                                <span className={bet.status === 'Won' ? 'text-green-400 font-bold' : 'text-gray-400 font-bold'}>
                                                    {bet.status === 'Won' ? `+${bet.potentialReward} Pts` : '0 Pts'}
                                                </span>
                                                <span className="w-1 h-1 bg-gray-600 rounded-full"></span>
                                                <span>{bet.date}</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </motion.div>
    );
}
