import { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useTransform, AnimatePresence, useAnimation, animate } from 'framer-motion';
import MarketCard from './MarketCard';
import MarketAnalysis from './MarketAnalysis';
import { X, Check, ChevronsUp, ChevronsDown, SkipForward, Clock } from 'lucide-react';

// Child component that handles its own drag state
function DraggableCard({ market, onSwipeComplete, superLikeHistory = [], t, initial, animate: animateProp, exit, onRegister, onAnalysisClick }) {
    const controls = useAnimation();
    const [showSkip, setShowSkip] = useState(false);

    // We don't want the "No" overlay to show during a Skip animation (which goes left)
    // We use a ref to track skipping state because state updates might be too slow for the render cycle 
    // during the animation frame.
    const isSkipping = useRef(false);

    useEffect(() => {
        if (animateProp) {
            controls.start(animateProp);
        }
    }, [animateProp, controls]);

    // Check Cooldown
    const cooldownDuration = 24 * 60 * 60 * 1000;
    const now = Date.now();
    const validHistory = Array.isArray(superLikeHistory) ? superLikeHistory : [];
    const recentSuperLikes = validHistory.filter(ts => now - ts < cooldownDuration);
    const isCooldownActive = recentSuperLikes.length >= 3;

    // Next available slot calculation
    const oldestRecent = recentSuperLikes.length > 0 ? Math.min(...recentSuperLikes) : 0;
    const timeUntilNext = (oldestRecent + cooldownDuration) - now;

    // Motion values for overlays (DRAG)
    const x = useMotionValue(0);
    const y = useMotionValue(0);
    const rotate = useTransform(x, [-200, 0, 200], [-10, 0, 10]);

    const opacityYes = useTransform(x, [0, 150], [0, 1]);
    const opacityNo = useTransform(x, [-150, 0], [1, 0]);
    const opacitySuperYes = useTransform(y, [0, -150], [0, 1]); // Drag UP
    const opacitySuperNo = useTransform(y, [0, 150], [0, 1]); // Drag DOWN

    const scaleYes = useTransform(x, [0, 150], [0.5, 1]);
    const scaleNo = useTransform(x, [-150, 0], [1, 0.5]);
    const scaleSuperYes = useTransform(y, [0, -150], [0.5, 1]);
    const scaleSuperNo = useTransform(y, [0, 150], [0.5, 1]);

    const swipe = async (direction) => {
        isSkipping.current = false;

        if (direction === 'left') {
            // Animate motion value directly to trigger transforms (overlays)
            animate(x, -500, { duration: 0.5 });
            await controls.start({ opacity: 0, transition: { duration: 0.5 } });
            onSwipeComplete('left');
        } else if (direction === 'right') {
            animate(x, 500, { duration: 0.5 });
            await controls.start({ opacity: 0, transition: { duration: 0.5 } });
            onSwipeComplete('right');
        } else if (direction === 'up') {
            if (isCooldownActive) {
                controls.start({ x: [0, -10, 10, -10, 10, 0], transition: { duration: 0.4 } });
            } else {
                animate(y, -500, { duration: 0.5 });
                await controls.start({ opacity: 0, transition: { duration: 0.5 } });
                onSwipeComplete('up');
            }
        } else if (direction === 'down') {
            if (isCooldownActive) {
                controls.start({ x: [0, -10, 10, -10, 10, 0], transition: { duration: 0.4 } });
            } else {
                animate(y, 500, { duration: 0.5 });
                await controls.start({ opacity: 0, transition: { duration: 0.5 } });
                onSwipeComplete('down');
            }
        } else if (direction === 'skip') {
            isSkipping.current = true;
            setShowSkip(true);
            // "Skip" goes left but shows SKIP overlay instead of NO
            animate(x, -500, { duration: 0.5 }); // Moves card left
            await controls.start({ opacity: 0, scale: 0.8, rotate: -20, transition: { duration: 0.5 } });
            onSwipeComplete('skip');
        }
    };

    // Register swipe handler
    useEffect(() => {
        if (onRegister) {
            onRegister({ swipe });
        }
    }, [onRegister, swipe]);

    const handleDragEnd = (event, info) => {
        const offset = info.offset;
        isSkipping.current = false;

        // Thresholds
        if (offset.y < -100) {
            // SWIPE UP (Super YES)
            if (isCooldownActive) {
                // Blocked! Reset.
                controls.start({ x: 0, y: 0, opacity: 1, transition: { type: 'spring', stiffness: 300, damping: 20 } });
            } else {
                controls.start({ y: -500, opacity: 0, transition: { duration: 0.5 } });
                setTimeout(() => onSwipeComplete('up'), 200);
            }
        } else if (offset.y > 100) {
            // SWIPE DOWN (Super NO)
            if (isCooldownActive) {
                // Blocked! Reset.
                controls.start({ x: 0, y: 0, opacity: 1, transition: { type: 'spring', stiffness: 300, damping: 20 } });
            } else {
                controls.start({ y: 500, opacity: 0, transition: { duration: 0.5 } });
                setTimeout(() => onSwipeComplete('down'), 200);
            }
        } else if (offset.x > 100) {
            // SWIPE RIGHT (Yes)
            controls.start({ x: 500, opacity: 0, transition: { duration: 0.5 } });
            setTimeout(() => onSwipeComplete('right'), 200);
        } else if (offset.x < -100) {
            // SWIPE LEFT (No)
            controls.start({ x: -500, opacity: 0, transition: { duration: 0.5 } });
            setTimeout(() => onSwipeComplete('left'), 200);
        } else {
            // Reset
            controls.start({ x: 0, y: 0, opacity: 1, transition: { type: 'spring', stiffness: 300, damping: 20 } });
        }
    };

    return (
        <motion.div
            style={{ x, y, rotate }}
            animate={controls}
            drag
            dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
            dragElastic={0.6}
            onDragEnd={handleDragEnd}
            initial={initial || { scale: 1, opacity: 1, x: 0, y: 0 }}
            exit={exit}
            className="absolute w-full h-full z-10 cursor-grab active:cursor-grabbing rounded-3xl"
        >
            <MarketCard market={market} onAnalysisClick={onAnalysisClick} />

            {/* YES Overlay */}
            <motion.div style={{ opacity: opacityYes, scale: scaleYes }} className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none bg-green-500/20">
                <div className="border-8 border-green-500 rounded-xl p-4 transform -rotate-12 bg-black/40 backdrop-blur-sm">
                    <span className="text-6xl md:text-8xl font-black text-green-500 tracking-tighter uppercase">{t('markets.yes')}</span>
                </div>
            </motion.div>

            {/* NO Overlay (Hidden during Skip) */}
            {!isSkipping.current && (
                <motion.div style={{ opacity: opacityNo, scale: scaleNo }} className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none bg-red-500/20">
                    <div className="border-8 border-red-500 rounded-xl p-4 transform rotate-12 bg-black/40 backdrop-blur-sm">
                        <span className="text-6xl md:text-8xl font-black text-red-500 tracking-tighter uppercase">{t('markets.no')}</span>
                    </div>
                </motion.div>
            )}

            {/* SKIP Overlay */}
            {showSkip && (
                <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none bg-black/60 animate-fade-in backdrop-blur-sm">
                    <div className="border-8 border-gray-400 rounded-xl p-6 transform -rotate-6 bg-black/80 shadow-[0_0_30px_rgba(255,255,255,0.1)]">
                        <span className="text-6xl md:text-8xl font-black text-gray-200 tracking-tighter uppercase drop-shadow-2xl">SKIPPED</span>
                    </div>
                </div>
            )}

            {/* SUPER YES Overlay (Swipe Up) */}
            <motion.div style={{ opacity: opacitySuperYes, scale: scaleSuperYes }} className={`absolute inset-0 z-50 flex flex-col items-center justify-center pointer-events-none ${isCooldownActive ? 'bg-gray-800/80' : 'bg-blue-500/30'}`}>
                {isCooldownActive ? (
                    <div className="border-8 border-gray-500 rounded-xl p-6 transform bg-black/60 backdrop-blur-xl shadow-2xl">
                        <div className="text-center">
                            <span className="block text-4xl md:text-6xl font-black text-gray-400 tracking-tighter uppercase">{t('markets.cooldown')}</span>
                            <span className="block text-xl text-gray-300 font-bold mt-2">
                                {Math.floor(timeUntilNext / (1000 * 60 * 60))}h {Math.floor((timeUntilNext % (1000 * 60 * 60)) / (1000 * 60))}m
                            </span>
                        </div>
                    </div>
                ) : (
                    <div className="border-8 border-cyan-400 rounded-xl p-6 transform bg-black/60 backdrop-blur-xl shadow-[0_0_50px_rgba(34,211,238,0.5)]">
                        <div className="text-center">
                            <span className="block text-5xl md:text-7xl font-black text-cyan-400 tracking-tighter uppercase drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]">{t('markets.super')}</span>
                            <span className="block text-5xl md:text-7xl font-black text-white tracking-tighter uppercase">{t('markets.yes')}</span>
                            <span className="block text-sm text-cyan-300 mt-2 font-mono uppercase">{3 - recentSuperLikes.length}/3 LEFT</span>
                        </div>
                    </div>
                )}
            </motion.div>

            {/* SUPER NO Overlay (Swipe Down) */}
            <motion.div style={{ opacity: opacitySuperNo, scale: scaleSuperNo }} className={`absolute inset-0 z-50 flex flex-col items-center justify-center pointer-events-none ${isCooldownActive ? 'bg-gray-800/80' : 'bg-red-900/40'}`}>
                {isCooldownActive ? (
                    <div className="border-8 border-gray-500 rounded-xl p-6 transform bg-black/60 backdrop-blur-xl shadow-2xl">
                        <div className="text-center">
                            <span className="block text-4xl md:text-6xl font-black text-gray-400 tracking-tighter uppercase">{t('markets.cooldown')}</span>
                            <span className="block text-xl text-gray-300 font-bold mt-2">
                                {Math.floor(timeUntilNext / (1000 * 60 * 60))}h {Math.floor((timeUntilNext % (1000 * 60 * 60)) / (1000 * 60))}m
                            </span>
                        </div>
                    </div>
                ) : (
                    <div className="border-8 border-red-500 rounded-xl p-6 transform bg-black/60 backdrop-blur-xl shadow-[0_0_50px_rgba(239,68,68,0.5)]">
                        <div className="text-center">
                            <span className="block text-5xl md:text-7xl font-black text-red-500 tracking-tighter uppercase drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]">{t('markets.super')}</span>
                            <span className="block text-5xl md:text-7xl font-black text-white tracking-tighter uppercase">{t('markets.no')}</span>
                            <span className="block text-sm text-red-300 mt-2 font-mono uppercase">{3 - recentSuperLikes.length}/3 LEFT</span>
                        </div>
                    </div>
                )}
            </motion.div>

        </motion.div>
    );
}

