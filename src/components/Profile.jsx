import { useState, useRef } from 'react';
import { Camera, Save, User } from 'lucide-react';
import { motion } from 'framer-motion';
import { auth } from '../services/firebase';
import { updateProfile } from 'firebase/auth';

export default function Profile({ userProfile, onUpdateProfile }) {
    const [name, setName] = useState(userProfile?.name || '');
    const [preview, setPreview] = useState(userProfile?.avatar || null);
    const [loading, setLoading] = useState(false);
    const fileInputRef = useRef(null);

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreview(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSave = async () => {
        if (!auth.currentUser) return;
        setLoading(true);
        try {
            // 1. Update Display Name in Firebase
            await updateProfile(auth.currentUser, {
                displayName: name,
                // We DON'T update photoURL here with the base64 string because it's too long.
            });

            // 2. Save Avatar locally linked to UID
            if (preview) {
                const key = `user_avatar_${auth.currentUser.uid}`;
                console.log(`Saving avatar to localStorage key: ${key}, size: ${preview.length}`);
                localStorage.setItem(key, preview);
            }

            // 3. Update App State
            onUpdateProfile({
                ...userProfile,
                name: name,
                avatar: preview
            });
            alert("Profile saved successfully!");
        } catch (error) {
            console.error("Error updating profile:", error);
            alert("Failed to save profile: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-2xl mx-auto p-6"
        >
            <h2 className="text-3xl font-bold text-white mb-8">Edit Profile</h2>

            <div className="glass-panel p-8 rounded-3xl border border-white/10 relative overflow-hidden">
                {/* Background Glow */}
                <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-900/10 rounded-full blur-[100px] pointer-events-none -translate-y-1/2 translate-x-1/2"></div>

                <div className="flex flex-col md:flex-row gap-8 items-center md:items-start relative z-10">

                    {/* Avatar Upload */}
                    <div className="relative group">
                        <div className="w-32 h-32 rounded-full overflow-hidden border-2 border-white/10 bg-black shadow-2xl group-hover:border-cyan-500/50 transition-colors">
                            {preview ? (
                                <img src={preview} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-gray-900 text-gray-600">
                                    <User size={48} />
                                </div>
                            )}
                        </div>
                        <button
                            onClick={() => fileInputRef.current.click()}
                            className="absolute bottom-0 right-0 p-2 bg-cyan-600 rounded-full text-white hover:bg-cyan-500 transition-colors shadow-lg border border-black"
                        >
                            <Camera size={16} />
                        </button>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleImageChange}
                            className="hidden"
                            accept="image/*"
                        />
                    </div>

                    {/* Form Fields */}
                    <div className="flex-1 w-full space-y-6">
                        <div>
                            <label className="block text-xs font-mono text-gray-500 uppercase tracking-widest mb-2">Display Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-500/50 transition-colors"
                                placeholder="Enter your username"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-mono text-gray-500 uppercase tracking-widest mb-2">Email</label>
                            <input
                                type="email"
                                value="user@example.com"
                                disabled
                                className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-3 text-gray-500 cursor-not-allowed"
                            />
                        </div>

                        <div className="pt-4">
                            <button
                                onClick={handleSave}
                                className="flex items-center gap-2 px-6 py-3 bg-white text-black font-bold rounded-xl hover:bg-gray-200 transition-colors"
                            >
                                <Save size={18} />
                                <span>{loading ? 'Saving...' : 'Save Changes'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}
