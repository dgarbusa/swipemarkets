import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail } from 'lucide-react';
import { auth, googleProvider, twitterProvider, facebookProvider, db } from '../services/firebase';
import { signInWithPopup, RecaptchaVerifier, signInWithPhoneNumber, updateProfile, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { checkUsernameAvailability } from '../services/authService';
import { Phone, ArrowRight, Check, X as XIcon, Lock, User, Instagram } from 'lucide-react'; // Renamed X to XIcon to avoid conflict

export default function Login({ onLogin }) {
    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState('quick'); // 'quick' (Google) or 'custom' (Phone/User)

    // Custom Auth State
    const [isSignUp, setIsSignUp] = useState(false); // Toggle between Sign In / Sign Up
    const [formData, setFormData] = useState({ username: '', email: '', password: '' });
    const [usernameStatus, setUsernameStatus] = useState(null); // 'checking', 'available', 'taken'

    const handleSocialLogin = async (provider) => {
        setLoading(true);
        try {
            await signInWithPopup(auth, provider);
            // App.jsx handles auth state
        } catch (error) {
            console.error("Login failed:", error);
            // Fallback for popup closed or error
            if (error.code !== 'auth/popup-closed-by-user') {
                alert(`Login failed: ${error.message}`);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleUsernameChange = async (e) => {
        const val = e.target.value;
        setFormData({ ...formData, username: val });
        if (val.length < 3) {
            setUsernameStatus(null);
            return;
        }
        setUsernameStatus('checking');

        // Debounce would be better here, but simple delay for now
        setTimeout(async () => {
            const result = await checkUsernameAvailability(val);
            setUsernameStatus(result.available ? 'available' : 'taken');
        }, 500);
    };

    const handleEmailAuth = async () => {
        setLoading(true);
        try {
            if (isSignUp) {
                // SIGN UP FLOW
                if (usernameStatus !== 'available') throw new Error("Please choose a valid unique username.");

                // 1. Create User
                const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
                const user = userCredential.user;

                // 2. Update Profile
                await updateProfile(user, { displayName: formData.username });

                // 3. Save Username Reserved
                await setDoc(doc(db, "usernames", user.uid), {
                    username: formData.username.toLowerCase(),
                    uid: user.uid,
                    createdAt: Date.now()
                });
            } else {
                // SIGN IN FLOW
                await signInWithEmailAndPassword(auth, formData.email, formData.password);
            }
            // App.jsx detects auth change
        } catch (error) {
            console.error("Auth Error:", error);
            alert(`Authentication failed: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = async () => {
        if (!formData.email) return alert("Please enter your email first.");
        try {
            await sendPasswordResetEmail(auth, formData.email);
            alert("Password reset email sent!");
        } catch (error) {
            alert("Error sending email: " + error.message);
        }
    };

    return (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
            {/* Background Decor */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-900/10 rounded-full blur-[120px] pointer-events-none animate-pulse"></div>
            <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-purple-900/10 rounded-full blur-[100px] pointer-events-none"></div>

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-md glass-panel p-8 rounded-3xl border border-white/10 shadow-2xl relative z-10 bg-gray-900/50 backdrop-blur-xl"
            >
                <div className="text-center mb-8">
                    <img src="/sm-logo.svg" alt="SwipeMarkets" className="w-24 h-24 mx-auto mb-6 hover:scale-105 hover:rotate-3 transition-transform duration-300 drop-shadow-[0_0_15px_rgba(6,182,212,0.3)]" />
                    <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400 tracking-tight mb-2">
                        SwipeMarkets
                    </h1>
                    <p className="text-gray-400 text-lg">Predict. Compete. Win.</p>
                </div>

                {/* Mode Switcher */}
                <div className="relative flex p-1 bg-black/40 rounded-2xl border border-white/5 mb-8">
                    <motion.div
                        layoutId="activeTab"
                        className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] bg-gray-800 rounded-xl shadow-lg z-0"
                        initial={false}
                        animate={{
                            x: mode === 'quick' ? 0 : '100%',
                            backgroundColor: mode === 'quick' ? 'rgba(30, 64, 175, 0.5)' : 'rgba(107, 33, 168, 0.5)'
                        }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                    <button
                        onClick={() => setMode('quick')}
                        className={`flex-1 py-3 rounded-xl text-sm font-bold relative z-10 transition-colors ${mode === 'quick' ? 'text-white' : 'text-gray-400 hover:text-white'}`}
                    >
                        Google Login
                    </button>
                    <button
                        onClick={() => setMode('custom')}
                        className={`flex-1 py-3 rounded-xl text-sm font-bold relative z-10 transition-colors ${mode === 'custom' ? 'text-white' : 'text-gray-400 hover:text-white'}`}
                    >
                        Private Account
                    </button>
                </div>

                <AnimatePresence mode="wait">
                    {mode === 'quick' ? (
                        <motion.div
                            key="quick"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="space-y-6"
                        >


                            <div className="space-y-4">
                                {/* Google - Primary Option */}
                                <button
                                    onClick={() => handleSocialLogin(googleProvider)}
                                    disabled={loading}
                                    className="w-full bg-white text-black font-bold py-4 rounded-2xl shadow-[0_4px_20px_rgba(255,255,255,0.1)] hover:bg-gray-200 hover:scale-[1.02] hover:shadow-[0_4px_25px_rgba(255,255,255,0.2)] transition-all flex items-center justify-center gap-3 active:scale-95 group"
                                >
                                    {loading ? (
                                        <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-6 h-6 group-hover:scale-110 transition-transform" />
                                            <span className="text-lg">Continue with Google</span>
                                        </>
                                    )}
                                </button>

                                {/* Divider */}
                                <div className="relative flex items-center py-2">
                                    <div className="flex-grow border-t border-white/10"></div>
                                    <span className="flex-shrink-0 mx-4 text-gray-500 text-xs uppercase tracking-wider">or social</span>
                                    <div className="flex-grow border-t border-white/10"></div>
                                </div>

                                {/* Secondary Options Grid */}
                                <div className="grid grid-cols-2 gap-4">
                                    {/* X (Twitter) */}
                                    <button
                                        onClick={() => handleSocialLogin(twitterProvider)}
                                        disabled={loading}
                                        className="bg-black/40 border border-white/10 hover:bg-black/60 hover:border-white/30 text-white font-semibold py-4 rounded-2xl transition-all flex items-center justify-center gap-2 active:scale-95 group"
                                    >
                                        <svg className="w-5 h-5 fill-current group-hover:scale-110 transition-transform" viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path></svg>
                                        <span>X / Twitter</span>
                                    </button>

                                    {/* Instagram */}
                                    <button
                                        onClick={() => handleSocialLogin(facebookProvider)}
                                        disabled={loading}
                                        className="bg-gradient-to-br from-purple-900/40 to-pink-900/40 border border-white/10 hover:border-pink-500/30 text-white font-semibold py-4 rounded-2xl transition-all flex items-center justify-center gap-2 active:scale-95 group"
                                    >
                                        <Instagram size={20} className="group-hover:scale-110 transition-transform text-pink-400" />
                                        <span>Instagram</span>
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="custom"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="space-y-5"
                        >
                            <div className="space-y-4">
                                {/* Toggle Sign In / Sign Up */}
                                <div className="flex justify-center mb-4">
                                    <button
                                        onClick={() => setIsSignUp(!isSignUp)}
                                        className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
                                    >
                                        {isSignUp ? "Already have an account? Sign In" : "New here? Create Account"}
                                    </button>
                                </div>

                                {isSignUp && (
                                    /* Username Field - Only for Sign Up */
                                    <div className="group">
                                        <div className="relative">
                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 bg-gray-800/50 p-1.5 rounded-lg text-gray-400 group-focus-within:text-purple-400 transition-colors">
                                                <User size={18} />
                                            </div>
                                            <input
                                                type="text"
                                                placeholder="Choose a Username"
                                                value={formData.username}
                                                onChange={handleUsernameChange}
                                                className={`w-full bg-black/40 border ${usernameStatus === 'taken' ? 'border-red-500' : usernameStatus === 'available' ? 'border-green-500' : 'border-white/10'} rounded-2xl py-4 pl-14 pr-12 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-all shadow-inner`}
                                            />
                                            <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                                {usernameStatus === 'available' && <div className="bg-green-500/20 p-1 rounded-full"><Check className="text-green-500" size={16} /></div>}
                                                {usernameStatus === 'taken' && <div className="bg-red-500/20 p-1 rounded-full"><XIcon className="text-red-500" size={16} /></div>}
                                                {usernameStatus === 'checking' && <div className="w-4 h-4 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />}
                                            </div>
                                        </div>
                                        {usernameStatus === 'taken' && <p className="text-xs text-red-400 mt-1 pl-2">🚫 Username already taken</p>}
                                    </div>
                                )}

                                {/* Email */}
                                <div className="group">
                                    <div className="relative">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 bg-gray-800/50 p-1.5 rounded-lg text-gray-400 group-focus-within:text-purple-400 transition-colors">
                                            <Mail size={18} />
                                        </div>
                                        <input
                                            type="email"
                                            placeholder="Email Address"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            className="w-full bg-black/40 border border-white/10 rounded-2xl py-4 pl-14 pr-4 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-all shadow-inner"
                                        />
                                    </div>
                                </div>

                                {/* Password */}
                                <div className="group">
                                    <div className="relative">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 bg-gray-800/50 p-1.5 rounded-lg text-gray-400 group-focus-within:text-purple-400 transition-colors">
                                            <Lock size={18} />
                                        </div>
                                        <input
                                            type="password"
                                            placeholder="Password"
                                            value={formData.password}
                                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                            onKeyDown={(e) => e.key === 'Enter' && handleEmailAuth()} // Enter key support
                                            className="w-full bg-black/40 border border-white/10 rounded-2xl py-4 pl-14 pr-4 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-all shadow-inner"
                                        />
                                    </div>
                                    {!isSignUp && (
                                        <div className="text-right mt-1 px-2">
                                            <button
                                                onClick={handleForgotPassword}
                                                className="text-xs text-gray-500 hover:text-white transition-colors"
                                            >
                                                Forgot Password?
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <button
                                onClick={handleEmailAuth}
                                disabled={loading || (isSignUp && usernameStatus !== 'available') || !formData.email || !formData.password}
                                className="w-full bg-gradient-to-r from-purple-600 to-purple-800 hover:from-purple-500 hover:to-purple-700 text-white font-bold py-4 rounded-2xl shadow-[0_4px_20px_rgba(147,51,234,0.3)] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:grayscale mt-2"
                            >
                                {loading ? "Processing..." : (isSignUp ? "Create Account" : "Sign In")} <ArrowRight size={20} />
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
}
