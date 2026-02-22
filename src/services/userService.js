import { db } from './firebase';
import { doc, setDoc, getDoc, updateDoc, arrayUnion, onSnapshot } from "firebase/firestore";

export const userService = {
    // Save a new vote/swipe
    saveVote: async (userId, vote) => {
        if (!userId || !vote) return;
        try {
            const userRef = doc(db, "users", userId);
            // Use arrayUnion to add without overwriting
            await updateDoc(userRef, {
                votes: arrayUnion(vote),
                lastActive: Date.now()
            }).catch(async (error) => {
                // If doc doesn't exist, create it
                if (error.code === 'not-found') {
                    await setDoc(userRef, {
                        votes: [vote],
                        points: 0,
                        createdAt: Date.now(),
                        lastActive: Date.now()
                    });
                } else {
                    throw error;
                }
            });
        } catch (error) {
            console.error("Error saving vote:", error);
            // Ideally we'd queue this for offline sync if real PWA
        }
    },

    // Sync Points
    updatePoints: async (userId, newPoints) => {
        if (!userId) return;
        try {
            const userRef = doc(db, "users", userId);
            await updateDoc(userRef, {
                points: newPoints
            });
        } catch (error) {
            console.error("Error updating points:", error);
        }
    },

    // Get User Data (Points & History)
    getUserData: async (userId) => {
        if (!userId) return null;
        try {
            const userRef = doc(db, "users", userId);
            const docSnap = await getDoc(userRef);
            if (docSnap.exists()) {
                return docSnap.data();
            }
            return null;
        } catch (error) {
            console.error("Error fetching user data:", error);
            return null;
        }
    },

    // Subscribe to realtime updates for a user
    subscribeToUser: (userId, callback) => {
        if (!userId) return () => { };
        return onSnapshot(doc(db, "users", userId), (doc) => {
            if (doc.exists()) {
                callback(doc.data());
            } else {
                console.log("User doc not found (yet)");
            }
        });
    },

    // Reset User Data (Demo Only)
    resetUserData: async (userId) => {
        if (!userId) return;
        try {
            const userRef = doc(db, "users", userId);
            // HARD RESET: Overwrite the entire document
            await setDoc(userRef, {
                points: 0,
                votes: [],
                lastActive: Date.now(),
                resetAt: Date.now()
            });
            console.log("Cloud data HARD RESET confirmed.");
        } catch (error) {
            console.error("Error resetting user data:", error);
            throw error;
        }
    }
};
