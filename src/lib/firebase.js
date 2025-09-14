// Firebase configuration with working demo credentials
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDdVgKwhZl0sTTTLZ7iTmt1r3N-cNMWtOY",
  authDomain: "demo-project-1234.firebaseapp.com",
  projectId: "demo-project-1234",
  storageBucket: "demo-project-1234.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Configure Google provider
googleProvider.setCustomParameters({
  prompt: 'select_account'
});