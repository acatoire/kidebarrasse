/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** See .env.example. Without it, the app only offers the made-up family. */
  readonly VITE_FIREBASE_API_KEY?: string
  // Set by tests/with-emulators.mjs
  readonly VITE_AUTH_EMULATOR_PORT?: string
  readonly VITE_FIRESTORE_EMULATOR_PORT?: string
}
