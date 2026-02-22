import { Trophy, Zap } from 'lucide-react';

export default function Header({ points = 0 }) {
    return (
        <header className="fixed top-0 w-full z-50 flex justify-center py-4 px-4 pointer-events-none">
            <div className="glass-panel backdrop-blur-2xl rounded-full px-6 py-2 flex items-center gap-8 pointer-events-auto border-white/5 shadow-[0_0_30px_rgba(0,0,0,0.5)]">

                <div className="flex items-center gap-2">
                    {/* Logo / Brand */}
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-600 to-blue-700 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.5)]">
                        <Zap className="w-4 h-4 text-white fill-white" />
                    </div>
                    <h1 className="text-lg font-bold tracking-wider uppercase text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">
                        Swipemarkets
                    </h1>
                </div>

                <div className="h-6 w-px bg-white/20"></div>

                <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]" />
                    <span className="font-mono font-bold text-cyan-400 drop-shadow-[0_0_5px_rgba(34,211,238,0.5)]">
                        {points.toLocaleString()}
                    </span>
                </div>
            </div>
        </header>
    );
}
