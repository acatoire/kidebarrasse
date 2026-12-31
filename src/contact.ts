/**
 * Who answers for the personal data. Not written in the repository, which is public: see .env.example. Without it, the
 * app opens no real account.
 */
export const contact =
  import.meta.env.VITE_CONTACT_NAME && import.meta.env.VITE_CONTACT_EMAIL
    ? { name: import.meta.env.VITE_CONTACT_NAME, email: import.meta.env.VITE_CONTACT_EMAIL }
    : null
