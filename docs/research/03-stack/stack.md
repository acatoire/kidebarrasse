# Technical stack

Decided on 2026-12-31. What matters: simple to set up, free while the project is small, the same tools as Axel's other
web apps, and as little data as possible about children.

| Part | Choice | Why |
|---|---|---|
| App | Vue 3, Vite, `vite-plugin-pwa` | One app for the parents' phones, an old tablet and a computer, without a store |
| Language | TypeScript 6, strict | `vue-tsc` 3.4.5 crashes with TypeScript 7; move when it supports it |
| Fonts | Lilita One and Atkinson Hyperlegible, served by the app | Easy to read for a beginner; no call to a font service from a children's app |
| Accounts | Firebase Authentication | Google sign-in for adults, anonymous sign-in for linked devices |
| Data | Cloud Firestore, in Paris (`europe-west9`) | Every screen follows changes live; access rules per family |
| Notifications | Web Push, sent by a Cloudflare Worker | Free, and it can run every evening, which Firebase's free plan cannot |
| Tests | Vitest, then Playwright and the Firebase emulators | The access rules are tested without the real project |
| Checks | GitHub's own machines | The repository is public: a personal machine must not run a stranger's code |

## How the code is cut

- **The rules of the game are plain functions** (`src/family/`): what a chore earns, when a bonus falls, what a child can
  afford. They know neither Vue nor Firebase, so they are tested alone.
- **The screens only know a `FamilyStore`**. A made-up family kept in memory is one version of it, Firestore will be the
  other. The app can be tried without an account, and the screens do not change when the real data comes.
- **Balances are never stored**: they are the sum of a list of lines, and a line is never edited. Each line has an id made
  from what earned it, so that two adults who confirm at the same time credit it once.

## Not chosen

- **A native app** (Flutter): one more thing to install and to publish in the stores, with nothing this app needs in
  return, apart from easier notifications on iPhone.
- **Supabase** (Postgres): just as good for this data, but one more supplier to learn.
- **A database on a web hosting**: we would have to write and secure an API, accounts and access rights.
