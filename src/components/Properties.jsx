import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Globe, Flag, Shield, Key, Bell, Trash2, ChevronRight, Check } from 'lucide-react';
import { auth } from '../services/firebase';
import { sendPasswordResetEmail, deleteUser } from 'firebase/auth';

const LANGUAGES = [
    { code: 'en', label: 'English (US)', flag: '🇺🇸', short: 'EN' },
    { code: 'de', label: 'Deutsch (DE)', flag: '🇩🇪', short: 'DE' },
    { code: 'es', label: 'Español (ES)', flag: '🇪🇸', short: 'ES' },
    { code: 'fr', label: 'Français (FR)', flag: '🇫🇷', short: 'FR' },
    { code: 'jp', label: '日本語 (JP)', flag: '🇯🇵', short: 'JP' },
    { code: 'cn', label: '中文 (CN)', flag: '🇨🇳', short: 'CN' },
    { code: 'pt', label: 'Português (BR)', flag: '🇧🇷', short: 'PT' },
    { code: 'ru', label: 'Русский (RU)', flag: '🇷🇺', short: 'RU' },
    { code: 'it', label: 'Italiano (IT)', flag: '🇮🇹', short: 'IT' },
    { code: 'kr', label: '한국어 (KR)', flag: '🇰🇷', short: 'KR' },
    { code: 'tr', label: 'Türkçe (TR)', flag: '🇹🇷', short: 'TR' },
    { code: 'hi', label: 'हिन्दी (IN)', flag: '🇮🇳', short: 'HI' }
];

