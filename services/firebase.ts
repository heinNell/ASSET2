import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore, enableNetwork, disableNetwork } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {                  
  apiKey: "AIzaSyCjTCWf4QPovnyuGwp809ta3igHwDCmMAo",
  authDomain: "lmvs-86b43.firebaseapp.com",                  
  projectId: "lmvs-86b43",
  storageBucket: "lmvs-86b43.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456789"                    
};                                                      

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Auth with platform-specific persistence
export const auth = Platform.OS === 'web' 
  ? getAuth(app)  
  : initializeAuth(app, {      
      persistence: getReactNativePersistence(AsyncStorage)
    });                                                

// Initialize Firestore
export const db = getFirestore(app);

// Initialize Storage
export const storage = getStorage(app);

// Network state management for offline support
export const enableFirestoreNetwork = () => enableNetwork(db);
export const disableFirestoreNetwork = () => disableNetwork(db);

export default app;