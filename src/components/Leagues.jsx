import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Users, Crown, ChevronRight, Hash, Clock, ArrowRight, Share2, Copy } from 'lucide-react';
import { leagueService } from '../services/leagueService';

export default function Leagues({ userProfile, t }) {
    const [view, setView] = useState('list'); // list, create, join, detail
    const [userLeagues, setUserLeagues] = useState([]);
    const [selectedLeague, setSelectedLeague] = useState(null);

    // Form States
    const [newLeagueName, setNewLeagueName] = useState('');
    const [newLeagueDuration, setNewLeagueDuration] = useState('week');
    const [joinCode, setJoinCode] = useState('');
    const [error, setError] = useState('');

    const userTier = leagueService.getTier(userProfile?.points || 0);
    const tiers = [
        { name: 'Bronze', min: 0 },
        { name: 'Silver', min: 500 },
        { name: 'Gold', min: 2500 },
        { name: 'Platinum', min: 10000 },
        { name: 'Diamond', min: 50000 }
    ];
    const points = userProfile?.points || 0;
    const nextTier = tiers.find(t => t.min > points);

    useEffect(() => {
        loadLeagues();
    }, []);

    const loadLeagues = () => {
        const leagues = leagueService.getUserLeagues();
        setUserLeagues(leagues);
    };

    const handleCreateLeague = (e) => {
        e.preventDefault();
        if (!newLeagueName.trim()) return;

        const league = leagueService.createLeague(newLeagueName, newLeagueDuration, userProfile?.name || 'You');
        loadLeagues();
        setView('detail');
        setSelectedLeague(league);
        setNewLeagueName('');
    };

    const handleJoinLeague = (e) => {
        e.preventDefault();
        setError('');

        const result = leagueService.joinLeague(joinCode, userProfile?.name || 'You');
        if (result.success) {
            loadLeagues();
            setView('detail');
            setSelectedLeague(result.league);
            setJoinCode('');
        } else {
            setError(result.error === 'already_member' ? 'You are already in this league' : 'Invalid League Code');
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        // Could add a toast here
    };

    // --- Sub-Components ---

    const LeagueCard = ({ league }) => (
        <motion.div
            layoutId={league.id}
            onClick={() => { setSelectedLeague(league); setView('detail'); }}
            className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 flex items-center justify-between hover:bg-gray-800 transition-colors cursor-pointer group"
        >
            <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400">
                    <Crown size={20} />
                </div>
                <div>
                    <h3 className="font-bold text-white">{league.name}</h3>
                    <div className="flex items-center gap-3 text-xs text-gray-400 mt-1">
                        <span className="flex items-center gap-1"><Users size={12} /> {league.members.length}</span>
                        <span className="flex items-center gap-1"><Clock size={12} /> {Math.ceil((league.endDate - Date.now()) / (1000 * 60 * 60 * 24))}d left</span>
                    </div>
                </div>
            </div>
            <ChevronRight className="text-gray-600 group-hover:text-white transition-colors" />
        </motion.div>
    );

    const DetailView = () => {
        if (!selectedLeague) return null;

        return (
            <div className="space-y-6">
                {/* Header */}
                <div className="bg-gradient-to-br from-cyan-900/40 to-black border border-cyan-500/30 rounded-2xl p-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                        <Crown size={120} />
                    </div>

                    <button onClick={() => setView('list')} className="text-gray-400 hover:text-white mb-4 flex items-center gap-2 text-sm">
                        &larr; Back
                    </button>

                    <h1 className="text-3xl font-black text-white uppercase tracking-tighter mb-2">{selectedLeague.name}</h1>

                    <div className="flex flex-wrap gap-4 mt-4">
                        <div onClick={() => copyToClipboard(selectedLeague.code)} className="flex items-center gap-2 bg-black/40 border border-white/10 px-3 py-1.5 rounded-lg cursor-pointer hover:bg-white/10 active:scale-95 transition-all">
                            <span className="text-gray-400 text-xs">CODE:</span>
                            <span className="text-cyan-400 font-mono font-bold">{selectedLeague.code}</span>
                            <Copy size={12} className="text-gray-500" />
                        </div>
                        <div className="flex items-center gap-2 bg-black/40 border border-white/10 px-3 py-1.5 rounded-lg">
                            <Clock size={14} className="text-gray-400" />
                            <span className="text-gray-300 text-sm">{Math.ceil((selectedLeague.endDate - Date.now()) / (1000 * 60 * 60 * 24))} days left</span>
                        </div>
                    </div>
                </div>

                {/* Leaderboard */}
                <div className="bg-gray-900/50 rounded-2xl border border-gray-800 overflow-hidden">
                    <div className="p-4 border-b border-gray-800 bg-black/20">
                        <h3 className="font-bold text-white flex items-center gap-2">
                            <Users size={18} className="text-cyan-500" />
                            Leaderboard
                        </h3>
                    </div>
                    <div className="divide-y divide-gray-800">
                        {selectedLeague.members.sort((a, b) => b.score - a.score).map((member, idx) => (
                            <div key={member.userId} className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                                <div className="flex items-center gap-4">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black ${idx === 0 ? 'bg-yellow-500/20 text-yellow-500' :
                                        idx === 1 ? 'bg-gray-400/20 text-gray-400' :
                                            idx === 2 ? 'bg-orange-700/20 text-orange-700' :
                                                'bg-gray-800 text-gray-500'
                                        }`}>
                                        {idx + 1}
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-lg">
                                            {member.avatar || '👤'}
                                        </div>
                                        <span className={`font-bold ${member.userId === 'current-user' ? 'text-cyan-400' : 'text-white'}`}>
                                            {member.name} {member.userId === 'current-user' && '(You)'}
                                        </span>
                                    </div>
                                </div>
                                <div className="font-mono font-bold text-white">
                                    {member.score.toLocaleString()} pts
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="h-full overflow-y-auto pb-20 p-4 md:p-8 animate-fade-in no-scrollbar">
            <div className="max-w-2xl mx-auto">

                {/* Main LIst View */}
                {view === 'list' && (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-black text-white italic">{t('leagues.title')}</h2>
                        </div>

                        {/* Tier Progress Card */}
                        <div className="bg-gradient-to-br from-gray-900 to-black border border-white/10 rounded-2xl p-6 shadow-xl relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform duration-500">
                                <Crown size={80} className="text-white" />
                            </div>

                            <div className="flex items-center gap-4 mb-4">
                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-lg ${userTier.bg}`}>
                                    {userTier.icon}
                                </div>
                                <div>
                                    <div className={`text-xs font-black uppercase tracking-widest ${userTier.color}`}>Current Status</div>
                                    <div className="text-2xl font-black text-white tracking-tighter uppercase">{userTier.name} League</div>
                                </div>
                            </div>

                            {/* Progress bar to next tier */}
                            {nextTier && (
                                <div className="space-y-2">
                                    <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
                                        <span className="text-gray-500">Progress to {nextTier.name}</span>
                                        <span className="text-white">{points.toLocaleString()} / {nextTier.min.toLocaleString()} pts</span>
                                    </div>
                                    <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${Math.min(100, (points / nextTier.min) * 100)}%` }}
                                            className={`h-full ${userTier.color.replace('text', 'bg')} shadow-[0_0_10px_rgba(255,255,255,0.2)]`}
                                        />
                                    </div>
                                    <p className="text-[10px] text-gray-400 italic">Earn {(nextTier.min - points).toLocaleString()} more points to level up!</p>
                                </div>
                            )}
                        </div>

                        {/* Action Buttons */}
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => setView('create')}
                                className="flex flex-col items-center justify-center gap-3 p-6 bg-gradient-to-br from-cyan-600/20 to-cyan-900/20 border border-cyan-500/30 rounded-2xl hover:bg-cyan-600/30 transition-all hover:scale-[1.02] group"
                            >
                                <div className="w-12 h-12 rounded-full bg-cyan-500 flex items-center justify-center shadow-lg shadow-cyan-500/30 group-hover:scale-110 transition-transform">
                                    <Plus className="text-white" size={24} />
                                </div>
                                <span className="font-bold text-white uppercase tracking-wide">{t('leagues.create')}</span>
                            </button>

                            <button
                                onClick={() => setView('join')}
                                className="flex flex-col items-center justify-center gap-3 p-6 bg-gradient-to-br from-purple-600/20 to-purple-900/20 border border-purple-500/30 rounded-2xl hover:bg-purple-600/30 transition-all hover:scale-[1.02] group"
                            >
                                <div className="w-12 h-12 rounded-full bg-purple-500 flex items-center justify-center shadow-lg shadow-purple-500/30 group-hover:scale-110 transition-transform">
                                    <Hash className="text-white" size={24} />
                                </div>
                                <span className="font-bold text-white uppercase tracking-wide">{t('leagues.join')}</span>
                            </button>
                        </div>

                        {/* My Leagues List */}
                        <div>
                            <h3 className="text-gray-400 font-bold uppercase tracking-wider text-xs mb-4">{t('leagues.myLeagues')}</h3>
                            <div className="space-y-3">
                                {userLeagues.length > 0 ? (
                                    userLeagues.map(league => (
                                        <LeagueCard key={league.id} league={league} />
                                    ))
                                ) : (
                                    <div className="text-center py-10 bg-white/5 rounded-2xl border-dashed border border-white/10">
                                        <Crown className="mx-auto text-gray-600 mb-3" size={32} />
                                        <p className="text-gray-400 text-sm">You haven't joined any leagues yet.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Create View */}
                {view === 'create' && (
                    <div className="bg-gray-900/80 border border-white/10 rounded-2xl p-6 shadow-2xl backdrop-blur-xl">
                        <button onClick={() => setView('list')} className="text-gray-400 hover:text-white mb-6 text-sm">&larr; Back</button>
                        <h2 className="text-2xl font-black text-white mb-6 uppercase">{t('leagues.create')}</h2>

                        <form onSubmit={handleCreateLeague} className="space-y-6">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">{t('leagues.name')}</label>
                                <input
                                    type="text"
                                    value={newLeagueName}
                                    onChange={(e) => setNewLeagueName(e.target.value)}
                                    className="w-full bg-black/50 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-500 transition-colors"
                                    placeholder="e.g. Crypto Kings"
                                    autoFocus
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">{t('leagues.duration')}</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {['week', 'month', 'year'].map(d => (
                                        <button
                                            key={d}
                                            type="button"
                                            onClick={() => setNewLeagueDuration(d)}
                                            className={`py-3 rounded-xl text-sm font-bold border transition-all ${newLeagueDuration === d
                                                ? 'bg-cyan-500 text-white border-cyan-500 shadow-lg shadow-cyan-500/20'
                                                : 'bg-black/30 text-gray-400 border-gray-700 hover:bg-white/5'
                                                }`}
                                        >
                                            {t(`leagues.${d}`)}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={!newLeagueName.trim()}
                                className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold py-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-cyan-500/20"
                            >
                                {t('leagues.createBtn')}
                            </button>
                        </form>
                    </div>
                )}

                {/* Join View */}
                {view === 'join' && (
                    <div className="bg-gray-900/80 border border-white/10 rounded-2xl p-6 shadow-2xl backdrop-blur-xl">
                        <button onClick={() => setView('list')} className="text-gray-400 hover:text-white mb-6 text-sm">&larr; Back</button>
                        <h2 className="text-2xl font-black text-white mb-6 uppercase">{t('leagues.join')}</h2>

                        <form onSubmit={handleJoinLeague} className="space-y-6">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">{t('leagues.enterCode')}</label>
                                <input
                                    type="text"
                                    value={joinCode}
                                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                                    className="w-full bg-black/50 border border-gray-700 rounded-xl px-4 py-3 text-white font-mono text-center tracking-[0.5em] text-2xl focus:outline-none focus:border-purple-500 transition-colors uppercase"
                                    placeholder="XXXX"
                                    maxLength={4}
                                    autoFocus
                                />
                                {error && <p className="text-red-500 text-sm mt-2 text-center">{error}</p>}
                            </div>

                            <button
                                type="submit"
                                disabled={joinCode.length < 4}
                                className="w-full bg-gradient-to-r from-purple-500 to-pink-600 text-white font-bold py-4 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-purple-500/20"
                            >
                                {t('leagues.joinBtn')}
                            </button>
                        </form>
                    </div>
                )}

                {/* Detail View */}
                {view === 'detail' && <DetailView />}
            </div>
        </div>
    );
}