export default function Properties({ userProfile, language, setLanguage, t }) {
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showLanguageModal, setShowLanguageModal] = useState(false);
    const [region, setRegion] = useState(t('properties.global'));
    const [notification, setNotification] = useState(null); // { message: '', type: 'success' | 'error' }

    const showNotification = (message, type = 'success') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 4000);
    };

    useEffect(() => {
        const fetchLocation = async () => {
            try {
                // Try primary API
                const response = await fetch('https://ipapi.co/json/');
                if (!response.ok) throw new Error('Primary API failed');
                const data = await response.json();
                if (data.country_name) {
                    setRegion(data.country_name);
                    return;
                }
            } catch (error) {
                console.warn("Primary geo-IP failed, trying backup...", error);

                try {
                    // Backup API (ipwhois.app supports HTTPS)
                    const response = await fetch('https://ipwhois.app/json/');
                    const data = await response.json();
                    if (data.country) {
                        setRegion(data.country);
                    }
                } catch (backupError) {
                    console.error("All geo-IP services failed:", backupError);
                    setRegion(t('properties.global') + " (Unknown)");
                }
            }
        };

        fetchLocation();
    }, [t]);

    const handlePasswordReset = async () => {
        if (auth.currentUser && auth.currentUser.email) {
            try {
                await sendPasswordResetEmail(auth, auth.currentUser.email);
                showNotification(`Reset link sent to ${auth.currentUser.email}`, 'success');
            } catch (error) {
                console.error("Error sending reset email:", error);
                showNotification("Error sending email. Try again.", 'error');
            }
        } else {
            showNotification("Please sign in with email first.", 'error');
        }
    };

    const handleDeleteAccount = async () => {
        if (auth.currentUser) {
            try {
                await deleteUser(auth.currentUser);
                // Auth state listener in App.jsx will handle redirect
            } catch (error) {
                console.error("Error deleting account:", error);
                showNotification("Failed to delete. Re-login required.", 'error');
            }
        }
    };

    const currentLang = LANGUAGES.find(l => l.code === language) || LANGUAGES[0];

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full max-w-2xl mx-auto p-6 pb-24"
        >
            <h2 className="text-3xl font-bold text-white mb-2">{t('properties.title')}</h2>
            <p className="text-gray-400 mb-8">{t('properties.subtitle')}</p>

            {/* Profile Card */}
            <div className="glass-panel p-6 rounded-3xl border border-white/10 relative overflow-hidden mb-8 flex items-center gap-6">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-gray-800 to-black border border-white/20 flex items-center justify-center overflow-hidden shrink-0">
                    {userProfile?.avatar ? (
                        <img src={userProfile.avatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                        <User size={32} className="text-gray-500" />
                    )}
                </div>
                <div>
                    <h3 className="text-xl font-bold text-white">{userProfile?.name || t('properties.guest')}</h3>
                    <p className="text-sm text-gray-400">{auth.currentUser?.email || t('properties.notVerified')}</p>
                </div>
            </div>

            <div className="space-y-6">

                {/* Security Section */}
                <section>
                    <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3 ml-1">{t('properties.security')}</h3>
                    <div className="glass-panel rounded-2xl overflow-hidden border border-white/5">

                        {/* 2FA Toggle */}
                        <div className="p-4 border-b border-white/5 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                                    <Shield size={20} />
                                </div>
                                <div>
                                    <div className="font-bold text-white">{t('properties.twoFactor')}</div>
                                    <div className="text-xs text-gray-500">{t('properties.secureAccount')}</div>
                                </div>
                            </div>
                            <button
                                onClick={() => setTwoFactorEnabled(!twoFactorEnabled)}
                                className={`w-12 h-6 rounded-full p-1 transition-colors ${twoFactorEnabled ? 'bg-green-500' : 'bg-gray-700'}`}
                            >
                                <div className={`w-4 h-4 rounded-full bg-white transition-transform ${twoFactorEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                            </button>
                        </div>

                        {/* Password Reset */}
                        <button onClick={handlePasswordReset} className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition text-left">
                            <div className="flex items-center gap-4">
                                <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400">
                                    <Key size={20} />
                                </div>
                                <div>
                                    <div className="font-bold text-white">{t('properties.changePassword')}</div>
                                    <div className="text-xs text-gray-500">{t('properties.resetEmail')}</div>
                                </div>
                            </div>
                            <ChevronRight size={18} className="text-gray-600" />
                        </button>
                    </div>
                </section>

                {/* Preferences Section */}
                <section>
                    <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3 ml-1">{t('properties.preferences')}</h3>
                    <div className="glass-panel rounded-2xl overflow-hidden border border-white/5">

                        {/* Notifications */}
                        <div className="p-4 border-b border-white/5 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-2 bg-yellow-500/20 rounded-lg text-yellow-400">
                                    <Bell size={20} />
                                </div>
                                <div>
                                    <div className="font-bold text-white">{t('properties.notifications')}</div>
                                    <div className="text-xs text-gray-500">{t('properties.updates')}</div>
                                </div>
                            </div>
                            <button
                                onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                                className={`w-12 h-6 rounded-full p-1 transition-colors ${notificationsEnabled ? 'bg-cyan-500' : 'bg-gray-700'}`}
                            >
                                <div className={`w-4 h-4 rounded-full bg-white transition-transform ${notificationsEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                            </button>
                        </div>

                        {/* Region */}
                        <div className="p-4 border-b border-white/5 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-2 bg-gray-700/50 rounded-lg text-gray-400">
                                    <Globe size={20} />
                                </div>
                                <div>
                                    <div className="font-bold text-white">{t('properties.region')}</div>
                                    <div className="text-xs text-gray-500">{region}</div>
                                </div>
                            </div>
                        </div>

                        {/* Language */}
                        <button
                            onClick={() => setShowLanguageModal(true)}
                            className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition text-left"
                        >
                            <div className="flex items-center gap-4">
                                <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                                    <Flag size={20} />
                                </div>
                                <div>
                                    <div className="font-bold text-white">{t('properties.language')}</div>
                                    <div className="text-xs text-gray-500">{currentLang.label}</div>
                                </div>
                            </div>
                            <div className="px-3 py-1 bg-white/10 rounded-lg text-xs font-mono text-cyan-400">
                                {currentLang.short}
                            </div>
                        </button>
                    </div>
                </section>

                {/* AI Settings Section */}
                <section>
                    <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3 ml-1">{t('properties.aiSettings') || 'AI Settings'}</h3>
                    <div className="glass-panel rounded-2xl overflow-hidden border border-white/5">
                        <div className="p-4 border-b border-white/5">
                            <div className="flex items-center gap-4 mb-3">
                                <div className="p-2 bg-gradient-to-br from-cyan-500/20 to-blue-500/20 rounded-lg text-cyan-400">
                                    <Globe size={20} />
                                </div>
                                <div>
                                    <div className="font-bold text-white">Gemini API Key</div>
                                    <div className="text-xs text-gray-500">{t('properties.apiKeyDesc') || 'Required for real AI chat'}</div>
                                </div>
                            </div>
                            <input
                                type="password"
                                placeholder="Paste your API Key here (starts with AIza...)"
                                className="w-full bg-black/50 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/50 transition-all font-mono text-sm"
                                onChange={(e) => {
                                    localStorage.setItem('swipemarkets_gemini_key', e.target.value);
                                    showNotification('API Key saved', 'success');
                                }}
                                defaultValue={localStorage.getItem('swipemarkets_gemini_key') || ''}
                            />
                            <div className="mt-2 text-[10px] text-gray-500">
                                Get a free key at <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-cyan-500 hover:underline">Google AI Studio</a>. Stored locally on your device.
                            </div>
                        </div>

                        {/* OpenAI Settings */}
                        <div className="p-4 border-b border-white/5">
                            <div className="flex items-center gap-4 mb-3">
                                <div className="p-2 bg-gradient-to-br from-green-500/20 to-teal-500/20 rounded-lg text-green-400">
                                    <Globe size={20} />
                                </div>
                                <div>
                                    <div className="font-bold text-white">OpenAI API Key (ChatGPT)</div>
                                    <div className="text-xs text-gray-500">Optional: Use ChatGPT instead of Gemini</div>
                                </div>
                            </div>
                            <input
                                type="password"
                                placeholder="sk-..."
                                className="w-full bg-black/50 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500/50 transition-all font-mono text-sm"
                                onChange={(e) => {
                                    localStorage.setItem('swipemarkets_openai_key', e.target.value);
                                    showNotification('OpenAI Key saved', 'success');
                                }}
                                defaultValue={localStorage.getItem('swipemarkets_openai_key') || ''}
                            />
                            <div className="mt-2 text-[10px] text-gray-500">
                                Get your API Key at <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-green-500 hover:underline">platform.openai.com</a>.
                            </div>

                            {/* Provider Selection */}
                            <div className="mt-4 flex items-center justify-between">
                                <span className="text-sm text-gray-400">Active Provider:</span>
                                <div className="flex bg-black/40 rounded-lg p-1 border border-white/10">
                                    <button
                                        onClick={() => {
                                            localStorage.setItem('swipemarkets_ai_provider', 'gemini');
                                            showNotification('Switched to Gemini', 'success');
                                            // Force re-render not needed if we read from localstorage in service, 
                                            // but UI might need state. For now just save.
                                            window.location.reload(); // Simple reload to apply
                                        }}
                                        className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${(!localStorage.getItem('swipemarkets_ai_provider') || localStorage.getItem('swipemarkets_ai_provider') === 'gemini') ? 'bg-cyan-600 text-white' : 'text-gray-500 hover:text-white'}`}
                                    >
                                        Gemini
                                    </button>
                                    <button
                                        onClick={() => {
                                            localStorage.setItem('swipemarkets_ai_provider', 'openai');
                                            showNotification('Switched to OpenAI', 'success');
                                            window.location.reload();
                                        }}
                                        className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${localStorage.getItem('swipemarkets_ai_provider') === 'openai' ? 'bg-green-600 text-white' : 'text-gray-500 hover:text-white'}`}
                                    >
                                        ChatGPT
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Account Actions */}
                <section>
                    <div className="glass-panel rounded-2xl overflow-hidden border border-red-900/30">
                        <button onClick={() => setShowDeleteConfirm(true)} className="w-full p-4 flex items-center gap-4 hover:bg-red-900/10 transition text-left group">
                            <div className="p-2 bg-red-500/10 rounded-lg text-red-500 group-hover:bg-red-500 group-hover:text-white transition-colors">
                                <Trash2 size={20} />
                            </div>
                            <div>
                                <div className="font-bold text-red-500">{t('properties.deleteAccount')}</div>
                                <div className="text-xs text-red-400/60">{t('properties.deleteWarning')}</div>
                            </div>
                        </button>
                    </div>
                </section>

                {/* Legal Links */}
                <div className="flex justify-center gap-6 pt-8 pb-4">
                    <button className="text-xs text-gray-600 hover:text-white transition">{t('properties.impressum')}</button>
                    <button className="text-xs text-gray-600 hover:text-white transition">{t('properties.privacy')}</button>
                    <button className="text-xs text-gray-600 hover:text-white transition">{t('properties.terms')}</button>
                </div>
                <div className="text-center text-[10px] text-gray-700 font-mono">
                    v1.0.4 • Build 2024.10
                </div>

            </div >

            {/* Language Selection Modal */}
            < AnimatePresence >
                {showLanguageModal && (
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-6"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                            className="bg-gray-900 border border-white/10 w-full max-w-sm rounded-3xl p-6 shadow-2xl relative max-h-[80vh] overflow-y-auto"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-2xl font-black text-white">{t('properties.language')}</h3>
                                <button onClick={() => setShowLanguageModal(false)} className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition">
                                    <ChevronRight className="rotate-90" size={20} />
                                </button>
                            </div>

                            <div className="space-y-2">
                                {LANGUAGES.map((lang) => (
                                    <button
                                        key={lang.code}
                                        onClick={() => {
                                            setLanguage(lang.code);
                                            setShowLanguageModal(false);
                                        }}
                                        className={`w-full p-4 rounded-xl flex items-center justify-between transition-all ${language === lang.code ? 'bg-cyan-900/40 border border-cyan-500/50' : 'bg-white/5 border border-white/5 hover:bg-white/10'}`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <span className="text-2xl">{lang.flag}</span>
                                            <span className={`font-bold ${language === lang.code ? 'text-cyan-400' : 'text-white'}`}>{lang.label}</span>
                                        </div>
                                        {language === lang.code && <Check size={20} className="text-cyan-400" />}
                                    </button>
                                ))}
                            </div>
                        </motion.div>
                    </motion.div>
                )
                }
            </AnimatePresence >

            {/* Delete Confirmation Modal */}
            < AnimatePresence >
                {showDeleteConfirm && (
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-6"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                            className="bg-gray-900 border border-red-500/30 w-full max-w-sm rounded-3xl p-6 shadow-2xl relative"
                        >
                            <h3 className="text-2xl font-black text-white mb-2">{t('properties.confirmDeleteTitle')}</h3>
                            <p className="text-gray-400 text-sm mb-6">
                                {t('properties.confirmDeleteText')}
                            </p>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowDeleteConfirm(false)}
                                    className="flex-1 py-3 rounded-xl font-bold bg-white/5 hover:bg-white/10 text-white transition"
                                >
                                    {t('properties.cancel')}
                                </button>
                                <button
                                    onClick={handleDeleteAccount}
                                    className="flex-1 py-3 rounded-xl font-bold bg-red-600 hover:bg-red-500 text-white transition shadow-lg shadow-red-500/20"
                                >
                                    {t('properties.delete')}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence >
            {/* Notification Toast */}
            < AnimatePresence >
                {notification && (
                    <motion.div
                        initial={{ opacity: 0, y: 50, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.9 }}
                        className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[110]"
                    >
                        <div className={`px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border backdrop-blur-xl ${notification.type === 'error'
                            ? 'bg-red-900/80 border-red-500/50 text-red-100'
                            : 'bg-gray-900/90 border-green-500/50 text-green-100'
                            }`}>
                            {notification.type === 'error' ? (
                                <div className="p-1 bg-red-500 rounded-full"><Shield size={12} className="text-white" /></div>
                            ) : (
                                <div className="p-1 bg-green-500 rounded-full"><Check size={12} className="text-white" /></div>
                            )}
                            <span className="font-medium text-sm">{notification.message}</span>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence >
        </motion.div >
    );
}
