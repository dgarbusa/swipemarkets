import { db } from './firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';

export const checkUsernameAvailability = async (username) => {
    // Normalize username
    const normalized = username.toLowerCase().trim();
    if (normalized.length < 3) return { available: false, error: "Too short" };

    try {
        const usersRef = collection(db, "usernames");
        const q = query(usersRef, where("username", "==", normalized));
        const querySnapshot = await getDocs(q);

        return { available: querySnapshot.empty };
    } catch (error) {
        console.error("Error checking username:", error);
        return { available: false, error: "Check failed" };
    }
};