export default function CardStack({ markets, onSwipe, superLikeHistory = [], t, userVotes = [], onFinished }) {
    const [index, setIndex] = useState(0);
    const [analysisMarket, setAnalysisMarket] = useState(null);
    const cardRef = useRef(null);

    // Helper to find next valid market (not in userVotes)
    // We start searching from `index`. If `markets[index]` is voted, move to next.
    // If we loop through all and find nothing, return null.
    const getValidMarketIndex = (startIndex) => {
        if (!markets || markets.length === 0) return -1;

        let attempts = 0;
        let curr = startIndex;

        while (attempts < markets.length) {
            const market = markets[curr % markets.length];
            const isVoted = userVotes.some(v => v.id === market.id);
            if (!isVoted) return curr % markets.length;

            curr++;
            attempts++;
        }
        return -1; // No valid markets left
    };

    const validIndex = getValidMarketIndex(index);
    const validNextIndex = validIndex !== -1 ? getValidMarketIndex(validIndex + 1) : -1;

    const currentMarket = validIndex !== -1 ? markets[validIndex] : null;
    const nextMarket = validNextIndex !== -1 ? markets[validNextIndex] : null;

    // Trigger onFinished if we run out of markets
    useEffect(() => {
        if (!currentMarket && markets.length > 0 && onFinished) {
            onFinished();
        }
    }, [currentMarket, markets, onFinished]);

    // Reset Index when markets change (e.g. provider switch)
    useEffect(() => {
        setIndex(0);
        setShowEmptyState(false);
    }, [markets]);

    const handleSkip = () => {
        if (cardRef.current) {
            cardRef.current.swipe('skip');
        } else {
            setIndex((prev) => prev + 1);
        }
    };

    const handleSwipe = (direction) => {
        if (cardRef.current) {
            cardRef.current.swipe(direction);
        } else {
            onSwipe(direction, currentMarket);
            setIndex((prev) => prev + 1);
        }
    };

    // Callback used by the card itself when swipe animation finishes
    const onCardSwipeComplete = (direction) => {
        if (direction !== 'skip') {
            onSwipe(direction, currentMarket);
        }
        setIndex((prev) => prev + 1);
    };

    // Debounce Empty State to prevent flickering during auto-switch
    const [showEmptyState, setShowEmptyState] = useState(false);

    useEffect(() => {
        let timer;
        if (!currentMarket) {
            timer = setTimeout(() => setShowEmptyState(true), 500);
        } else {
            setShowEmptyState(false);
        }
        return () => clearTimeout(timer);
    }, [currentMarket]);

    if (!currentMarket) {
        if (!showEmptyState) return null; // Return null while waiting (invisible) to prevent flash
        return (
            <div className="flex flex-col items-center justify-center h-full text-center p-8 animate-fade-in">
                <div className="w-20 h-20 mb-6 rounded-full bg-gray-800 flex items-center justify-center animate-pulse">
                    <span className="text-4xl">🏁</span>
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">{t('markets.emptyTitle')}</h3>
                <p className="text-gray-400">{t('markets.emptyDesc')}</p>
            </div>
        );
    }

    // These variables are already calculated in DraggableCard and passed down.
    // We need them here for the manual control buttons.
    const cooldownDuration = 24 * 60 * 60 * 1000;
    const now = Date.now();
    const validHistory = Array.isArray(superLikeHistory) ? superLikeHistory : [];
    const recentSuperLikes = validHistory.filter(ts => now - ts < cooldownDuration);
    const isCooldownActive = recentSuperLikes.length >= 3;

    return (
        <div className="relative w-[95%] max-w-[1600px] h-[65vh] md:h-[75vh] flex items-start justify-center pt-2 perspective-1000">
            <AnimatePresence>
                {/* Background Card (Preview) */}
                {nextMarket && (
                    <div
                        key={nextMarket.id}
                        className="absolute w-full h-full bg-gray-800 rounded-2xl border border-gray-700 transform scale-95 opacity-50 -z-10 top-4"
                    >
                        {/* Optional content for preview if needed */}
                    </div>
                )}

                {/* Foreground Card (Interactive) */}
                <DraggableCard
                    onRegister={(handler) => { cardRef.current = handler; }}
                    key={`${currentMarket.id}-${index}`}
                    market={currentMarket}
                    onSwipeComplete={onCardSwipeComplete}
                    superLikeHistory={superLikeHistory}
                    t={t}
                    onAnalysisClick={setAnalysisMarket}
                    initial={{ scale: 0.8, opacity: 0, y: 50 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.8, opacity: 0, y: -50, transition: { duration: 0.2 } }}
                />
            </AnimatePresence>

            {/* AI Analysis Overlay */}
            <AnimatePresence>
                {analysisMarket && (
                    <MarketAnalysis
                        market={analysisMarket}
                        onClose={() => setAnalysisMarket(null)}
                        t={t}
                    />
                )}
            </AnimatePresence>

            {/* Manual Controls */}
            <div className="absolute -bottom-28 w-full flex items-center justify-center gap-6 pb-4">
                {/* Super NO */}
                <button
                    disabled={isCooldownActive}
                    onClick={() => handleSwipe('down')}
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${isCooldownActive
                        ? 'bg-gray-800/50 text-gray-600 border border-gray-700 cursor-not-allowed'
                        : 'bg-red-950/30 text-red-500 border border-red-500/30 hover:bg-red-900/50 hover:scale-110 hover:shadow-[0_0_15px_rgba(239,68,68,0.3)]'
                        }`}
                >
                    {isCooldownActive ? <Clock size={20} /> : <ChevronsDown size={24} />}
                </button>

                {/* NO */}
                <button
                    onClick={() => handleSwipe('left')}
                    className="w-16 h-16 bg-gray-900 rounded-full text-red-500 border border-gray-700 hover:border-red-500 hover:bg-red-950/20 hover:scale-110 transition-all duration-300 shadow-xl flex items-center justify-center group"
                >
                    <X size={32} className="group-hover:stroke-[3px] transition-all" />
                </button>

                {/* SKIP */}
                <button
                    onClick={handleSkip}
                    className="w-10 h-10 rounded-full bg-gray-800 border border-gray-600 text-gray-400 flex items-center justify-center hover:bg-gray-700 hover:text-white hover:border-gray-500 hover:scale-110 transition-all duration-300 shadow-lg"
                    title={t('markets.skip')}
                >
                    <SkipForward size={18} />
                </button>

                {/* YES */}
                <button
                    onClick={() => handleSwipe('right')}
                    className="w-16 h-16 bg-blue-600 rounded-full text-white border border-blue-400/50 hover:bg-blue-500 hover:scale-110 transition-all duration-300 shadow-[0_0_20px_rgba(37,99,235,0.3)] hover:shadow-[0_0_30px_rgba(37,99,235,0.5)] flex items-center justify-center group"
                >
                    <Check size={32} className="group-hover:stroke-[3px] transition-all" />
                </button>

                {/* Super YES */}
                <button
                    disabled={isCooldownActive}
                    onClick={() => handleSwipe('up')}
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${isCooldownActive
                        ? 'bg-gray-800/50 text-gray-600 border border-gray-700 cursor-not-allowed'
                        : 'bg-cyan-950/30 text-cyan-400 border border-cyan-500/30 hover:bg-cyan-900/50 hover:scale-110 hover:shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                        }`}
                >
                    {isCooldownActive ? <Clock size={20} /> : <ChevronsUp size={24} />}
                </button>
            </div>
        </div>
    );
}
