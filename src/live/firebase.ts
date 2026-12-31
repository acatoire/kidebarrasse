import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'

// Set by tests/with-emulators.mjs
const AUTH_PORT = Number(import.meta.env.VITE_AUTH_EMULATOR_PORT)
const FIRESTORE_PORT = Number(import.meta.env.VITE_FIRESTORE_EMULATOR_PORT)
export const EMULATORS = AUTH_PORT > 0 && FIRESTORE_PORT > 0

// The key is not a secret, every visitor receives it: what an account may read is decided by firestore.rules. It stays
// out of the repository because it is public, and robots collect the keys they find in those.
const app = initializeApp(
  EMULATORS
    ? { projectId: 'demo-kidebarrasse', apiKey: 'demo', authDomain: 'localhost' }
    : {
        projectId: 'kidebarrasse',
        appId: '1:842865755154:web:32e608fd8c2d81dec9c4cb',
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
        authDomain: 'kidebarrasse.firebaseapp.com',
      },
)

export const auth = getAuth(app)
auth.languageCode = 'fr'
export const db = getFirestore(app)

if (EMULATORS) {
  connectAuthEmulator(auth, `http://127.0.0.1:${AUTH_PORT}`, { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', FIRESTORE_PORT)
}
