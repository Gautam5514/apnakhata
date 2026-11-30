# Saakh backend

A standalone API for the Saakh ledger app. It has its own dependencies and database
and can be deployed without the app.

Node 24.3 or newer, Express 5 and Node's built-in SQLite (no database server to install).

## Run

```bash
cd backend
npm install
cp .env.example .env
npm run dev          # http://127.0.0.1:4000
npm test
```

In development, login codes are printed in this terminal.

### Use it from a phone on the same Wi-Fi

In `.env` set `HOST=0.0.0.0`, `PUBLIC_URL=http://<computer-ip>:4000` and keep
`DEV_OTP_IN_RESPONSE=false`. In the app open **More → Cloud sync** and enter
`http://<computer-ip>:4000`. Plain http is accepted by the app only for private
network addresses.

## API

All `/v1` routes except the login routes need `Authorization: Bearer <token>`.
Errors look like `{ "error": { "code": "...", "message": "..." } }`.

| Method and path | Who | Purpose |
|---|---|---|
| `GET /health` | public | Liveness |
| `POST /v1/auth/otp/request` `{phone}` | public | Send a 6-digit code |
| `POST /v1/auth/otp/verify` `{phone, code, device?}` | public | Returns `{token, user}` |
| `POST /v1/auth/google` `{idToken, device?}` | public | Exchange a Firebase Google sign-in for `{token, user}` |
| `POST /v1/auth/logout` | user | End this session |
| `GET /v1/auth/sessions`, `DELETE /v1/auth/sessions/:id` | user | List and revoke devices |
| `GET /v1/me`, `PATCH /v1/me` `{name}` | user | Profile |
| `PUT /v1/me/device` `{token, platform, lang?}`, `DELETE /v1/me/device` | user | Register or remove this phone for push notifications |
| `GET /v1/me/export` | user | Download owned data |
| `DELETE /v1/me` `{confirm:"DELETE"}` | user | Permanently delete the account |
| `POST /v1/sync/push` `{changes:[{entity, baseRev, row}]}` | user | Upload up to 500 rows |
| `GET /v1/sync/pull?cursor=0&limit=500` | user | Download rows changed since the cursor |
| `GET /v1/books` | user | Books and your role |
| `GET /v1/books/:id/parties/:partyId/reminders` | member | Reminder history and server settings |
| `POST /v1/books/:id/parties/:partyId/remind` `{channel}` | editor | Send one SMS or email now |
| `GET /v1/books/:id/members` | member | People (owner also sees invites) |
| `POST /v1/books/:id/members` `{phone, role}` | owner | Invite an `editor` or `viewer` |
| `GET /v1/invites`, `POST /v1/invites/:bookId/accept`, `DELETE /v1/invites/:bookId` | invited user | See, accept or decline |
| `GET`, `POST /u/:token` | public | A recipient stops reminders from one sender |
| `PATCH`, `DELETE /v1/books/:id/members/:userId` | owner (or self to leave) | Change role, remove |
| `DELETE /v1/books/:id/invites/:phone` | owner | Withdraw an invite |
| `GET /v1/books/:id/summary` | member | To collect and to pay |
| `GET /v1/books/:id/parties?kind=` | member | Accounts with balances |
| `GET /v1/books/:id/parties/:partyId/ledger` | member | Entries with running balance |
| `GET /v1/books/:id/cashbook?date=` | member | One day of cash |
| `GET /v1/books/:id/report.csv?from=&to=` | member | CSV report |
| `POST /v1/books/:id/parties/:partyId/share-links` `{days, lang}` | editor | Read-only statement URL |
| `GET`, `DELETE /v1/books/:id/share-links[/:linkId]` | member / editor | List, revoke |
| `PUT`, `GET`, `DELETE /v1/books/:id/entries/:txnId/photo` | editor / member | Bill photo (JPEG, PNG, WebP, 5 MB) |
| `GET /s/:token` | public | The shared statement page |

## Push notifications

