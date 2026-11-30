<div align="center">

<img src="frontend/assets/icon.png" alt="Saakh app icon" width="112" />

# Saakh

**An offline-first money ledger: who owes you, what you owe, loans and daily expenses.**

![Expo SDK](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-24.3%2B-5FA04E?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-local_first-003B57?logo=sqlite&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

[Features](#features) · [Quick start](#quick-start) · [Architecture](#architecture) · [Configuration](#configuration) · [Android build](#development-build-android) · [API](backend/README.md#api)

</div>

---

Saakh follows the familiar two-button ledger flow of apps such as Khatabook, with its own name,
design and code. Everything is stored on the phone and works without internet. An optional
backend adds cloud sync, staff access, shareable statements and reminders.

> "Saakh" is a working name and has not been trademark-checked.

## Features

| Area | What you can do |
|---|---|
| **Home** | See what to pay this month, what to collect, loan balance and spending |
| **Ledger** | Record gave / received entries with a calculator keypad, running balance, amount in words, notes and bill photos |
| **Customers and suppliers** | Separate lists and totals; search, filter, sort, hide amounts and keep multiple books |
| **Loans** | Track monthly instalments: due day, late payments, mark paid, history |
| **Expenses** | Categories with monthly totals and breakdown |
| **Cashbook** | Daily cash in and out, with an optional link to ledger entries |
| **Collecting** | Due-date alerts, WhatsApp / SMS messages, UPI QR, automatic SMS or email reminders ¹ |
| **Reports** | Date ranges, activity chart, PDF and CSV export |
| **Safety** | PIN and biometric lock, edit history, recently deleted, JSON backup and restore |
| **Cloud** ¹ | Phone or Google sign-in, multi-device sync, staff roles (staff never see your loans or expenses), statement links, push notifications |
| **Look** | English and Hindi, light and dark themes |

¹ Needs the backend.

## Quick start

### Prerequisites

- **Node.js 24.3 or newer**
- For a phone: the [Saakh development build](#development-build-android) or Expo Go, on the same Wi-Fi as your computer

### Run everything

```bash
git clone https://github.com/Gautam5514/apnakhata.git
cd apnakhata
cp frontend/.env.example frontend/.env     # optional: only needed for Google sign-in
cd backend
npm run all
```

`npm run all` installs packages on the first run, creates `backend/.env` if it is missing, then
starts the API and the app together. Scan the QR code with your phone, or press `w` for the
browser preview. Login codes are printed in the same terminal.

### Commands

Run these from `backend/`:

| Command | What it does |
|---|---|
| `npm run all` | Backend and app, reachable from a phone on your Wi-Fi |
| `npm run all -- --go` | The same, opened in Expo Go (no Google sign-in or push) |
| `npm run all:local` | Backend and app, this computer only |
| `npm run all:test` | Every backend and app test, plus lint |
| `npm run dev` | Backend only, restarting on changes |
| `npm start` | Backend only |
| `npm run email:test -- you@example.com` | Send a test email with your SMTP settings |

To run only the app (it works without the backend):

```bash
cd frontend
npm install
npx expo start --go
```

## Architecture

```mermaid
flowchart LR
    subgraph Phone
        App["Saakh app<br/>Expo / React Native"] --> Local[("SQLite<br/>on device")]
    end
    subgraph Server["Backend (optional)"]
        API["Express API"] --> DB[("SQLite")]
    end
    App <-->|"sync over HTTP(S)"| API
    App -->|"Google sign-in"| Page["Sign-in page<br/>Firebase Hosting"]
    API -->|"push"| FCM["Firebase Cloud Messaging"]
    API -->|"reminders"| Msg["SMS gateway / SMTP"]
    API -->|"read-only link"| Web["Shared statement page"]
```

### Money rules

These hold across the app and the server:

- Amounts are stored as **integer paise**. Floating-point rupees are never stored.
- `balance = gave - received`. Above zero is **to collect**, below zero is **to pay**.
- Balances are always **derived from entries**, never stored.
- Totals never net "to collect" against "to pay".
- Deletes are **soft**, and changes are kept in an audit log.

### Tech stack

| Layer | Choice |
|---|---|
| App | Expo SDK 58, React Native 0.88, React 19, JavaScript |
| Navigation and state | Expo Router, Zustand |
| On-device data | `expo-sqlite` |
| API | Node.js, Express 5, Zod, Helmet |
| Server data | Node's built-in SQLite (no database server to install) |
| Services | Firebase Hosting and Cloud Messaging, Nodemailer |
| Tests | Jest (app), Node test runner (backend) |

## Project structure

```
apnakhata/
├── frontend/              React Native app
│   ├── src/app/           screens (Expo Router)
│   ├── src/domain/        pure rules: money, balance, calculator, exports
│   ├── src/db/            schema, repositories, backup, sync state
│   ├── src/features/      shared screen pieces
│   ├── src/services/      device APIs, with .web.js fallbacks
│   ├── src/ui/            design tokens and components
│   ├── src/i18n/          English and Hindi
│   ├── __tests__/         app tests
│   └── docs/              design teardown used as the build spec
└── backend/               API server
    ├── src/modules/       auth, sync, members, reminders, reports, sharing
    ├── src/providers/     SMS, email and push delivery
    ├── src/jobs/          automatic reminders and housekeeping
    ├── src/db/            database and migrations
    ├── hosting/           Google sign-in page (Firebase Hosting)
    ├── test/              API tests
    └── start.mjs          runs backend and app together
```

More detail: [app README](frontend/README.md) · [backend README](backend/README.md)

## Configuration

### Files that are not in git

Secrets and local data are never committed. Create what you need after cloning:

| File | Needed for | Where it comes from |
|---|---|---|
| `backend/.env` | Backend settings | Copy `backend/.env.example` (`npm run all` does this for you) |
| `frontend/.env` | Google sign-in | Copy `frontend/.env.example` and fill in the Firebase web app config |
| `frontend/google-services.json` | Android builds | Firebase console > Project settings > Your apps > Android |
| `backend/data/firebase-service-account.json` | Push notifications | See [Push notifications](#push-notifications) |

Every backend setting is explained in [`backend/.env.example`](backend/.env.example).

### Using your own accounts

The repository points at the author's Firebase and Expo projects. To run your own copy, change:

| What | Where |
|---|---|
| Firebase project ID | `backend/.firebaserc`, `backend/.env`, `frontend/.env` |
| Expo `owner` and `extra.eas.projectId` | [`frontend/app.json`](frontend/app.json) |
| Android package name | [`frontend/app.json`](frontend/app.json), matching the app registered in Firebase |

### Google sign-in

Used by **More → Cloud sync → Continue with Google**. It runs on Firebase's free Spark plan.

1. `frontend/.env` names the Firebase project. Leave it empty to hide the button.
2. The app opens [`backend/hosting/signin.html`](backend/hosting/signin.html) on the project's auth
   domain, which signs in with Google and returns a Firebase ID token to the app.
3. `FIREBASE_PROJECT_ID` in `backend/.env` lets the API check that token and start a session.
   No service account is needed.

After changing anything in `backend/hosting/`, publish it (run `firebase login` once first):

```bash
cd backend
firebase deploy --only hosting
```

The page returns tokens only to the installed app, to a development copy on this computer or
local network, or to web origins listed in `backend/hosting/signin.js`.

### Push notifications

The server tells phones about things that happen while the app is closed, through Firebase
Cloud Messaging.

| When | Who is told |
|---|---|
| Someone adds an entry to a shared book | The book's other members |
| A book is shared with your number | You |
| The person you invited joins | The owner |
| An automatic reminder is sent to a customer | The owner |

Setup:

1. Use a [built Android app](#development-build-android). Expo Go cannot receive push.
2. In the Firebase console open **Project settings > Service accounts > Generate new private key**.
   Save it as `backend/data/firebase-service-account.json` (ignored by git).
3. Set in `backend/.env`:

   ```ini
   PUSH_PROVIDER=fcm
   FCM_SERVICE_ACCOUNT_FILE=./data/firebase-service-account.json
   ```

Until then `PUSH_PROVIDER=console` prints each notification in the server window.
Due-date alerts are separate: the phone schedules those itself. iPhone push is not set up, as
Apple delivery needs a paid Apple Developer account.

### SMS and email reminders

By default messages are only printed in the server window. See
[Reminders to borrowers](backend/README.md#reminders-to-borrowers) to deliver them for real.

## Development build (Android)

Google sign-in and push notifications do not work in Expo Go, so the app has its own build,
configured in [`frontend/eas.json`](frontend/eas.json).

**In the cloud with EAS:**

```bash
cd frontend
npx eas-cli@latest build --platform android --profile development
```

Install the APK from the link it prints, run `npm run all` from `backend/`, and scan the QR code.
A new build is needed only when native parts change (packages, `app.json`, icons), not for
JavaScript. The free Expo plan includes a limited number of builds each month. Use
`--profile preview` for a standalone APK to hand to testers.

**On your own computer** (needs the Android SDK and JDK 17 or newer, with a phone connected by USB):

```bash
cd frontend
npx expo run:android
```

The APK lands in `frontend/android/app/build/outputs/apk/debug/`. The `android/` folder is
generated from `app.json`; do not edit it by hand.

[`.easignore`](.easignore) controls what is uploaded to Expo: it keeps `backend/` and secrets
out, and lets `frontend/google-services.json` through because the build needs it.

## Testing

```bash
cd backend
npm run all:test
```

This covers the API, the app's money, calculator and database rules, two-device sync against a
real server process, and lint.

## Production and limitations

Read [Before going live](backend/README.md#before-going-live) before deploying. In short:

- Put the API behind HTTPS and run **one** instance (SQLite file, in-memory rate limits).
- No independent security review has been done.
- The PIN locks the screen, but the on-device database is not encrypted. Backups are not encrypted either.
- A UPI QR or link never confirms payment. Check the bank app, then record the entry.

Full lists: [app limits](frontend/README.md#known-limits) · [backend limits](backend/README.md#known-limits)

## License

Released under the [MIT License](LICENSE), © 2026 Gautam Pandit.
The app started from the Expo template, whose notice is kept in [`frontend/LICENSE`](frontend/LICENSE).
