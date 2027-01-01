/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** See .env.example. Without it, the app only offers the made-up family. */
  readonly VITE_FIREBASE_API_KEY?: string
  readonly VITE_CONTACT_NAME?: string
  readonly VITE_CONTACT_EMAIL?: string
  /** Without it, there are no notifications. */
  readonly VITE_PUSH_URL?: string
  // Set by tests/with-emulators.mjs
  readonly VITE_AUTH_EMULATOR_PORT?: string
  readonly VITE_FIRESTORE_EMULATOR_PORT?: string
}
