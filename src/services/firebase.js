import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, PhoneAuthProvider, signInWithCredential, TwitterAuthProvider, FacebookAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, updateProfile } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyAt-H3m-ybEYBOsqF8yvOFnikHsteFber0",
    authDomain: "swipemarkets.firebaseapp.com",
    projectId: "swipemarkets",
    storageBucket: "swipemarkets.firebasestorage.app",
    messagingSenderId: "1009702757547",
    appId: "1:1009702757547:web:0dcb9f769ffb91189083ee",
    measurementId: "G-PK19WW3G63"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Auth
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const twitterProvider = new TwitterAuthProvider();
export const facebookProvider = new FacebookAuthProvider();

// Initialize Firestore
export const db = getFirestore(app);

export default app;
