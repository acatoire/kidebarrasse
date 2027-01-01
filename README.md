# Kidébarrasse

A family dashboard for chores and pocket money. Children earn **goBilles**, a virtual currency (*billes* are marbles),
by helping at home, and spend them on console time, a ride to a friend's or a sleepover. Their pocket money, in euros,
is kept next to it, like in a small family bank. The name is "Qui débarrasse ?" ("who clears the table?").

- **Status**: the first version is written and online. It can be tried with a made-up family, without an account.
- **Run locally**: Node 24, then `npm install` and `npm run dev` (http://localhost:5173).
- **Deployed**: https://kidebarrasse.gobisoft.fr, on the OVH hosting shared by the gobisoft.fr sites (folder
  `www/kidebarrasse`): see [Deploy](#deploy).

## How it works

1. A parent creates the family, adds the children by first name, and invites the other adults with a link.
2. **Daily chores** (setting the table) earn nothing one by one: reaching the goal of the week earns a bonus.
   **Extras** (washing the car) earn goBilles each time.
3. A child says "I did it" and an adult confirms. An adult can also tick the chore directly.
4. The child asks for a reward from the family's shop, and an adult accepts or refuses. Chores, rewards and prices come
   from a large base catalogue that each family changes as it likes.
5. Pocket money is added on its own every month or every week. The child can put some aside for something bigger.

GoBilles and euros never mix: neither can be changed into the other.

Children have no account, no e-mail address and no password, and do not need a device: a parent's phone is enough.
The whole family can also be shown on a shared screen: an old tablet, or the computer in the living room.

## Work on it

- `npm run check` runs everything a pull request must pass: format, lint, types, tests, build.
- **Try it**: https://kidebarrasse.gobisoft.fr/essai opens a made-up family (`src/demo/`) without an account, kept in memory. What is ticked on the parent's phone
  (`/parent`) shows on the shared screen (`/tableau-de-bord`), and reloading the page forgets it all.
- **Where things are**: the rules of the game are plain functions in `src/family/rules.ts`, those of the money in
  `src/money/`. The screens only know the interface `FamilyStore` (`src/family/types.ts`): `src/demo/` is one version of it,
  `src/live/` the one on Firestore.
- **Two hands on the app**: `src/session.ts` says who looks at it. On a linked device, or a phone lent to a child, only the
  screens of the children open.
- `npm run dev:emulators` starts the app with accounts, on the Firebase emulators: it asks for an address in place of
  Google's window, and nothing reaches the real project. They need Java (`brew install openjdk`).
- `npm run test:rules` tests `firestore.rules`, and `npm run test:e2e` plays whole journeys in browsers: two
  adults, a tablet, pocket money, erasing a family. Both
  run on the emulators.
- `npm run format` formats the code (not the Markdown).
- `npm run build && npm run preview` serves the real build on http://localhost:4173: installation and offline use exist
  only there.
- The PNG icons in `public/` are exports of `public/icon.svg`: export them again when it changes.
- TypeScript stays on version 6 until `vue-tsc` supports 7.

The stack is Vue 3, Vite, TypeScript and Firebase: see [the stack note](docs/research/03-stack/stack.md).

## Firebase

- The project is `kidebarrasse`, on Axel's personal Google account, free plan. Its database is in Paris (`europe-west9`),
  which cannot be changed.
- What is stored and who may read it is described in `firestore.rules`. **Merging does not publish the rules**:
  `npx firebase-tools@16.0.1 deploy --only firestore`.
- To run the app on the real project, copy `.env.example` to `.env.local` and fill it in: the web key, and the name and
  address of who answers for the personal data, which the privacy page shows. Without them, the app only offers the made-up
  family.
- **What a child has is kept twice**, on purpose: every movement in `lines`, never edited, and their sum in `totals`, so
  that nobody has to read them all. The rules accept neither without the other.
- **Pocket money and interest have no server**: the app of the first adult who opens it adds what fell since the last time,
  each on its day, and only once (`src/money/dues.ts`).
- **Personal data**: the privacy page (`src/views/PrivacyView.vue`) says what is kept, who sees it and for how long. It has
  to stay true: change it with the code.

## Notifications

Adults are told that a child finished a chore or asks for something, even with the app closed: `worker/`, a Cloudflare Worker
on the free plan (100,000 calls a day, then errors, never a bill; no bank card).

- **Each adult turns them on for each of their devices**, in the settings. On an iPhone, the app has to be on the home screen
  first.
- **The Worker has no access to the database.** The app calls it after a child reported or asked, with the token of that
  device: the Worker reads what was written as that device, and believes it, not the call. It keeps the addresses of the
  adults' devices, and nothing else. Without it, the app works the same: what waits is on the page of the parents.
- **One notification for each family**, that fills up in silence: `public/push.js`, added to the service worker.
- **To set it up, once**: `npx wrangler login`, `npm run worker:deploy`, which also creates the store of the devices, then
  `npm run worker:key`. Then put the address that the deployment gives in the repository variable `VITE_PUSH_URL`: until
  then, the app says nothing about notifications.
- **When `worker/` changes**: `npm run worker:deploy`. Merging does not deploy it.
- **Tests**: `worker/test/` for the Worker alone, and `npm run test:e2e` plays it with the real access rules.

## Deploy

Every push to `main` runs the checks, then publishes `dist/` over SFTP in the folder `www/kidebarrasse`
(`.github/workflows/web-deploy.yml`, `tools/deploy-sftp.py`). To see what would change, start "Deploy website" by hand with
`dry_run`, or from another branch.

What was done once, on 2026-12-31:

1. **OVH**: add the multisite `kidebarrasse.gobisoft.fr`, folder `www/kidebarrasse`, with SSL. The folder is created by the
   first deployment.
2. **Firebase**: turn on the sign-in with Google and the anonymous one (for the linked devices), and add
   `kidebarrasse.gobisoft.fr` to the authorized domains.
3. **Access rules and indexes**: `npx firebase-tools@16.0.1 deploy --only firestore`. To run again whenever they change,
   before the site.
4. **GitHub**, secrets: `FTP_USER`, `FTP_PASSWORD`, `SFTP_HOST`, `SFTP_KNOWN_HOSTS`, and the three of `.env.example`.
5. Start "Deploy website" by hand on `main` with `first`: the script otherwise refuses a folder without a site.
6. Set the repository variable `DEPLOY` to `true`: from then on, `main` is published.

## Documents

- [docs/specification.md](docs/specification.md): what the app does, screen by screen, and what is still open.
- [docs/catalogue.md](docs/catalogue.md): the base catalogue of chores and rewards, with their prices.
- [docs/research/](docs/research/README.md): how the project was thought through, step by step.

The interface will be in French; code and docs are in English.

## This repository is public

Never commit a key, a password, an e-mail address, or anything about a real family. Examples use made-up names.
