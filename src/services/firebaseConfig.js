import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeFirestore, getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = () => Boolean(
  firebaseConfig.apiKey?.trim() &&
  firebaseConfig.projectId?.trim() &&
  firebaseConfig.appId?.trim()
);

export const isCloudinaryConfigured = () => Boolean(
  process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() &&
  process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim()
);

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let dbFirestore;
try {
  dbFirestore = initializeFirestore(app, { experimentalForceLongPolling: true });
} catch (error) {
  dbFirestore = getFirestore(app);
}

export { firebaseConfig, app, dbFirestore };