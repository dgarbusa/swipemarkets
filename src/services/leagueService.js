
// Mock Data for "Public" Leagues or Demo purposes
const MOCK_LEAGUES = [
    {
        id: 'global-weekly',
        name: 'Global Weekly Cup',
        code: 'GLOBAL',
        duration: 'week',
        members: [
            { userId: 'cpu-1', name: 'AlphaWolf', score: 1250, avatar: '🐺' },
            { userId: 'cpu-2', name: 'DiamondHands', score: 980, avatar: '💎' },
            { userId: 'cpu-3', name: 'MoonShot', score: 850, avatar: '🚀' }
        ],
        endDate: Date.now() + 1000 * 60 * 60 * 24 * 3 // 3 days left
    }
];

const LEAGUES_STORAGE_KEY = 'swipemarkets_leagues';
const USER_LEAGUES_KEY = 'swipemarkets_user_leagues';

export const leagueService = {
    // Get all leagues the user is part of
    getUserLeagues: () => {
        try {
            const stored = localStorage.getItem(USER_LEAGUES_KEY);
            const userLeagueIds = stored ? JSON.parse(stored) : [];

            const allLeagues = leagueService.getAllLeagues();
            return allLeagues.filter(l => userLeagueIds.includes(l.id));
        } catch (e) {
            console.error("Error fetching user leagues:", e);
            return [];
        }
    },

    // Get all available leagues (Mock + Local)
    getAllLeagues: () => {
        try {
            const stored = localStorage.getItem(LEAGUES_STORAGE_KEY);
            const localLeagues = stored ? JSON.parse(stored) : [];
            return [...MOCK_LEAGUES, ...localLeagues];
        } catch (e) {
            return MOCK_LEAGUES;
        }
    },

    // Create a new league
    createLeague: (name, duration, userName = 'You') => {
        const newLeague = {
            id: `local-${Date.now()}`,
            name,
            code: Math.random().toString(36).substring(2, 6).toUpperCase(),
            duration,
            members: [
                { userId: 'current-user', name: userName, score: 0, avatar: '👤' } // Founder starts with 0
            ],
            endDate: Date.now() + (duration === 'week' ? 7 : duration === 'month' ? 30 : 365) * 24 * 60 * 60 * 1000,
            createdAt: Date.now()
        };

        // Save to "All Leagues"
        const stored = localStorage.getItem(LEAGUES_STORAGE_KEY);
        const localLeagues = stored ? JSON.parse(stored) : [];
        localLeagues.push(newLeague);
        localStorage.setItem(LEAGUES_STORAGE_KEY, JSON.stringify(localLeagues));

        // Add to User's Leagues
        leagueService.addToUserLeagues(newLeague.id);

        return newLeague;
    },

    // Join a league by code
    joinLeague: (code, userName = 'You') => {
        const all = leagueService.getAllLeagues();
        const league = all.find(l => l.code === code.toUpperCase());

        if (!league) return { success: false, error: 'invalid_code' };

        // Check if already member
        const userLeagues = leagueService.getUserLeagues();
        if (userLeagues.find(l => l.id === league.id)) {
            return { success: false, error: 'already_member' };
        }

        // Add user to league members (In a real app, this would update the backend)
        // Here we just simulate it by updating the local storage copy if it's a local league
        // For mock leagues, we can't easily "persist" changes to the constant, but we can simulate locally.

        // For simplicity in this demo: We just add it to the user's list. 
        // The "Members" list won't persist perfectly for MOCK leagues across reloads if we don't copy them to local storage.

        leagueService.addToUserLeagues(league.id);
        return { success: true, league };
    },

    addToUserLeagues: (leagueId) => {
        const stored = localStorage.getItem(USER_LEAGUES_KEY);
        const ids = stored ? JSON.parse(stored) : [];
        if (!ids.includes(leagueId)) {
            ids.push(leagueId);
            localStorage.setItem(USER_LEAGUES_KEY, JSON.stringify(ids));
        }
    },

    // Tier System Logic
    getTier: (points) => {
        if (points >= 50000) return { key: 'diamond', name: 'Diamond', color: 'text-cyan-400', bg: 'bg-cyan-500/20', icon: '💎', min: 50000 };
        if (points >= 10000) return { key: 'platinum', name: 'Platinum', color: 'text-indigo-400', bg: 'bg-indigo-500/20', icon: '⚛️', min: 10000 };
        if (points >= 2500) return { key: 'gold', name: 'Gold', color: 'text-yellow-400', bg: 'bg-yellow-500/20', icon: '👑', min: 2500 };
        if (points >= 500) return { key: 'silver', name: 'Silver', color: 'text-gray-300', bg: 'bg-gray-500/20', icon: '🥈', min: 500 };
        return { key: 'bronze', name: 'Bronze', color: 'text-orange-400', bg: 'bg-orange-500/20', icon: '🥉', min: 0 };
    }
};
