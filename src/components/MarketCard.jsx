import { motion } from 'framer-motion';
import { ExternalLink, TrendingUp, Users, Bot } from 'lucide-react';

export default function MarketCard({ market, style, onSwipe, onAnalysisClick }) {

    // Helper function placed correctly inside the component, before return
    const getProviderLabel = (url) => {
        if (!url) return 'Open Market';
        if (url.includes('kalshi.com')) return 'Open on Kalshi';
        if (url.includes('polymarket.com')) return 'Open on Polymarket';
        if (url.includes('myriad.markets')) return 'Open on Myriad';
        return 'Open Market';
    };

    console.log("MarketCard Data:", market.title, market.probability);

    return (
        <motion.div
            className="absolute w-full h-full rounded-3xl overflow-hidden border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] bg-gray-950"
            style={style}
        >
            {/* Dynamic Border Gradient - Cyan Only */}
            <div className="absolute inset-0 rounded-3xl p-[1px] bg-gradient-to-b from-cyan-500/40 via-blue-500/10 to-transparent opacity-60 pointer-events-none"></div>

            {/* Image Section */}
            <div className="relative h-1/2 overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-transparent to-transparent z-10" />
                <img
                    src={market.image}
                    alt={market.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80 mix-blend-overlay"
                    onError={(e) => e.target.src = 'https://polymarket.com/images/default-event.png'}
                />

                {/* AI Analyst Button */}
                <button
                    onClick={(e) => { e.stopPropagation(); onAnalysisClick(market); }}
                    className="absolute top-4 left-4 z-50 flex items-center gap-2 bg-gradient-to-br from-cyan-500/90 to-blue-600/90 backdrop-blur-md px-3 py-2 rounded-full border border-white/20 text-white shadow-[0_0_20px_rgba(6,182,212,0.4)] hover:scale-105 active:scale-95 transition-all text-xs font-bold uppercase tracking-wider"
                >
                    <Bot size={16} className="animate-pulse" />
                    AI Analyst
                </button>

                {/* Holographic Badge */}
                <div className="absolute top-4 right-4 z-20 flex items-center gap-1 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-cyan-500/30 text-xs font-mono text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.1)]">
                    <TrendingUp size={12} />
                    <span>${(market.volume / 1000000).toFixed(1)}M</span>
                </div>
            </div>

            {/* Content Section */}
            <div className="relative h-1/2 p-6 flex flex-col justify-between z-20 bg-gradient-to-b from-gray-900 to-black">

                {/* Decorative Lines */}
                <div className="absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>

                <div>
                    <h2 className="text-2xl font-bold leading-tight mb-3 text-white drop-shadow-md font-display tracking-tight">
                        {market.title}
                    </h2>
                    <p className="text-gray-400 text-sm line-clamp-3 leading-relaxed font-light">
                        {market.description}
                    </p>
                </div>

                <div className="flex flex-col gap-4">
                    {/* Stats / Info */}
                    <div className="flex flex-col gap-2 w-full">
                        <div className="flex items-center justify-between font-mono font-black uppercase tracking-widest z-50 mb-1">
                            <span className="text-green-400 bg-green-950/60 border border-green-500/30 px-3 py-1.5 rounded-lg text-lg md:text-xl backdrop-blur-md shadow-lg">
                                YES {market.probability || 50}%
                            </span>
                            <span className="text-red-400 bg-red-950/60 border border-red-500/30 px-3 py-1.5 rounded-lg text-lg md:text-xl backdrop-blur-md shadow-lg">
                                NO {100 - (market.probability || 50)}%
                            </span>
                        </div>

                        {/* Probability Bar */}
                        <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden flex">
                            <div
                                className="h-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)] transition-all duration-1000"
                                style={{ width: `${market.probability}%` }}
                            ></div>
                            <div
                                className="h-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)] transition-all duration-1000"
                                style={{ width: `${100 - market.probability}%` }}
                            ></div>
                        </div>
                    </div>

                    <a
                        href={`${market.url}?ref=swipemarkets`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative w-full flex items-center justify-center gap-3 py-4 rounded-xl font-black tracking-widest overflow-hidden bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-600 bg-[length:200%_auto] animate-gradient-x shadow-[0_0_20px_rgba(6,182,212,0.4)] hover:shadow-[0_0_30px_rgba(6,182,212,0.6)] hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 border border-white/20"
                    >
                        {/* Shimmer Effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:animate-shimmer pointer-events-none"></div>

                        <span className="text-white drop-shadow-md text-sm uppercase">
                            {getProviderLabel(market.url)}
                        </span>
                        <ExternalLink size={16} className="text-white drop-shadow-md group-hover:translate-x-1 transition-transform" />
                    </a>
                </div>
            </div>
        </motion.div>
    );
}
