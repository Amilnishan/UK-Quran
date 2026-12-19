import { initializeApp, type FirebaseOptions } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

const prodFirebaseConfig: FirebaseOptions = {
  apiKey: 'AIzaSyDXk4lFffc5KydG7rgTV-nwJkw0GJtArR4',
  authDomain: 'uk-quran-lms.firebaseapp.com',
  databaseURL: 'https://uk-quran-lms-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'uk-quran-lms',
  storageBucket: 'uk-quran-lms.firebasestorage.app',
  messagingSenderId: '1017438089574',
  appId: '1:1017438089574:web:681f40110377da777d18a7'
};

const testFirebaseConfig: FirebaseOptions = {
  apiKey: 'AIzaSyBcVGsOcm0utpnjFpfTTMZf8VWXBRlB0nI',
  authDomain: 'uk-quran-lms-test.firebaseapp.com',
  databaseURL: 'https://uk-quran-lms-test-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'uk-quran-lms-test',
  storageBucket: 'uk-quran-lms-test.firebasestorage.app',
  messagingSenderId: '116511764918',
  appId: '1:116511764918:web:06313a437fca752f111117'
};

function hasEnvConfig(): boolean {
  return Boolean(
    import.meta.env.VITE_FIREBASE_API_KEY &&
      import.meta.env.VITE_FIREBASE_AUTH_DOMAIN &&
      import.meta.env.VITE_FIREBASE_DATABASE_URL &&
      import.meta.env.VITE_FIREBASE_PROJECT_ID &&
      import.meta.env.VITE_FIREBASE_APP_ID
  );
}

const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
const isLocalHost =
  hostname === 'localhost' ||
  hostname === '127.0.0.1' ||
  hostname === '0.0.0.0' ||
  hostname === '' ||
  hostname.endsWith('.local');

export const isTestEnvironment: boolean =
  import.meta.env.VITE_USE_TEST_DB === 'true' ||
  (import.meta.env.VITE_USE_TEST_DB !== 'false' && isLocalHost);

const activeConfig: FirebaseOptions = hasEnvConfig()
  ? {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID
    }
  : isTestEnvironment
    ? testFirebaseConfig
    : prodFirebaseConfig;

export const activeFirebaseProjectId = activeConfig.projectId ?? '';

if (isTestEnvironment && typeof console !== 'undefined') {
  console.info(`[UK Quran] Connected to TEST Firebase project: ${activeFirebaseProjectId}`);
}

export const app = initializeApp(activeConfig);
export const auth = getAuth(app);
export const database = getDatabase(app);

// Secondary app — used only when creating student/teacher Auth accounts without signing out the active user.
const secondaryApp = initializeApp(activeConfig, 'Secondary');
export const secondaryAuth = getAuth(secondaryApp);
