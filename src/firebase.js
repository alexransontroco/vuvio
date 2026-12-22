import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import { connectAuthEmulator } from 'firebase/auth';
import { connectFirestoreEmulator } from 'firebase/firestore';
import { connectStorageEmulator } from 'firebase/storage';

const useEmulators = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';
const useLanEmulatorProxy = useEmulators && import.meta.env.VITE_MOBILE_LAN_EMULATORS === 'true';
const emulatorProjectId = import.meta.env.VITE_FIREBASE_EMULATOR_PROJECT_ID || 'demo-vuvio-e2e';
if (import.meta.env.VITE_MOBILE_LAN_EMULATORS === 'true' && (!useEmulators || emulatorProjectId !== 'demo-vuvio-local')) {
  throw new Error(`[local-auth-guard] Blocked Firebase initialization: expected demo-vuvio-local emulator, got ${emulatorProjectId}`);
}

const firebaseConfig = {
  apiKey:            useEmulators ? 'demo-api-key' : import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        useEmulators ? `${emulatorProjectId}.firebaseapp.com` : import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         useEmulators ? emulatorProjectId : import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     useEmulators ? `${emulatorProjectId}.appspot.com` : import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);

export const auth      = getAuth(app);
export const db        = useLanEmulatorProxy
  ? initializeFirestore(app, { host: window.location.host, ssl: window.location.protocol === 'https:', experimentalForceLongPolling: true })
  : getFirestore(app);
export const storage   = getStorage(app);
export const functions = getFunctions(app);

if (useEmulators) {
  const emulatorHost = import.meta.env.VITE_FIREBASE_EMULATOR_HOST || '127.0.0.1';
  connectAuthEmulator(auth, useLanEmulatorProxy ? window.location.origin : `http://${emulatorHost}:${import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_PORT || 9099}`, { disableWarnings: true });
  if (!useLanEmulatorProxy) connectFirestoreEmulator(db, emulatorHost, Number(import.meta.env.VITE_FIREBASE_FIRESTORE_EMULATOR_PORT || 8080));
  connectStorageEmulator(storage, emulatorHost, Number(import.meta.env.VITE_FIREBASE_STORAGE_EMULATOR_PORT || 9199));
  connectFunctionsEmulator(functions, emulatorHost, Number(import.meta.env.VITE_FIREBASE_FUNCTIONS_EMULATOR_PORT || 5001));

  if (useLanEmulatorProxy && typeof window !== 'undefined') {
    const storagePort = Number(import.meta.env.VITE_FIREBASE_STORAGE_EMULATOR_PORT || 9199);
    const storageOrigins = [`http://127.0.0.1:${storagePort}`, `http://localhost:${storagePort}`];
    const storageProxy = `${window.location.origin}/__firebase_storage`;
    const open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function(method, url, ...rest) {
      if (typeof url === 'string') {
        const origin = storageOrigins.find((candidate) => url.startsWith(candidate));
        if (origin) url = `${storageProxy}${url.slice(origin.length)}`;
      }
      return open.call(this, method, url, ...rest);
    };

    const functionsPort = Number(import.meta.env.VITE_FIREBASE_FUNCTIONS_EMULATOR_PORT || 5001);
    const functionsOrigin = `http://127.0.0.1:${functionsPort}`;
    const functionsProxy = `${window.location.origin}/__firebase_functions`;
    const functionsFetch = functions.fetchImpl.bind(functions);
    functions.fetchImpl = (input, options) => {
      const requestUrl = typeof input === 'string' ? input : input.url;
      if (requestUrl.startsWith(functionsOrigin)) {
        return fetch(`${functionsProxy}${requestUrl.slice(functionsOrigin.length)}`, options);
      }
      return functionsFetch(input, options);
    };
  }
}
