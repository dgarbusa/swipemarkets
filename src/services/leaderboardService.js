import { db } from './firebase';
import { collection, getDocs, query, orderBy, limit } from "firebase/firestore";

// Bot Names Generator
const BOT_NAMES = [
    "CryptoKing", "SatoshiFan", "DegenDave", "HodlGang", "MoonBoy",
    "AlphaSeeker", "BearWhale", "BullMarket", "TraderJoe", "DiamondHands",
    "ElonMuskrat", "VitalikStan", "PumpItUp", "RektCity", "YoloTrader"
];

// Simple in-memory cache
let leaderboardCache = {
    data: null,
    timestamp: 0
};
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const leaderboardService = {
    getGlobalRankings: async (currentUserId, currentUserPoints = 0, forceRefresh = false) => {
        // Check Cache Validity
        const now = Date.now();
        if (!forceRefresh && leaderboardCache.data && (now - leaderboardCache.timestamp < CACHE_DURATION)) {
            // Clone cache to avoid mutating original for other calls (if needed, though here we want fresh calculation)
            let players = [...leaderboardCache.data];

            const userIndex = players.findIndex(p => p.id === currentUserId);
            const safePoints = Number(currentUserPoints) || 0;

            if (userIndex !== -1) {
                // Update existing user in list
                players[userIndex] = {
                    ...players[userIndex],
                    points: safePoints,
                    isUser: true, // Ensure marked as user
                    name: "You" // Force name to "You" for current user view
                };
            } else if (currentUserId) {
                // User not in cache? Add them!
                players.push({
                    id: currentUserId,
                    name: "You",
                    points: safePoints,
                    isBot: false,
                    isUser: true,
                    avatar: null
                });
            }

            // Re-sort and Re-rank
            return players
                .sort((a, b) => b.points - a.points)
                .map((p, i) => ({ ...p, rank: i + 1 }));
        }

        let allPlayers = [];

        // Ensure points are a number (sanitize inputs)
        const safeUserPoints = (!currentUserPoints || isNaN(currentUserPoints)) ? 0 : Number(currentUserPoints);
        let userFoundInList = false;

        // 1. Fetch Real Users from Firestore
        try {
            const usersRef = collection(db, "users");
            const q = query(usersRef, orderBy("points", "desc"), limit(50));
            const querySnapshot = await getDocs(q);

            querySnapshot.forEach((doc) => {
                const data = doc.data();
                const isMe = doc.id === currentUserId;
                if (isMe) userFoundInList = true;

                allPlayers.push({
                    id: doc.id,
                    name: data.username || "Anonymous",
                    points: data.points || 0,
                    avatar: data.avatar || null,
                    isBot: false,
                    isUser: isMe
                });
            });
        } catch (error) {
            console.error("Error fetching real leaderboard:", error);
            // We continue to bot generation even if fetch fails
        }

        // Force add current user if not in list (or if fetch failed)
        // This ensures the user ALWAYS sees themselves
        if (!userFoundInList && currentUserId) {
            allPlayers.push({
                id: currentUserId,
                name: "You",
                points: safeUserPoints,
                isBot: false,
                isUser: true
            });
        }

        // 2. Generate Bots (Visual Filler)
        // Logic: Generate bots around the user's score to make it competitive
        // + some top tier whales
        const numBots = 20;

        for (let i = 0; i < numBots; i++) {
            const isWhale = Math.random() < 0.1; // 10% chance of super high score
            const basePoints = isWhale ? safeUserPoints + 5000 : safeUserPoints;
            const variation = (Math.random() - 0.5) * 2000; // +/- 1000 points

            allPlayers.push({
                id: `bot_${i}`,
                name: BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)] + `_${Math.floor(Math.random() * 99)}`,
                points: Math.max(0, Math.round(basePoints + variation)),
                avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=bot_${i}`,
                isBot: true,
                isUser: false
            });
        }

        // 3. Sort & Rank
        allPlayers.sort((a, b) => b.points - a.points);

        // Assign Ranks
        const rankedList = allPlayers.map((p, index) => ({
            ...p,
            rank: index + 1
        }));

        // Update Cache
        leaderboardCache = {
            data: rankedList,
            timestamp: now
        };

        return rankedList;
    }
};
