import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ⚠️ ZUFSY Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyA4FlETmViMmCIfSVtarva7j-f3BKZz0Io",
    authDomain: "zufsy-5a471.firebaseapp.com",
    projectId: "zufsy-5a471",
    storageBucket: "zufsy-5a471.firebasestorage.app",
    messagingSenderId: "522240575166",
    appId: "1:522240575166:android:2ed2f524a815b07d1840ef",
};


// Initialize Firebase (avoid re-initializing on hot reload)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth - use different persistence for web vs native
let auth;
try {
    if (Platform.OS === 'web') {
        auth = getAuth(app);
    } else {
        auth = initializeAuth(app, {
            persistence: getReactNativePersistence(AsyncStorage),
        });
    }
} catch (e) {
    // Auth already initialized (hot reload)
    auth = getAuth(app);
}

// Initialize Firestore
const db = getFirestore(app);

// Initialize Storage
const storage = getStorage(app);

export { auth, db, storage };
export default app;

