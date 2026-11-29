# Saakh: a Khatabook-style ledger

| Folder | What it is | Start here |
|---|---|---|
| [`frontend/`](frontend) | React Native app (Expo, JavaScript). Works fully offline. | [`frontend/README.md`](frontend/README.md) |
| [`backend/`](backend) | Standalone API: phone login, sync, staff, shared statements. Optional. | [`backend/README.md`](backend/README.md) |

Also inside them: [`backend/hosting/`](backend/hosting) is the Google sign-in page served by
Firebase Hosting, and [`frontend/docs/`](frontend/docs) holds the design teardown used as the build spec.

## Run

```bash
cd backend
npm run all          # installs on first run, then starts backend + app (reachable from your phone)
npm run all:local    # this computer only
npm run all:test     # every test and lint
```

Requires Node 24.3 or newer. The phone needs Expo Go (SDK 58) on the same Wi-Fi.

## Files that are not in git

Create these after cloning:

| File | Where it comes from |
|---|---|
| `backend/.env` | Copy `backend/.env.example` (`npm run all` does this for you) |
| `frontend/.env` | Copy `frontend/.env.example` and fill in the Firebase web app config |
| `frontend/google-services.json` | Firebase console > Project settings > Your apps > Android (needed for Android builds) |
| `backend/data/firebase-service-account.json` | Only for push notifications, see below |

## Google sign-in

**More → Cloud sync → Continue with Google** uses the Firebase project `khatabook-e59e3`
(free Spark plan, no card). The pieces:

1. `frontend/.env` names the Firebase project; empty hides the button.
2. The app opens [`backend/hosting/signin.html`](backend/hosting/signin.html) on the project's auth domain,
   which signs in with Google and returns a Firebase ID token to the app.
3. `backend/.env` `FIREBASE_PROJECT_ID` lets the API check that token and
   start a Saakh session. No service account is needed.

After changing anything in `backend/hosting/`, publish it with `cd backend && firebase deploy --only hosting`
(needs `firebase login` once). The page returns tokens only to the installed app, to a
development copy on this computer or local network, or to web origins listed in
`backend/hosting/signin.js`.

## Push notifications

The server tells phones about things that happen while the app is closed, through
Firebase Cloud Messaging (free):

| When | Who is told |
|---|---|
| Someone adds an entry to a shared book | the book's other members |
| A book is shared with your number | you |
| The person you invited joins | the owner |
| An automatic reminder is sent to a customer | the owner |

Due-date alerts are separate: the phone schedules those itself and needs no server.

What it needs:

1. **A built Android app.** Expo Go cannot receive push. Connect a phone with USB debugging
   and run `cd frontend && npx expo run:android`, or make an EAS build. The app is registered in
   Firebase as `in.triplehash.saakh` (`frontend/google-services.json`).
2. **A service account key on the server.** Firebase console > Project settings > Service
   accounts > Generate new private key. Save it as `backend/data/firebase-service-account.json`
   (the folder is ignored by git) and set in `backend/.env`:
   `PUSH_PROVIDER=fcm` and `FCM_SERVICE_ACCOUNT_FILE=./data/firebase-service-account.json`.
   Until then `PUSH_PROVIDER=console` prints each notification in the server window.

iPhones are not covered: Apple delivery needs a paid Apple Developer account.
