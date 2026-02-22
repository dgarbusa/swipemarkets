import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Bot, TrendingUp, Activity, BarChart3, MessageSquare } from 'lucide-react';
import { aiService } from '../services/aiService';

export default function MarketAnalysis({ market, onClose, t }) {
    const [loading, setLoading] = useState(true);
    const [analysis, setAnalysis] = useState(null);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const messagesEndRef = useRef(null);

    useEffect(() => {
        loadAnalysis();
    }, [market]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const loadAnalysis = async () => {
        setLoading(true);
        try {
            const result = await aiService.getAnalysis(market);
            setAnalysis(result);
            setMessages(result.initialMessages);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleSend = async (e) => {
        e.preventDefault();
        if (!input.trim()) return;

        const userMsg = { sender: 'user', text: input };
        setMessages(prev => [...prev, userMsg]);
        setInput('');

        // Bot typing simulation could go here

        const botResponse = await aiService.chat(input, { market });
        setMessages(prev => [...prev, botResponse]);
    };

    return (
        <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-0 z-50 flex flex-col bg-gray-900 border-t border-white/10 shadow-2xl md:max-w-md md:mx-auto md:bottom-0 md:h-[80vh] md:rounded-t-3xl"
        >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/5 bg-black/20 backdrop-blur-md rounded-t-3xl">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-cyan-500/20 flex items-center justify-center text-2xl border border-cyan-500/30">
                        {loading ? '🤖' : analysis?.persona.avatar}
                    </div>
                    <div>
                        <h3 className="font-bold text-white leading-tight">
                            {loading ? t('ai.title') : analysis?.persona.name}
                        </h3>
                        <p className="text-xs text-cyan-400 font-mono">
                            {loading ? t('ai.initializing') : analysis?.persona.role}
                        </p>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition-colors">
                    <X size={20} className="text-gray-400" />
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-gradient-to-b from-gray-900 to-black">
                {loading ? (
                    <div className="flex flex-col items-center justify-center h-40 gap-4">
                        <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-gray-500 text-sm animate-pulse">{t('ai.analyzing')}</p>
                    </div>
                ) : (
                    <>
                        {/* Summary Card */}
                        <div className="bg-gray-800/50 border border-white/10 rounded-2xl p-4 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl -mr-10 -mt-10"></div>

                            <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                <Activity size={14} /> {t('ai.analysis')}
                            </h4>
                            <p className="text-white text-sm leading-relaxed mb-4">
                                {analysis.summary}
                            </p>

                            {/* Stats Grid */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-black/30 rounded-xl p-3 border border-white/5">
                                    <div className="text-xs text-gray-500 mb-1">{t('ai.sentiment')}</div>
                                    <div className="flex items-center gap-2">
                                        <div className="h-1.5 flex-1 bg-gray-700 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${analysis.stats.sentiment > 50 ? 'bg-green-500' : 'bg-red-500'}`}
                                                style={{ width: `${analysis.stats.sentiment}%` }}
                                            />
                                        </div>
                                        <span className={`text-xs font-bold ${analysis.stats.sentiment > 50 ? 'text-green-400' : 'text-red-400'}`}>
                                            {analysis.stats.sentiment}%
                                        </span>
                                    </div>
                                </div>
                                <div className="bg-black/30 rounded-xl p-3 border border-white/5">
                                    <div className="text-xs text-gray-500 mb-1">{t('ai.volatility')}</div>
                                    <div className="flex items-center gap-2">
                                        <TrendingUp size={14} className="text-orange-400" />
                                        <span className="text-sm font-bold text-white">{analysis.stats.volatility}/100</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Chat Interface */}
                        <div className="space-y-4 pb-20">
                            <div className="flex items-center gap-2 text-gray-500 text-xs uppercase font-bold tracking-widest px-2">
                                <MessageSquare size={12} /> {t('ai.liveChat')}
                            </div>

                            {messages.map((msg, idx) => (
                                <motion.div
                                    key={idx}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${msg.sender === 'user'
                                        ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-tr-none'
                                        : 'bg-gray-800 text-gray-200 border border-gray-700 rounded-tl-none'
                                        }`}>
                                        {msg.text}
                                    </div>
                                </motion.div>
                            ))}
                            <div ref={messagesEndRef} />
                        </div>
                    </>
                )}
            </div>

            {/* Input Area */}
            <div className="p-4 bg-gray-900 border-t border-white/10 pb-8 md:pb-4">
                <form onSubmit={handleSend} className="relative">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={t('ai.placeholder')}
                        className="w-full bg-black/50 border border-gray-700 rounded-full pl-5 pr-12 py-3.5 text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/50 transition-all"
                    />
                    <button
                        type="submit"
                        disabled={!input.trim()}
                        className="absolute right-2 top-1.5 p-2 bg-cyan-500 text-white rounded-full hover:bg-cyan-400 disabled:opacity-50 disabled:bg-gray-700 transition-all"
                    >
                        <Send size={16} />
                    </button>
                </form>
            </div>
        </motion.div>
    );
}
