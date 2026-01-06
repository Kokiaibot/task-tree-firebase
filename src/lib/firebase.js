// Firebase configuration
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBib7XhsKYqdqQhYqB2780DV1feS2ZWg_k",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "task-tree-app.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "task-tree-app",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "task-tree-app.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "605797695716",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:605797695716:web:4e3658ebb9db9cd287ecf1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Auth functions
export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);
export const loginWithEmail = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const signUpWithEmail = (email, password) => createUserWithEmailAndPassword(auth, email, password);
export const logout = () => signOut(auth);
export { onAuthStateChanged };

// Firestore functions
export const saveUserData = async (userId, treeData, teamData) => {
  try {
    await setDoc(doc(db, 'users', userId), {
      tree_data: treeData,
      team_data: teamData,
      updated_at: serverTimestamp()
    }, { merge: true });
    return { success: true };
  } catch (error) {
    console.error('Failed to save data:', error);
    return { success: false, error };
  }
};

export const loadUserData = async (userId) => {
  try {
    const docSnap = await getDoc(doc(db, 'users', userId));
    if (docSnap.exists()) {
      return { success: true, data: docSnap.data() };
    }
    return { success: true, data: null };
  } catch (error) {
    console.error('Failed to load data:', error);
    return { success: false, error };
  }
};
