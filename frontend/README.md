# Saakh

A simple, offline-first money app: who owes you, what you owe, loans and expenses, built with React Native (Expo SDK 58, JavaScript).
It follows the familiar two-button ledger flow of apps such as Khatabook, with its own name,
logo and code. "Saakh" is a working name and has not been trademark-checked.

## Run it

```bash
npm install
npx expo start
```

- **Phone:** install the [Saakh development build](../README.md#development-build-android), then scan the QR code.
  `npx expo start --go` opens it in Expo Go instead, without Google login or push.
- **Browser preview:** press `w`. Use `http://localhost`, because the SQLite web build needs
  cross-origin isolation (headers are set in `metro.config.js`; any web host needs them too).

```bash
npm test      # money, calculator, database and two-device sync tests
npm run lint
```

## What is in it

| Area | Features |
|---|---|
| Overview | What to pay this month, what to collect, loan left, spending, quick actions |
| Loans | Vehicle, home or any monthly loan: due day, late instalments, mark paid, history |
| Expenses | Categories, monthly total and breakdown |
| Khata | Customers and suppliers with their own totals; name, number, email; search, filters, sorting, hide amounts, multiple books |
| Ledger | Gave / received entries, running balance, calculator keypad, amount in words, notes, bill photos |
| Corrections | Edit, delete with undo, change history, recently deleted, archive |
| Collecting | Dates with on-device alerts, automatic SMS or email to the borrower (needs the backend), manual WhatsApp / SMS, UPI QR |
| Cashbook | Daily cash in and out, cash in hand, optional link to ledger entries |
| Reports | Date ranges, activity chart, PDF and CSV |
| Safety | PIN lock, biometrics, JSON backup and restore, erase all data |
| Cloud (optional) | Phone sign-in, sync across phones, staff roles, shareable statement links (needs [`../backend`](../backend)) |
| Look | English and Hindi, light and dark |

## Cloud sync

Start the backend, then open **More → Cloud sync** and enter its address. The default is
`http://localhost:4000` (override with `EXPO_PUBLIC_API_URL`). A phone needs your
computer's network address instead of `localhost`; see the backend README.

## Money rules

- Amounts are integer paise. Floating-point rupees are never stored.
- `balance = gave - received`. Above zero is **to collect**; below zero is **to pay**.
- Balances are always derived from entries, never stored.
- Totals never net "to collect" against "to pay".
- Rows are soft-deleted. Database triggers block hard deletes and keep an append-only audit log.
- Red means you gave / you will get; green means you got / you will give. Both always carry a word or a labelled column.

## Layout

```
src/app/       screens (Expo Router)
src/domain/    pure rules: money, balance, calculator, exports, links
src/db/        schema, repositories, write queue, backup, restore and sync state
src/features/  shared screen pieces
src/services/  device APIs, with .web.js fallbacks
src/ui/        design tokens and components
src/i18n/      English and Hindi
```

## Known limits

- No invoicing or inventory. Bill photos are not synced.
- Automatic reminders are delivered only when the backend runs with a real SMS or email service.
- Loans track a fixed monthly payment. Interest is not calculated.
- Backups exclude bill photos and are not encrypted.
- The PIN locks the screen; the database itself is not encrypted.
- The web preview has no contacts, camera or biometrics, and keeps the PIN in browser storage.
- Face ID and some notification behaviour need a development build, not Expo Go.
- A UPI QR or link never confirms payment. Check the bank app, then record the entry.
- Not yet tested on a physical Android or iOS device.
