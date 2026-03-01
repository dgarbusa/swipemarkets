import {
    User,
    BarChart2,
    Layers,
    Crown,
    Briefcase,
    LogOut,
    Settings,
    Wallet,
    RefreshCw
} from 'lucide-react';
import LadderIcon from './icons/LadderIcon';
import { leagueService } from '../services/leagueService';

export default function Sidebar({ currentView, setView, onLogout, userProfile, selectedProvider, onSelectProvider, points = 0, t, onReset }) {
    const userTier = leagueService.getTier(points);
    const menuItems = [
        { id: 'markets', label: t('nav.markets'), icon: Layers },
        { id: 'portfolio', label: t('nav.predictions'), icon: Briefcase },
        { id: 'leaderboard', label: t('nav.leaderboard'), icon: LadderIcon },
        { id: 'performance', label: t('nav.performance'), icon: BarChart2 },
        { id: 'leagues', label: t('nav.leagues'), icon: Crown },
        { id: 'properties', label: t('nav.properties'), icon: Settings },
    ];

    return (
        <div className="hidden md:flex flex-col w-64 h-screen bg-black/90 border-r border-white/10 p-6 fixed left-0 top-0 z-50 backdrop-blur-xl">
            {/* Brand - Futuristic 'BasedAI' Style */}
            <div className="flex items-center gap-4 mb-8 px-2 group cursor-default">
                <div className="relative w-12 h-10 flex items-center justify-center">
                    <div className="absolute inset-0 bg-cyan-500 blur-lg opacity-20 group-hover:opacity-40 transition-opacity duration-500"></div>
                    <div className="relative w-full h-full bg-black border border-cyan-500/50 rounded-xl flex items-center justify-center overflow-hidden shadow-[0_0_15px_rgba(6,182,212,0.3)] group-hover:shadow-[0_0_25px_rgba(6,182,212,0.5)] transition-all duration-300 transform group-hover:rotate-3">
                        <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/20 to-transparent"></div>
                        <span className="font-mono text-xl font-black text-cyan-400 italic -skew-x-12">SM</span>
                    </div>
                </div>
                <div>
                    <h1 className="text-xl font-black text-white tracking-tighter italic" style={{ textShadow: '0 0 10px rgba(255,255,255,0.3)' }}>
                        SwipeMarkets
                        <span className="text-cyan-500">.</span>
                    </h1>
                </div>
            </div>

            {/* Wallet Preview - Moved to Top */}
            <div className="mb-6 p-4 rounded-xl bg-gradient-to-br from-gray-900 to-black border border-white/10">
                <div className="flex items-center gap-2 text-gray-400 text-xs uppercase tracking-widest mb-1">
                    <Wallet size={12} />
                    <span>Balance</span>
                </div>
                <div className="text-xl font-mono text-white font-bold">{points.toLocaleString()} {t('header.points')}</div>
                <div className="text-xs text-green-400 mt-1">+12.5% this week</div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-2">
                {menuItems.map((item) => (
                    <div key={item.id}>
                        <button
                            onClick={() => setView(item.id)}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${currentView === item.id
                                ? 'bg-cyan-900/20 border border-cyan-500/30 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.1)]'
                                : 'text-gray-400 hover:text-white hover:bg-white/5'
                                }`}
                        >
                            <item.icon size={20} className={`transition-colors ${currentView === item.id ? 'text-cyan-400' : 'group-hover:text-white'}`} />
                            <span className="font-medium tracking-wide">{item.label}</span>
                        </button>
                    </div>
                ))}
            </nav>

            {/* User Footer */}
            <div className="pt-4 border-t border-white/10">
                <button
                    onClick={() => setView('profile')}
                    className={`w-full flex items-center gap-3 mb-4 px-2 p-2 rounded-lg transition-all ${currentView === 'profile' ? 'bg-white/10 border border-white/5' : 'hover:bg-white/5'}`}
                >
                    <div className="w-8 h-8 rounded-full bg-gray-700 overflow-hidden border border-white/20">
                        {userProfile?.avatar ? (
                            <img src={userProfile.avatar} alt="User" className="w-full h-full object-cover" />
                        ) : (
                            <User className="w-full h-full p-1 text-gray-400" />
                        )}
                    </div>
                    <div className="flex-1 overflow-hidden text-left">
                        <div className={`text-sm font-bold truncate ${currentView === 'profile' ? 'text-cyan-400' : 'text-white'}`}>{userProfile?.name || 'User'}</div>
                        <div className={`text-[10px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded inline-block mt-0.5 ${userTier.bg} ${userTier.color}`}>
                            {userTier.icon} {t(`leagues.tiers.${userTier.key}`)}
                        </div>
                    </div>
                </button>

                <button
                    onClick={onLogout}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-900/10 rounded-lg transition-colors"
                >
                    <LogOut size={16} />
                    <span>{t('nav.signOut')}</span>
                </button>

                {/* DEV: Reset Demo */}
                <button
                    className="w-full mt-4 text-[10px] text-gray-600 hover:text-red-500 uppercase tracking-widest transition-colors flex justify-center pb-2 items-center gap-1"
                    onClick={onReset}
                    title="Reset Points & History"
                >
                    <RefreshCw size={10} />
                    <span>Reset Demo</span>
                </button>
            </div>
        </div>
    );
}