`PUSH_PROVIDER=fcm` with `FCM_SERVICE_ACCOUNT_FILE` sends through Firebase Cloud Messaging;
`console` (the development default) prints them; `none` turns them off. A phone registers its
FCM token with `PUT /v1/me/device`; the registration ends with the session. Sends happen after
the reply, never delay a request, and a phone that removed the app is forgotten. See the
[project README](../README.md#push-notifications) for what is sent and to whom.

## Google sign-in

Set `FIREBASE_PROJECT_ID` to a Firebase project with the Google provider enabled
(free Spark plan; no service account or billing needed). The server checks each
Firebase ID token against Google's public keys and accepts only Google sign-ins
with a verified email for that project. A Google account and a phone account are
separate accounts. Staff invitations go to phone numbers, so a Google-only
account can own and share books but cannot be invited to one.

## Reminders to borrowers

In the app, open a person who owes you money and choose **Set automatic reminder**:
SMS, email or both; once, every 3 days, weekly or every 30 days.

To actually deliver them:

1. Set `AUTO_REMINDERS=true`.
2. SMS: `SMS_PROVIDER=webhook` with your gateway adapter (India needs DLT-registered templates).
3. Email: `EMAIL_PROVIDER=smtp`, `SMTP_URL`, `EMAIL_FROM`.

With the default `console` providers, messages are only printed in the server window and
the app labels them "test only". The server must be running, and the phone must have synced.

Every message ends with a link that lets the recipient stop messages from that sender.
Failed sends are retried on later runs (three attempts a day); a send interrupted by a
crash is never repeated. Only country codes in `SMS_COUNTRY_CODES` receive SMS.

Limits: sent 10:00–18:59 (`TIMEZONE`), only while money is owed, at most 12 per rule,
one per person per channel per day, 50 per sender per day, 2 per recipient per day.
The wording is fixed, links are stripped from names, and the sender's number is included.
The stop link uses `PUBLIC_URL`, so it only works if recipients can reach that address.

## How sync works

- The app is offline-first. It uploads changed rows and downloads rows changed since its cursor.
- Each upload names the revision it was edited from. If someone else changed the server row
  meanwhile, the server copy wins and is returned to the device. A device that missed the
  reply to its own upload is recognised, so its newer edit still applies.
- Moving a person to another book moves their whole history in the same step.
- Sending the same row twice changes nothing, so a lost response is safe to retry.
- Money is integer paise. Balances are derived from entries and never stored.
- Expenses, loans and loan payments sync the same way as the ledger, but only to the book's
  owner. Staff receive the ledger and cashbook, never these.
- Only one scheduled collection date per account, and one cashbook row per entry; the newest wins.
- Deletes are soft. Every server-side change is recorded in `audit_log`.
  Deleting an account removes its books and history for good.

## Security measures

- Login codes are stored as keyed hashes, expire in 5 minutes, work once and lock after 5 guesses.
- Resend cooldown of 30 s and 5 codes per number per hour, plus per-address rate limits.
- Session and share tokens are random; only their hashes are stored.
- Every book route checks membership. Non-members get 404.
- Parameterised SQL, validated input, request size limits, security headers, no stack traces in responses.
- Production start-up fails without a strong secret, a real SMS gateway and an https `PUBLIC_URL`.

## Operations

- One line per request is logged (route, status, time, request id); no numbers, ids or tokens.
  `LOG_REQUESTS=false` turns it off. Error responses carry the request id.
- A database backup is written daily to `BACKUP_DIR`, keeping `BACKUPS_TO_KEEP`. To restore,
  stop the server and copy a backup over `DATABASE_PATH` (delete the `-wal` and `-shm` files).
  Upload files are not included.
- Expired sessions, codes and links are removed automatically.
- On an unexpected error the server logs it and exits: run it under a supervisor that restarts it.

## Before going live

- Put it behind TLS and set `TRUST_PROXY=1` behind one reverse proxy.
- Write the SMS gateway adapter behind `SMS_WEBHOOK_URL`. Commercial SMS in India needs
  DLT registration; automatic reminders also need your customers' consent.
- Back up the database file and the upload folder, and restrict access to them (not encrypted).
- Rate limits live in memory and SQLite is a single file: run **one** instance.
- A privacy policy and data-retention rules are yours to define. No independent security review has been done.

## Known limits

- The app does not upload bill photos yet; the endpoint exists.
- Removing a member stops further sync but does not erase the copy already on their phone.
- Moving an account between books is limited to someone who owns both, and other
  members of the old book keep their last copy.
