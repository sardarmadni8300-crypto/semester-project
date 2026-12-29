import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Firebase Console سے لی گئی اپنی اصلی کنفیگریشن یہاں لگائیں
const firebaseConfig = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.firebasestorage.app',
  messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
  appId: 'YOUR_APP_ID',
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// موبائل (React Native) پر AsyncStorage اور ویب پر ڈیفالٹ Auth شروع کریں
let auth;
if (Platform.OS === 'web') {
  auth = getAuth(app);
} else {
  try {
    const { getReactNativePersistence } = require('firebase/auth');
    auth =
      typeof getReactNativePersistence === 'function'
        ? initializeAuth(app, {
            persistence: getReactNativePersistence(AsyncStorage),
          })
        : getAuth(app);
  } catch {
    auth = getAuth(app);
  }
}

// ویب پر IndexedDB آف لائن کیشے اور موبائل پر memoryLocalCache استعمال کریں
let db;
try {
  db = initializeFirestore(app, {
    localCache:
      Platform.OS === 'web'
        ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
        : memoryLocalCache(),
  });
} catch {
  db = getFirestore(app);
}

const storage = getStorage(app);

export { auth, db, storage };
export default app;
