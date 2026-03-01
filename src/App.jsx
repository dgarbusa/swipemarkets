import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchMarkets } from './services/api';
import Header from './components/Header';
import CardStack from './components/CardStack';
import Leaderboard from './components/Leaderboard';
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import Profile from './components/Profile';
import Properties from './components/Properties';
import Performance from './components/Performance';
import Portfolio from './components/Portfolio';
import Leagues from './components/Leagues';
import { Menu, X, Globe, Zap, DollarSign, Check } from 'lucide-react';

import { auth } from './services/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { userService } from './services/userService';

import { translations } from './data/translations';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState(null); // Add Error State
  const [markets, setMarkets] = useState([]);
  const [points, setPoints] = useState(() => {
    const saved = localStorage.getItem('swipemarkets_points');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('markets');
  const [userProfile, setUserProfile] = useState({ name: 'Guest', avatar: null });
  const [selectedProvider, setSelectedProvider] = useState('polymarket');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [language, setLanguage] = useState('en'); // Default language
  const [exhaustedProviders, setExhaustedProviders] = useState([]); // Track finished sources

  const [isAuthChecking, setIsAuthChecking] = useState(true);

  // Translation Helper
  const t = (path) => {
    const keys = path.split('.');
    let current = translations[language];
    for (const key of keys) {
      if (current[key] === undefined) return path;
      current = current[key];
    }
    return current;
  };

  // Voting State (No Budget, just tracking predictions)
  const [userVotes, setUserVotes] = useState(() => {
    try {
      const saved = localStorage.getItem('swipemarkets_votes');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Error parsing votes:", e);
      return [];
    }
  });

  const [superLikeHistory, setSuperLikeHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('swipemarkets_superlike_history');
      if (saved) {
        return JSON.parse(saved);
      }
      // Migration from old single timestamp
      const oldSingle = localStorage.getItem('swipemarkets_last_superlike');
      if (oldSingle) {
        const timestamp = parseInt(oldSingle, 10);
        // Clean up old key
        localStorage.removeItem('swipemarkets_last_superlike');
        // Only return it if it's a valid number
        return isNaN(timestamp) ? [] : [timestamp];
      }
      return [];
    } catch (e) {
      console.error("Error parsing superlike history:", e);
      return [];
    }
  });

  // Persist Votes
  useEffect(() => {
    localStorage.setItem('swipemarkets_votes', JSON.stringify(userVotes));
  }, [userVotes]);

  // Notifications State
  const [notifications, setNotifications] = useState([]);

  // Check for expired bets periodically
  useEffect(() => {
    const checkInterval = setInterval(() => {
      const now = Date.now();
      let hasUpdates = false;

      // Create a new array to avoid mutation during map
      const currentVotes = [...userVotes];

      const updatedVotes = currentVotes.map(vote => {
        if (vote.status === 'Active' && vote.endDate && now > vote.endDate && !vote.notified) {
          // Determine Result (Simulated)
          const isWin = Math.random() > 0.5;
          const pointsWon = isWin ? vote.potentialReward : 0;

          // Add Notification
          const newNotification = {
            id: Date.now() + Math.random(),
            type: isWin ? 'win' : 'loss',
            title: isWin ? t('game.won') : t('game.lost'),
            message: `${vote.title.substring(0, 30)}... ${isWin ? `+${pointsWon} Pts` : t('game.luck')}`,
          };

          setNotifications(prev => [...prev, newNotification]);
          setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== newNotification.id)), 5000); // Auto dismiss

          // Update Points if Won (This is for immediate feedback, source of truth is history recalc)
          if (isWin) {
            // We let the history recalc handle the actual points total to be safe, 
            // but we can optimistically update here if we want.
            // For now, let's just mark the vote as processed.
          }

          hasUpdates = true;
          return {
            ...vote,
            status: isWin ? 'Won' : 'Lost',
            pnl: isWin ? `+${pointsWon} Pts` : '0 Pts',
            notified: true
          };
        }
        return vote;
      });

      if (hasUpdates) {
        setUserVotes(updatedVotes);
      }
    }, 5000); // Check every 5 seconds

    return () => clearInterval(checkInterval);
  }, [userVotes, points]);

  // Recalculate Points based on History (Source of Truth)
  useEffect(() => {
    // Calculate even if empty (default to 0)
    const calculatedPoints = userVotes.reduce((acc, vote) => {
      if (vote.status === 'Won') {
        // Parse points if they are strings like "+50 Pts"
        const pts = typeof vote.pnl === 'string' ? parseInt(vote.pnl.replace(/\D/g, ''), 10) : (vote.potentialReward || 0);
        return acc + (isNaN(pts) ? 0 : pts);
      }
      return acc;
    }, 0);

    // Only update if different to avoid loop
    if (calculatedPoints !== points) {
      console.log("Recalculated Points from History:", calculatedPoints);
      setPoints(calculatedPoints);
    }
  }, [userVotes]); // Recalculate when history changes



  // Sync Points to Firestore when they change
  useEffect(() => {
    if (isAuthenticated && auth.currentUser) {
      const timeoutId = setTimeout(() => {
        userService.updatePoints(auth.currentUser.uid, points);
      }, 1000); // 1s debounce
      return () => clearTimeout(timeoutId);
    }
  }, [points, isAuthenticated]);

  // Firebase Auth Listener
  // Firebase Auth Listener
  useEffect(() => {
    let isMounted = true;

    // Safety Timeout: If Firebase takes too long (>4s), let user in as Guest
    const safetyTimeout = setTimeout(() => {
      if (isMounted && isAuthChecking) {
        console.warn("Auth check slow. Allowing Guest access...");
        setIsAuthenticated(true); // Allow entry
        setUserProfile({ name: 'Guest', avatar: null });
        setIsAuthChecking(false);
      }
    }, 4000);

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      clearTimeout(safetyTimeout); // Clear safety timer
      if (!isMounted) return;

      if (user) {
        setIsAuthenticated(true);
        const localAvatar = localStorage.getItem(`user_avatar_${user.uid}`);
        setUserProfile({
          name: user.displayName || 'Trader',
          avatar: localAvatar || user.photoURL || null,
          email: user.email
        });

        // Non-blocking User Data Load
        userService.getUserData(user.uid).then(userData => {
          if (isMounted && userData) {
            if (userData.points !== undefined) {
              console.log("Loaded points:", userData.points);
              setPoints(userData.points);
            }
            if (userData.votes && Array.isArray(userData.votes)) {
              console.log("Loaded votes from cloud:", userData.votes.length);
              // Merge or overwrite? For now overwrite if local is empty or just set it
              // Better: standard would be use cloud if available?
              // Let's use cloud as source of truth if we just logged in.
              setUserVotes(userData.votes);
              localStorage.setItem('swipemarkets_votes', JSON.stringify(userData.votes));
            }
          }
        }).catch(e => console.error("User data load error:", e));

        // Start loading markets immediately
        loadMarkets(selectedProvider);
      } else {
        setIsAuthenticated(false);
        setUserProfile({ name: 'Guest', avatar: null });
      }
      setIsAuthChecking(false);
    });

    return () => {
      isMounted = false;
      clearTimeout(safetyTimeout);
      unsubscribe();
    };
  }, []);

  // ... (rest of code) ...

  // Effect to handle empty markets after loading
  useEffect(() => {
    if (!loading && markets.length === 0 && isAuthenticated) {
      // If empty, maybe try loading again or just show empty state
      console.warn("Markets empty after load.");
    }
  }, [loading, markets, isAuthenticated]);

  const handleStackFinished = useCallback(() => {
    console.log("Current provider exhausted. Waiting for user action.");
    // No auto-switch. User sees empty state and manually changes provider.
  }, []);

  const handleLogin = () => {
    // handled by onAuthStateChanged
  };

  const handleLogout = () => {
    signOut(auth);
    setView('markets');
  };

  const handleSwipe = (direction, market) => {
    try {
      if (!market) return;

      // Determine Vote Type
      let voteType = 'up'; // Default fallback
      let isSuperLike = false;

      // Standard Swipes
      if (direction === 'right') voteType = 'up';
      if (direction === 'left') voteType = 'down';

      // Super Swipes
      if (direction === 'up' || direction === 'down') {
        const now = Date.now();
        const cooldownDuration = 24 * 60 * 60 * 1000; // 24 hours

        // Filter timestamps within last 24h
        const recentSuperLikes = superLikeHistory.filter(ts => now - ts < cooldownDuration);

        if (recentSuperLikes.length >= 3) {
          console.warn("Super Like Limit Reached (3/24h). Falling back to normal vote.");
          isSuperLike = false;
          voteType = direction === 'up' ? 'up' : 'down';
        } else {
          isSuperLike = true;
          voteType = direction === 'up' ? 'up' : 'down';

          // Add new timestamp
          const newHistory = [...recentSuperLikes, now];
          setSuperLikeHistory(newHistory);
          localStorage.setItem('swipemarkets_superlike_history', JSON.stringify(newHistory));
        }
      }

      const probability = market.probability || 50;
      let potentialPoints = 0;

      if (voteType === 'up') {
        potentialPoints = 100 - probability;
      } else {
        potentialPoints = probability;
      }

      if (isSuperLike) {
        potentialPoints *= 2;
      }

      const newVote = {
        id: market.id,
        title: market.title,
        question: market.question || market.title,
        amount: `${potentialPoints} Pts`,
        potentialReward: potentialPoints,
        status: 'Active',
        pnl: 'Pending',
        type: voteType,
        isSuperLike: isSuperLike,
        date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        timestamp: Date.now(),
        provider: selectedProvider,
        probabilityAtBet: probability,
        endDate: market.endDate ? new Date(market.endDate).getTime() : (Date.now() + 86400000), // Ensure timestamp
        notified: false
      };

      setUserVotes(prev => {
        const filtered = prev.filter(v => v.id !== market.id);
        return [newVote, ...filtered];
      });

      // Persist to Firestore if logged in
      if (isAuthenticated && auth.currentUser) {
        userService.saveVote(auth.currentUser.uid, newVote);
        if (voteType === 'up') {
          // We don't save points here immediately unless we want to track 'potential' points
          // But let's save user activity
        }
      }

      // Persist to Firestore if logged in
      if (isAuthenticated && auth.currentUser) {
        userService.saveVote(auth.currentUser.uid, newVote);
      }

    } catch (e) {
      console.error("Critical error in handleSwipe:", e);
    }
  };

  const handleManualProviderSelect = (provider) => {
    console.log("TEST: Manual Provider Select:", provider);
    setSelectedProvider(provider);
    loadMarkets(provider);
  };

  const loadMarkets = async (provider) => {
    console.log("TEST: loadMarkets called for:", provider);
    // Safety check: if called when not auth, ensure loading is OFF
    if (!isAuthenticated) {
      console.log("TEST: Not authenticated, aborting load.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMarkets(provider);
      console.log("TEST: fetchMarkets returned items:", data ? data.length : "null");

      if (!data || data.length === 0) {
        throw new Error(`No data returned for ${provider}`);
      }
      setMarkets(data);
    } catch (err) {
      console.error("Critical error loading markets:", err);
      setError(err.message || "Unknown error");
    } finally {
      setLoading(false);
    }
  };



  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-cyan-900/40 border-t-cyan-500 rounded-full animate-spin mb-4"></div>
        <div className="text-cyan-500 font-mono text-sm tracking-widest animate-pulse">INITIALIZING...</div>
      </div>

    );
  }

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} t={t} />;
  }

  const renderView = () => {
    switch (view) {
      case 'markets':
        return (
          <div className="flex flex-col items-center justify-start w-full h-[90vh] relative pt-2">

            {/* 1. Feature: Central Provider Selection */}
            <div className="flex items-center gap-1 p-1 bg-gray-900/80 backdrop-blur-md rounded-xl border border-white/10 mb-2 z-20 shadow-2xl scale-90 origin-top">
              <button
                onClick={() => handleManualProviderSelect('polymarket')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold transition-all duration-300 ${selectedProvider === 'polymarket'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
              >
                <Zap size={18} />
                <span>Polymarket</span>
              </button>

              <div className="w-px h-6 bg-white/10 mx-1"></div>

              <button
                onClick={() => handleManualProviderSelect('myriad')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold transition-all duration-300 ${selectedProvider === 'myriad'
                  ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-500/25'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
              >
                <Globe size={18} />
                <span>Myriad</span>
              </button>

              <div className="w-px h-6 bg-white/10 mx-1"></div>

              <button
                onClick={() => handleManualProviderSelect('kalshi')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold transition-all duration-300 ${selectedProvider === 'kalshi'
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/25'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
              >
                <DollarSign size={18} />
                <span>Kalshi</span>
              </button>
            </div>

            {/* 2. Feature: Markets Display */}
            <div className="w-full flex-1 flex flex-col items-center justify-start relative pt-4">
              {/* 3. Feature: Visual Swipe Cues (Background Text) */}
              <div className="absolute top-1/2 left-20 -translate-y-1/2 -translate-x-1/2 pointer-events-none opacity-20 hidden xl:block">
                <div className="text-8xl font-black text-red-500 -rotate-12 tracking-tighter">{t('markets.no')}</div>
              </div>
              <div className="absolute top-1/2 right-20 -translate-y-1/2 translate-x-1/2 pointer-events-none opacity-20 hidden xl:block">
                <div className="text-8xl font-black text-green-500 rotate-12 tracking-tighter">{t('markets.yes')}</div>
              </div>



              {loading ? (
                <div className="flex flex-col items-center justify-center animate-pulse">
                  <div className="w-16 h-16 border-4 border-cyan-900/40 border-t-cyan-500 rounded-full animate-spin mb-4"></div>
                  <div className="text-cyan-500 font-mono text-sm tracking-widest">{t('markets.loading')}</div>
                </div>
              ) : error ? (
                <div className="flex flex-col items-center justify-center pt-20 text-center max-w-md px-4">
                  <div className="text-red-500 text-4xl mb-4">⚠️</div>
                  <h3 className="text-xl font-bold text-white mb-2">Error Loading Markets</h3>
                  <p className="text-red-400 mb-6 font-mono text-sm bg-black/50 p-3 rounded border border-red-900/50">
                    {error.toString()}
                  </p>
                  <button
                    onClick={() => loadMarkets(selectedProvider)}
                    className="px-8 py-3 bg-blue-600 rounded-xl hover:bg-blue-500 transition-colors font-bold shadow-lg flex items-center gap-2"
                  >
                    <span>Retry Connection</span>
                  </button>
                  <button
                    onClick={() => handleResetApp()}
                    className="mt-6 text-xs text-gray-500 hover:text-white underline"
                  >
                    Hard Reset App
                  </button>
                </div>
              ) : markets.length === 0 ? (
                <div className="flex flex-col items-center justify-center pt-20">
                  <p className="text-gray-400 mb-4">No markets found (Empty Result).</p>
                  <button
                    onClick={() => loadMarkets(selectedProvider)}
                    className="px-6 py-2 bg-blue-600 rounded-full hover:bg-blue-500 transition-colors font-bold shadow-lg"
                  >
                    Retry Loading
                  </button>
                  {/* Fallback Reset */}
                  <button
                    onClick={() => handleResetApp()}
                    className="mt-4 text-xs text-red-500 underline"
                  >
                    Force Reset
                  </button>
                </div>
              ) : (
                <>
                  {/* Notification Overlay */}
                  <div className="absolute top-4 left-0 w-full px-4 z-50 pointer-events-none flex flex-col items-center gap-2">
                    <AnimatePresence>
                      {notifications.map(n => (
                        <motion.div
                          key={n.id}
                          initial={{ y: -50, opacity: 0, scale: 0.9 }}
                          animate={{ y: 0, opacity: 1, scale: 1 }}
                          exit={{ y: -20, opacity: 0, scale: 0.9 }}
                          className="bg-gray-900/90 backdrop-blur-md border border-white/20 p-4 rounded-2xl shadow-2xl flex items-center gap-4 pointer-events-auto max-w-sm w-full"
                        >
                          <div className={`p-2 rounded-full ${n.type === 'win' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                            {n.type === 'win' ? <Check size={20} /> : <X size={20} />}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-bold text-white text-sm">{n.title}</h4>
                            <p className="text-xs text-gray-400">{n.message}</p>
                          </div>
                          <button onClick={() => setNotifications(prev => prev.filter(item => item.id !== n.id))} className="text-gray-500 hover:text-white">
                            <X size={16} />
                          </button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>

                  <div className="w-full max-w-xl h-[600px] relative">
                    <CardStack
                      markets={markets}
                      onSwipe={handleSwipe}
                      superLikeHistory={superLikeHistory}
                      t={t}
                      userVotes={userVotes}
                      onFinished={handleStackFinished}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        );
      case 'leaderboard':
        return <Leaderboard userPoints={points} t={t} userId={auth.currentUser?.uid} />;
      case 'leagues':
        return <Leagues userProfile={{ ...userProfile, points }} t={t} />;
      case 'profile':
        return <Profile userProfile={userProfile} onUpdateProfile={setUserProfile} t={t} />;
      case 'properties':
        return <Properties userProfile={userProfile} language={language} setLanguage={setLanguage} t={t} />;
      case 'performance':
        return <Performance points={points} t={t} history={userVotes} />;
      case 'portfolio':
        return <Portfolio votes={userVotes} onUpdateVotes={setUserVotes} t={t} />;
      default:
        return <CardStack markets={markets} onSwipe={handleSwipe} superLikeHistory={superLikeHistory} t={t} />;
    }
  };

  const handleResetApp = async () => {
    if (confirm("Reset ALL data (Points & History)?")) {
      setLoading(true);

      // Stop syncing immediately
      setUserVotes([]);
      setPoints(0);
      setSuperLikeHistory([]); // Explicitly clear limit history

      try {
        // 1. Clear Cloud Data (Hard Reset)
        if (auth.currentUser) {
          await userService.resetUserData(auth.currentUser.uid);
        }

        // 2. Clear Local Storage (ALL of it to be safe)
        localStorage.clear();
        // EXCEPT: Maybe we want to keep the avatar if it's not part of "game data"?
        // The user asked for "Reset Demo", implies full wipe.
        // We will stick to localStorage.clear() which wipes everything for this origin.

        // 3. Small delay to ensure cloud propagation
        await new Promise(resolve => setTimeout(resolve, 500));

        // 4. Reload
        window.location.reload();

      } catch (e) {
        console.error("Reset failed, forcing reload:", e);
        // Ensure local is cleared even if cloud fails
        localStorage.clear();
        window.location.reload();
      }
    }
  };

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden font-sans selection:bg-cyan-500 selection:text-black relative">
      {/* Global Ambient Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[60%] bg-blue-900/10 rounded-full blur-[150px] animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[50%] bg-cyan-900/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <Sidebar
        currentView={view}
        setView={setView}
        onLogout={handleLogout}
        userProfile={userProfile}
        selectedProvider={selectedProvider}
        onSelectProvider={setSelectedProvider}
        points={points}
        t={t}
        onReset={handleResetApp}
      />

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 w-full z-50 p-4 flex justify-between items-center glass-panel border-b border-white/10 backdrop-blur-xl">
        <div className="font-bold text-white tracking-wider">SWIPE</div>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-white p-1">
          {mobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-black/95 backdrop-blur-xl pt-20 px-6">
          <Sidebar
            currentView={view}
            setView={(v) => { setView(v); setMobileMenuOpen(false); }}
            onLogout={handleLogout}
            userProfile={userProfile}
            selectedProvider={selectedProvider}
            onSelectProvider={setSelectedProvider}
            points={points}
            t={t}
            onReset={handleResetApp}
          />
        </div>
      )}

      <main className="md:ml-64 h-screen relative z-10 bg-transparent flex flex-col">
        {/* Header removed as requested */}
        {view === 'markets' && <div className="w-full flex justify-center"></div>}

        <div className={`w-full h-full flex flex-col ${view === 'markets' ? 'items-center justify-center overflow-hidden' : 'items-center justify-start overflow-y-auto'}`}>
          {renderView()}
        </div>
      </main>
    </div>
  );
}

export default App;
