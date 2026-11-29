# Build a calmer ledger than Khatabook

Khatabook is a free, ad-supported credit ledger built around one fast loop (pick a person, tap "You Gave" or "You Got", save an amount), with reminders, reports, payments, billing, inventory, staff access and business loans layered on top ([Google Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)). Its balance rule is simple enough to specify exactly: **balance = everything you gave minus everything you got**, where a positive result means the person owes you. Its weak points in public evidence are loan and promotional calls, a crowded home screen, and official artwork that **swaps the meaning of red and green** between screens. [rea.tools](https://rea.tools/) is the website of an open-source reverse-engineering toolkit for coding agents, not a design tool, and this project does not need to install it. The recommended app is an original, offline-first ledger in JavaScript on **Expo SDK 58, React Native 0.88.1 and SQLite**, with its own brand, one money-colour rule and no upsells. Ship the core ledger first, then cashbook and UPI QR, and treat login, sync and shared web statements as a later phase that still needs backend research.

**How to read the evidence.** Nobody installed or used Khatabook for this research. Screens come from store screenshots with mock dates from 2022 to 2024, an official blog from 2020, undated help articles and store listings read on 29 November 2026. Everything under "build specification" and later is our design proposal unless a source is cited.

## Khatabook wins on a two-button ledger and strains trust with upsells

The Android app, "Khatabook Credit Account Book", shows **100M+ downloads**, a 4.5 rating on the Indian storefront, a "Contains ads" label and a 17 November 2026 update ([Google Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)). The iOS app, "Khatabook Vyapar App", rates **4.72 from 127,438 Indian ratings** at version 4.6.22 ([iTunes lookup](https://itunes.apple.com/lookup?id=1488204139&country=in)). The publisher claims 5+ crore (50 million+) users on the same listing.

The current Play description covers per-customer credit tracking, SMS and WhatsApp reminders with payment links, GST and non-GST invoices, inventory with low-stock alerts, a QR for UPI, card and wallet collection, and more than ten regional languages. It leans heavily on loans of **₹10,000 to ₹5,00,000** over 3 to 24 months at 15 to 24% interest, with a 0 to 5% processing fee and daily instalments through lending partners ([Google Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)). The iOS text adds free transaction SMS, automatic backup, multi-phone access, and calling a customer from the app, and states a ₹50,000 loan floor ([iTunes lookup](https://itunes.apple.com/lookup?id=1488204139&country=in)). Older official material also shows multiple books, a business card, a 4-digit app PIN, referral rewards and a daily quiz ([features blog, 2020](https://khatabook.com/blog/khatabook-app-features/)), and cash tracking sits behind an "Open Cashbook" link on the current home mock. No official list separates free from paid features.

Review evidence is small (three featured Play reviews and one App Store page) but points in a clear direction. Two reviews dated 24 November 2026 complain of repeated loan or promotional calls, and one says there is no option to delete the account and personal data. A 16 October 2026 review calls the app good overall but asks for moving customers between books, full database import and export, properly hidden customers and a working dark mode ([Google Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)). App Store users praise simplicity, reminders, reports, backup and local languages, while individual reviews ask for barcode billing (2025) and per-entry currency (2024), and one from 2021 reports back-dated entries appearing out of order ([App Store reviews](https://apps.apple.com/in/app/id1488204139?see-all=reviews&platform=iphone)). The complaints are the opening: **no loan marketing, self-serve erasure, full export and date-correct ledgers** are concrete differentiators.

Competitors show where to grow after the ledger works. OkCredit advertises offline use, cloud backup and payments that settle the ledger automatically ([OkCredit](https://play.google.com/store/apps/details?id=in.okcredit.merchant&hl=en_IN&gl=IN)). Vyapar leads with invoicing, stock and expenses ([Vyapar](https://play.google.com/store/apps/details?id=in.android.vyapar&hl=en_IN&gl=IN)). myBillBook adds barcodes, staff roles and a ₹399 yearly plan ([myBillBook](https://play.google.com/store/apps/details?id=com.valorem.flobooks&hl=en_IN&gl=IN)). These are the vendors' own claims, untested.

## Public screenshots reveal the screens, flows and balance maths

### Navigation and main screens

Store screenshots show a bottom bar of **Home, Money and More** ([iTunes lookup](https://itunes.apple.com/lookup?id=1488204139&country=in)), where 2020 images show only Home and More. Home has a book switcher in the top bar, Customers and Suppliers tabs, and a Staff link. A summary card shows "You will get", "You will give" and "Online Collections" above report and cashbook links. Below it come name-or-number search, Bulk Reminder, chips for All, Due Today and Upcoming, Filter and PDF buttons, then rows with an initials avatar, last-activity time, a coloured amount and sometimes a Request or Pay action. A floating "Add Customer" pill sits bottom right, and amounts use Indian digit grouping ([Google Play screenshots](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)).

The party ledger is the product's core. Its header carries the name, a Customer tag, a settings hint and a call button. A balance card offers a collection date, followed by Report, Payment, Reminder and SMS actions. Entries are full-width cards under date separators in three columns (entry, You Gave, You Got), each with timestamp, running balance and note. Two equal buttons, **red "You Gave ₹" and green "You Got ₹"**, stay pinned at the bottom ([Google Play screenshots](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)). The 2020 entry screen repeats amount and person in its title, offers a calculator keypad with memory and percent keys, takes an optional note, date and bill photo, and colours the Save button by direction. Entry details then offer Edit, Delete and Share ([2020 screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/khatabook-app-features-2.webp)).

The remaining observed screens are onboarding with a language selector and trust seal, a grid of native-script language cards ([iTunes lookup](https://itunes.apple.com/lookup?id=1488204139&country=in)), a reminder bottom sheet with a message preview, invoice templates, a products and services list with stock in and out buttons, and a loan offer ([Google Play screenshots](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)). Reports in 2020 offered date range, entry filter, net balance, totals, Download and Share ([report screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/features-of-khatabook-4.webp)).

**Not observed at all:** the current Money and More tabs, supplier forms and ledger, cashbook, staff, bill and item forms, OTP, app lock, backup, PDF layout and the current entry-detail screen.

### Flows and rules

The 2020 first run is phone OTP, language choice, a default book, then customers and entries ([features blog](https://khatabook.com/blog/khatabook-app-features/)). Adding a customer needs a name, with the number optional or picked from contacts ([help](https://khatabook.com/help/en-us/category/X1IofBAAACQAT1tS/)), and recording an entry takes three steps: open the person, tap a direction, enter an amount and save ([help](https://khatabook.com/help/en-us/category/X1iHfRAAACQAa4db/)). Tapping the header name opens settings with name, number, address and delete ([help](https://khatabook.com/help/en-us/category/X1icnxAAACQAa-eB/)). Pending balances unlock WhatsApp or SMS reminders ([help](https://khatabook.com/help/en-us/category/X1icohAAAC1Ka-eR/)) and a collection date that triggers automatic reminders the day before and on the day ([help](https://khatabook.com/help/en-us/category/X1ic1BAAAGYIa-h4/)). A per-customer toggle sends free transaction SMS ([help](https://khatabook.com/help/en-us/category/X1icoxAAACQAa-ec/)). The 2020 customer filter covered receivable, payable and settled, with sorting by recency, age, amount and name ([benefits blog](https://khatabook.com/blog/khatabook-app-benefits/)). Deleting a whole book requires typing its name ([screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/features-of-khatabook-app-14.webp)).

The maths checks out against Khatabook's own iOS mock-up: gave 450, got 250, gave 155 and got 75 produce running balances of **450, 200, 355 and 280**, headed "You will get ₹280", newest entry on top ([iTunes lookup screenshots](https://itunes.apple.com/lookup?id=1488204139&country=in)). Other mock-ups contain numbers that do not add up, so only this sequence is relied on. Settle-up, undo, edit history, amount limits, future dates, calculator precedence and offline sync conflicts are undocumented in what we read. The specification below decides most of these itself.

## Red and green change meaning between screens, the clearest design opening

The app uses blue chrome (about #0652AD), white cards on cool grey, red and green money figures and a crimson add button ([Google Play screenshots](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)). The website runs a separate red #C82128 and yellow #FEC855 theme with Source Sans Pro and Noto Sans ([site bundle](https://khatabook.com/kbwebsite/assets/_next/static/chunks/pages/_app-28a2117651382fb8.js)). App colours here were sampled from compressed marketing images and are approximations, not official tokens.

In current Play artwork, ledger and list rows show money owed to you in **red**, while the home summary shows "You will get" in **green** ([Google Play screenshots](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)). The website art repeats the green summary over red rows ([website image](https://khatabook-assets.s3.ap-south-1.amazonaws.com/common/images/hand_holding_phone_1.png)), and older iOS art uses a red summary ([App Store](https://apps.apple.com/in/app/khatabook-vyapar-app/id1488204139)). The live app may differ. The two sampled summary colours also have nearly identical luminance (1.01:1), white on the sampled green button reaches only 3.52:1, and grey iOS metadata sits near 2.61:1. WCAG requires that [colour never be the only carrier of meaning](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).

The strengths deserve borrowing: the answer sits at the top of each screen, the main action is two large thumb-zone buttons, column position separates gave from got much like a paper register, and icons carry labels. Our inference is that the weak points come from accumulation: coins, staff, bulk reminders, chips, per-row actions and a floating button compete on one screen, and tiny uppercase headings lose their force in Devanagari.

Do not reuse Khatabook's name, red book logo, tagline "Business hua Easy", illustrations or photography, and stay away from its blue-amber-crimson and red-yellow combinations. Write original copy too. This is a design precaution, not legal advice, and trademark and terms-of-service questions were not researched.

## rea.tools reads code, so borrow its method and skip the install

[REA, "Reverse Engineer Anything"](https://github.com/morluto/rea/blob/main/README.md), is an MIT-licensed MCP server and command-line tool (npm package `rea-agents`) that lets a coding agent inspect software without its source. The agent asks about a feature, REA returns code references, evidence and unknowns, and the agent explains or rebuilds. Its [supported targets](https://github.com/morluto/rea/blob/main/docs/reference/supported-targets.md) include native binaries, Electron apps, websites and Android APKs. The repository dates from April 2026 and showed about **482,000 stars** when we queried the [GitHub API](https://api.github.com/repos/morluto/rea) on 29 November, with release [6.10.1](https://api.github.com/repos/morluto/rea/releases) on 20 November. One review notes extremely fast star growth, doubts that every star reflects use, and relays second-hand tests finding accurate citations but incomplete coverage ([AgentConn](https://agentconn.com/blog/rea-reverse-engineering-agent)). We found no paid tier, though a coding agent and some commercial analysis engines cost money.

For reference only, setup is `npx rea-agents@latest setup` on Node 22.23.4+, 24.22.1+ or 26.12.1+ ([get started](https://rea.tools/get-started/)). This Mac runs Node 24.3.0, which is enough for Expo but below REA's floor. Nothing was installed or run. REA is [not a sandbox](https://github.com/morluto/rea/blob/main/SECURITY.md), runs with your account's permissions, and passes results to your agent's model provider. Its [disclaimer](https://github.com/morluto/rea/blob/main/DISCLAIMER.md) refuses support for "copying proprietary software or reproducing its protected code and assets" and leaves authorisation to the user. We found no documented design-token or UI-teardown output, and decompiled Android code would not become React Native screens.

What transfers is the discipline in REA's [investigation skill](https://github.com/morluto/rea/blob/main/.agents/skills/reverse-engineer-anything/SKILL.md): start from specific questions, trace one behaviour end to end, separate observation from inference and unknown, then rebuild and test. Applied here, public behaviour becomes a rule, the rule becomes a test, and every visual choice is our own.

## Build specification: one money rule across fifteen screens

No product name is proposed; use the codename `ledger-app` until naming clearance. The design direction is **"Ink and Paper"**: aubergine-indigo ink, warm paper neutrals, a marigold accent and a rust and teal money pair.

### Money semantics and balance rules

**Rust means "gave" and the "to collect" balance it creates. Teal means "received" and the "to pay" balance.** This follows the ledger and row convention in Khatabook's artwork, which eases switching. Some users will read green as "money coming to me", so test this rule with shop owners before locking it. Rust and teal are almost equally bright (1.05:1 light, 1.14:1 dark), so words are mandatory. Entries and entry buttons add an arrow (up for gave, down for received) and keep fixed positions; balances use words without arrows, to avoid implying the wrong direction of movement. Settled is neutral grey with a tick, and errors use a separate crimson with an icon.

| Meaning | Stored value | English | Hindi | Supplier wording |
|---|---|---|---|---|
| Money or goods out | `GAVE` | I gave | दिया | Payment / भुगतान |
| Money or goods in | `GOT` | I received | मिला | Purchase / ख़रीद |
| Balance above zero | derived | To collect | लेना है | same |
| Balance below zero | derived | To pay | देना है | same |
| Balance zero | derived | Settled | हिसाब बराबर | same |

Supplier labels change words only: a purchase on credit is `GOT`, a payment is `GAVE`, and positions never move. An older, unverified aggregator summary reports that users found "You gave / You got" confusing for suppliers ([AppGrooves](https://appgrooves.com/android/com.vaibhavkalpe.android.khatabook/khata-book-udhar-bahi-khata-credit-ledger-account/khatabook-business-apps)).

| Rule | Specification |
|---|---|
| Money storage | Positive integer paise; direction carries the sign; never floating-point rupees |
| Party balance | Sum of `GAVE` minus sum of `GOT` over non-deleted entries, never stored as truth |
| Totals | For the active tab, sum positive balances into "To collect" and absolute negatives into "To pay"; do not net them |
| Ordering | Compute running balance by entry date, creation time, then ID; display newest first with an oldest-first toggle |
| Dates | Store the local calendar date as `YYYY-MM-DD` (not a UTC conversion); default today; block future dates |
| Opening balance | Ordinary entry flagged `is_opening`: "they owe me" is `GAVE`, "I owe them" is `GOT` |
| Calculator | `+ − × ÷` with normal precedence, round half up to paise, disable Save on divide-by-zero or a result of zero or less; no memory or percent keys |
| Edit and delete | Soft delete with Undo, audit every change, show an "Edited" tag; party deletion shows the balance first; book deletion requires its name |
| Archive | Only settled parties can be archived; a new entry restores them; the archived list sits behind app lock |
| Due dates | Next week (+7), next month (+30) or calendar; with a positive balance, show Overdue, Due today or Upcoming; settling closes the date |
| Duplicates | Phone is optional; warn on a duplicate within a book but allow it |

### Screens and flows

Phase 1 uses two labelled tabs, **Parties and More**, and Phase 2 adds Cashbook between them. Entry is a full-screen modal because the keypad needs the height. Short tasks use Expo Router form sheets, which on Android allow at most three heights and no native header or nested stack ([modals](https://docs.expo.dev/router/advanced/modals/)).

| # | Screen and route under `app/` | Contents and behaviour |
|---|---|---|
| 1 | Language, `onboarding/language` | English and Hindi cards in native script, defaulting to device locale |
| 2 | Book setup, `onboarding/business` | Business name only, one line on local storage and privacy; no login in version one |
| 3 | Parties, `(tabs)/parties` | Book name, Customers and Suppliers segments, two-total card with hide toggle, report link, search, All, Due and Upcoming chips, rows, labelled Add button that never covers amounts |
| 4 | Add party, `party/new` | Name required; phone, contact picker and opening balance optional; Save opens the ledger |
| 5 | Ledger, `party/[id]` | Balance hero, due-date row, Statement, Remind and Call actions, date headers, column ledger with note, photo and running balance, pinned Gave and Received buttons |
| 6 | Entry, `txn/new` | Title naming person and direction, large amount, amount in words, keypad; note, date and photo chips; Save repeats verb and amount |
| 7 | Entry detail, `txn/[id]` | Amount, running balance, photo, change history; Edit, Delete, Share |
| 8 | Party settings, `party/[id]/settings` | Name, phone, address, reminder language, archive, delete |
| 9 | Reminder sheet, `sheets/reminder` | Exact message preview; WhatsApp, SMS and system share; enabled only when balance is positive |
| 10 | Due-date sheet, `sheets/due-date` | Three presets and clear |
| 11 | Sort and filter, `sheets/filter` | To collect, to pay, settled; recent, oldest, highest, lowest, name |
| 12 | Statement, `report` | Party or whole book; date range, direction filter, opening balance, totals, net, PDF and CSV |
| 13 | More, `(tabs)/more` | Business profile, language, theme, lock, backup, about, erase all data |
| 14 | Lock, `lock` | PIN entry with retry delay |
| 15 | Backup, `backup` | Export, restore, age of last backup, plain warning that version one excludes photos |

The first run goes language, book name, empty Parties screen, Add party, first entry. The daily loop is search, open, tap a direction, type, Save, with a light haptic on keys and a success haptic on save. Collection is open party, set date, receive a local notification the day before and on the day, then review the message and send it. Unlike Khatabook's automatic customer reminders, version one **reminds the merchant**, who presses send, because there is no server. Each empty state gets one original line drawing, one sentence and one action, with distinct versions for no parties, no entries, no search match (offering to add the typed name) and settled.

### Ink and Paper design tokens

| Token | Light | Dark |
|---|---|---|
| `bg` | #F7F5F0 | #111016 |
| `surface` / `surface2` | #FFFFFF / #EFECE4 | #1A1921 / #24222D |
| `text` / `text2` / `text3` | #1B1A22 / #514E5C / #686473 | #EEEBF5 / #C3BFCE / #A09CAD |
| `outline` / `divider` | #8A8594 / #E4E0D8 | #787387 / #302E3A |
| `primary` / `onPrimary` | #3B2F6B / #FFFFFF | #BFB2F5 / #1F1646 |
| `primaryContainer` / `onPrimaryContainer` | #E7E2F6 / #251C4A | #352B60 / #E7E2F6 |
| `accent` (text and icon) | #8A5A00 | #F2C46B |
| `accentFill` / `onAccentFill` | #F2B544 / #241700 | #F2B544 / #241700 |
| `gave` / `gaveContainer` | #A93C0C / #FCE9DF | #FF9D70 / #3A2016 |
| `got` / `gotContainer` | #00695C / #DDF1EC | #6FD3C0 / #10302B |
| `onMoney` | #FFFFFF | #1A0F0A |
| `error` | #A8123E | #FF8FAB |
| `scrim` | #111016 at 48% | #000000 at 60% |

We computed WCAG contrast for the main text and fill pairs. Body and metadata text on surfaces range from **4.86:1 to 17.25:1**, money colours on surfaces measure 6.29 and 6.61 in light mode and 8.56 and 9.76 in dark, and control outlines exceed 3:1. Divider and scrim were not checked. Light-mode money colours miss a 7:1 stretch goal, so set amounts at 18 or larger in SemiBold.

Use **IBM Plex Sans Devanagari** for Latin, Devanagari and the rupee sign: its digits are equal-width by default ([font file](https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexsansdevanagari/IBMPlexSansDevanagari-Regular.ttf)), so columns align without font features. Mukta, the other candidate, has proportional digits by default. Other Indian scripts need separate font checks.

| Style | Size / line height | Weight | Use |
|---|---|---|---|
| `amountHero` | 40 / 52 | 600 | Keypad and balance |
| `headline` | 28 / 40 | 600 | Screen headings |
| `titleL` | 22 / 32 | 600 | App bar and sheets |
| `titleM` | 18 / 28 | 600 | Party name, row amount |
| `body` / `bodySmall` | 17 / 26 and 15 / 24 | 400 | Reading and notes |
| `button` | 16 / 24 | 600 | Sentence case |
| `label` | 13 / 20 | 500 | Metadata, the smallest size |

Spacing steps are 2, 4, 8, 12, 16, 20, 24, 32, 40 and 48, with a 16 screen gutter and 16 card padding. Radii are 6, 10, 14, 20 and 28 (sheet top), plus full pills. Minimum touch target is 48, party rows at least 72, avatars 44, money buttons 56 to 60 with a 12 gap, and keypad keys at least 64 high; this meets [Android's 48 dp](https://support.google.com/accessibility/android/answer/7101858?hl=en) and [Apple's 44 pt default](https://developer.apple.com/design/human-interface-guidelines/accessibility). Light elevation is a divider at level zero, then ink-coloured shadows (RGB 27, 26, 34) with offset and blur of `0 1 3`, `0 4 12` and `0 12 32` at 8%, 10% and 16% opacity; dark mode steps up surface tone with a border. Motion runs 100 ms for press, 150 for chips, 200 for fades and sheet exit, 300 for screens with `bezier(0.2,0,0,1)`, 350 for sheet entry with `bezier(0.05,0.7,0.1,1)`, and never more than 600 in the entry flow.

Premium here means certainty: aligned figures, restrained colour, designed dark mode and motion only where it reassures, which matches agency opinion on 2026 fintech design ([Wandr](https://www.wandr.studio/blog/fintech-design-trends-2026)). Support 200% text scaling with wrapping rows, honour reduced motion, follow the [system theme](https://developer.apple.com/design/human-interface-guidelines/dark-mode) by default, give Devanagari generous line height and avoid all capitals. Low-literacy research found graphical interfaces produced better mobile-banking completion than text ones ([Microsoft Research](https://www.microsoft.com/en-us/research/publication/designing-mobile-interfaces-for-novice-and-low-literacy-users/)), so pair every icon with a word and consider spoken confirmation later. Keep ads, pop-ups and promotions off money screens.

## Expo SDK 58 and SQLite cover version one without a server

### Versions and setup

Expo 58.1.0 is current and pins React 19.3.0 and React Native 0.88.1 ([Expo versions API](https://api.expo.dev/v2/versions/latest)). It requires Node 22.13+, 24.3+ or 26+ ([changelog](https://expo.dev/changelog/sdk-58)), and Expo Go for SDK 58 is on the [App Store](https://itunes.apple.com/lookup?id=982107779&country=in) (iOS 16.4+). This Mac has Node 24.3.0, npm 11.4.2, `adb` and only Apple's command-line tools, so develop in Expo Go and do not depend on local iOS builds. Expo Go reportedly [requires login](https://expo.dev/changelog/expo-go-57-login) in both the CLI and the app.

| Concern | Package and version ([SDK pins](https://unpkg.com/expo@58.1.0/bundledNativeModules.json), [npm](https://registry.npmjs.org/)) | Note |
|---|---|---|
| Navigation | `expo-router` ~58.0.33 | JavaScript tabs with a custom bar |
| Data | `expo-sqlite` ~58.0.18 | Plain SQL; settings in `expo-sqlite/kv-store` |
| UI state | `zustand` 5.1.0 | Never mirrors ledger rows |
| Motion | `react-native-reanimated` 4.7.1, `react-native-worklets` 0.13.0, `react-native-gesture-handler` ~3.3.0 | npm latest is newer; keep the pins |
| Keyboard, lists, vectors | `react-native-keyboard-controller` 1.22.7, `@shopify/flash-list` ~2.3.2, `react-native-svg` 15.16.0 | |
| Icons and font | `lucide-react-native` 1.84.0, `@expo-google-fonts/ibm-plex-sans-devanagari` 0.4.1 | One stroke icon style |
| Language | `i18next` 27.2.10, `react-i18next` 18.0.3, `expo-localization` ~58.0.5 | English and Hindi JSON |
| PDF and sharing | `expo-print` ~58.0.9, `expo-sharing` ~58.0.24, `expo-file-system` ~58.0.15 | |
| Device | `expo-contacts` ~58.0.11, `expo-sms` ~58.0.3, `expo-notifications` ~58.1.10, `expo-image-picker` ~58.0.10 | |
| Security | `expo-local-authentication` ~58.0.3, `expo-secure-store` ~58.0.3, `expo-crypto` ~58.0.9 | |
| QR (Phase 2) | `react-native-qrcode-svg` 6.3.56 | |
| Tests | `jest-expo` ~58.0.16 | Domain functions first |

```bash
npx create-expo-app@latest ledger-app --template blank@sdk-58
cd ledger-app
npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar
npx expo install react-dom react-native-web
npx expo install expo-sqlite expo-crypto expo-file-system expo-sharing expo-print expo-document-picker \
  react-native-reanimated react-native-worklets react-native-gesture-handler react-native-keyboard-controller \
  expo-haptics expo-font react-native-svg expo-image expo-image-picker expo-contacts expo-sms \
  expo-local-authentication expo-secure-store expo-localization expo-notifications expo-splash-screen \
  expo-system-ui @react-native-community/datetimepicker @shopify/flash-list
npm install zustand i18next react-i18next react-native-qrcode-svg lucide-react-native \
  @expo-google-fonts/ibm-plex-sans-devanagari
npx expo-doctor@latest
npx expo login && npx expo start
```

Then delete `App.js` and `index.js`, set `"main": "expo-router/entry"`, create `app/_layout.js`, and add `"scheme": "ledgerapp"`, the `expo-router` plugin and `"web": {"bundler": "metro", "output": "single"}` to `app.json` ([router installation](https://docs.expo.dev/router/installation/)). Always add native libraries with `npx expo install`. Skip MMKV, which [needs a prebuild](https://github.com/mrousavy/react-native-mmkv); `victory-native` 43, whose [peer dependency name](https://registry.npmjs.org/victory-native) differs from Expo's Skia package; and new use of [`@expo/vector-icons`](https://docs.expo.dev/guides/icons/), slated for deprecation. SDK 58 runs [only the New Architecture](https://docs.expo.dev/guides/new-architecture/) and removed older router and React Native APIs, so check old tutorials against the [changelog](https://expo.dev/changelog/sdk-58). Reanimated needs [no manual Babel configuration](https://docs.expo.dev/versions/v58.0.0/sdk/reanimated/).

### Code structure

Keep route files thin, let only repositories touch SQL, keep rules pure, and send every write through one serialised queue that wraps a transaction and signals queries to refresh.

```text
app/            routes only
src/db/         migrations.js, writeQueue.js, repos/{partyRepo,txnRepo,cashbookRepo}.js
src/domain/     money.js, balance.js, calculator.js, upi.js, statementHtml.js, validators.js
src/features/   hooks and components per feature
src/services/   share.js, reminders.js, backup.js, contacts(.web).js, lock(.web).js
src/ui/         theme.js, haptics.js, Text, Money, Button, Sheet
src/store/      active book, language, theme, lock state
src/i18n/       index.js, en.json, hi.json
```

Format money without relying on Hermes `Intl`, which is [partial](https://formatjs.github.io/docs/guides/react-native-hermes). These helpers ran correctly under Node; `parseRupees` accepts zero, so the validator must reject it.

```js
export function parseRupees(input) {
  const m = /^(\d{1,11})(?:\.(\d{0,2}))?$/.exec(String(input).replace(/,/g, '').trim());
  return m ? Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0')) : null;
}
export function formatINR(paise) {
  const sign = paise < 0 ? '-' : '', abs = Math.abs(paise);
  const r = String(Math.floor(abs / 100)), f = String(abs % 100).padStart(2, '0');
  const rest = r.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${sign}₹${rest ? rest + ',' : ''}${r.slice(-3)}${f === '00' ? '' : '.' + f}`;
}
```

### Data model

The hierarchy is book, parties, entries, with cashbook, reminders and an append-only audit log. Client-generated UUIDs, `version`, `updated_at` and `deleted_at` prepare for later sync. This schema, its balance queries and the delete guards passed a test on local SQLite 3.49.1; Expo's bundled SQLite still needs the same test.

```sql
PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;
CREATE TABLE business (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT, address TEXT, upi_vpa TEXT,
  logo_path TEXT, currency TEXT NOT NULL DEFAULT 'INR',
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER);
CREATE TABLE party (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id),
  kind TEXT NOT NULL CHECK (kind IN ('CUSTOMER','SUPPLIER')), name TEXT NOT NULL, phone TEXT, address TEXT,
  photo_path TEXT, reminder_lang TEXT, version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, archived_at INTEGER, deleted_at INTEGER);
CREATE TABLE txn (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id),
  party_id TEXT NOT NULL REFERENCES party(id),
  direction TEXT NOT NULL CHECK (direction IN ('GAVE','GOT')),
  amount_paise INTEGER NOT NULL CHECK (typeof(amount_paise)='integer' AND amount_paise > 0),
  entry_date TEXT NOT NULL, note TEXT, attachment_path TEXT, is_opening INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER);
CREATE TABLE cashbook_entry (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id),
  direction TEXT NOT NULL CHECK (direction IN ('IN','OUT')),
  amount_paise INTEGER NOT NULL CHECK (typeof(amount_paise)='integer' AND amount_paise > 0),
  mode TEXT NOT NULL CHECK (mode IN ('CASH','ONLINE')), category TEXT, note TEXT, entry_date TEXT NOT NULL,
  source_txn_id TEXT REFERENCES txn(id), version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER);
CREATE TABLE reminder (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id),
  party_id TEXT NOT NULL REFERENCES party(id), due_date TEXT,
  channel TEXT CHECK (channel IN ('WHATSAPP','SMS','LOCAL')),
  status TEXT NOT NULL CHECK (status IN ('SCHEDULED','OPENED','DONE','CANCELLED')),
  amount_paise_snapshot INTEGER, notification_id TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER);
CREATE TABLE audit_log (seq INTEGER PRIMARY KEY AUTOINCREMENT, entity TEXT NOT NULL, entity_id TEXT NOT NULL,
  action TEXT NOT NULL, before_json TEXT, after_json TEXT, at INTEGER NOT NULL);

CREATE INDEX ix_party ON party(business_id, kind) WHERE deleted_at IS NULL;
CREATE INDEX ix_txn_party ON txn(party_id, entry_date, created_at) WHERE deleted_at IS NULL;
CREATE INDEX ix_txn_day ON txn(business_id, entry_date) WHERE deleted_at IS NULL;
CREATE INDEX ix_cash_day ON cashbook_entry(business_id, entry_date) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX ux_cash_source ON cashbook_entry(source_txn_id)
  WHERE source_txn_id IS NOT NULL AND deleted_at IS NULL;
CREATE UNIQUE INDEX ux_due ON reminder(party_id) WHERE status = 'SCHEDULED' AND deleted_at IS NULL;

CREATE TRIGGER txn_audit_i AFTER INSERT ON txn BEGIN
  INSERT INTO audit_log(entity, entity_id, action, after_json, at) VALUES ('txn', NEW.id, 'CREATE',
    json_object('business_id',NEW.business_id,'party_id',NEW.party_id,'direction',NEW.direction,
      'amount_paise',NEW.amount_paise,'entry_date',NEW.entry_date,'note',NEW.note,'version',NEW.version),
    NEW.created_at);
END;
CREATE TRIGGER txn_audit_u AFTER UPDATE ON txn BEGIN
  INSERT INTO audit_log(entity, entity_id, action, before_json, after_json, at) VALUES ('txn', OLD.id,
    CASE WHEN OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN 'DELETE'
         WHEN OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN 'RESTORE' ELSE 'UPDATE' END,
    json_object('business_id',OLD.business_id,'party_id',OLD.party_id,'direction',OLD.direction,
      'amount_paise',OLD.amount_paise,'entry_date',OLD.entry_date,'note',OLD.note,'version',OLD.version),
    json_object('business_id',NEW.business_id,'party_id',NEW.party_id,'direction',NEW.direction,
      'amount_paise',NEW.amount_paise,'entry_date',NEW.entry_date,'note',NEW.note,'version',NEW.version),
    NEW.updated_at);
END;
CREATE TRIGGER txn_no_delete BEFORE DELETE ON txn BEGIN SELECT RAISE(ABORT,'soft delete only'); END;
CREATE TRIGGER audit_no_update BEFORE UPDATE ON audit_log BEGIN SELECT RAISE(ABORT,'append only'); END;
CREATE TRIGGER audit_no_delete BEFORE DELETE ON audit_log BEGIN SELECT RAISE(ABORT,'append only'); END;
```

A due date is the party's single `SCHEDULED` reminder row, whose `notification_id` holds a JSON array of both notification IDs; each send adds a separate `OPENED` row. Add matching insert and update audit triggers for parties and cashbook rows. The Parties query and the ledger query are:

```sql
SELECT p.id, p.name,
  COALESCE(SUM(CASE t.direction WHEN 'GAVE' THEN t.amount_paise WHEN 'GOT' THEN -t.amount_paise END),0) AS balance_paise,
  MAX(t.created_at) AS last_activity
FROM party p LEFT JOIN txn t ON t.party_id = p.id AND t.deleted_at IS NULL
WHERE p.business_id = ? AND p.kind = ? AND p.deleted_at IS NULL AND p.archived_at IS NULL
GROUP BY p.id ORDER BY COALESCE(MAX(t.created_at), p.created_at) DESC;

SELECT *, SUM(CASE direction WHEN 'GAVE' THEN amount_paise ELSE -amount_paise END)
  OVER (ORDER BY entry_date, created_at, id) AS running_paise
FROM txn WHERE party_id = ? AND deleted_at IS NULL
ORDER BY entry_date DESC, created_at DESC, id DESC;
```

Apply report date filters in an outer query so opening balances stay correct. Use numbered, never-edited migrations tracked with [`PRAGMA user_version`](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/). Cash in hand is cash `IN` minus cash `OUT`; link a cashbook row to an entry only through an explicit "money changed hands" toggle (`GAVE` maps to `OUT`, `GOT` to `IN`), and update both in one transaction.

Backup is versioned JSON with a checksum, including deleted rows and the audit log. Restore into a fresh database, load data **before** creating triggers (otherwise restored rows write duplicate audit records), compare party balances, and keep the old copy until they match. CSV needs a UTF-8 byte-order mark and protection against cells starting with `=`, `+`, `-` or `@`, while leaving numeric amounts numeric. "Erase all data" must delete the database file, photos, PIN and scheduled notifications, since the guards block row deletion.

### Device services and their limits

Reminders open `https://wa.me/<country code and number>?text=<encoded message>` ([WhatsApp](https://whatsapp.com/faq/en/general/26000030)), defaulting ten-digit numbers to 91, or the SMS composer. Android [always reports the SMS result as unknown](https://docs.expo.dev/versions/v58.0.0/sdk/sms/), so record "opened", never "delivered". Write original copy such as "Hello {name}, {business} shows ₹{amount} pending as of {date}." Statements are escaped HTML turned into PDF with [expo-print](https://docs.expo.dev/versions/v58.0.0/sdk/print/) and shared through the system sheet; test Hindi rendering and page breaks. Local notifications work in Expo Go, but [Android push does not](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/). Copy picked photos into permanent app storage and save relative paths. Contacts use the [new class-based API](https://docs.expo.dev/versions/v58.0.0/sdk/contacts/).

For UPI in Phase 2, build `upi://pay` with `pa`, `pn`, `cu=INR` and optional `am` and `tn`, following a [2017 draft of the NPCI linking specification](https://www.labnol.org/files/linking.pdf). A developer who sells a related tool says apps now [block link payments to personal UPI addresses](https://dev.to/ezyupi/the-upi-link-format-build-a-upi-payment-qr-without-a-gateway-1n26). We found no official circular, so show a QR plus copyable UPI ID, test with real apps, and never mark an entry paid automatically.

The PIN is a salted hash in SecureStore with a retry delay, locking at launch and after time in the background. Face ID is [unavailable in Expo Go](https://docs.expo.dev/versions/v58.0.0/sdk/local-authentication/), and the database is unencrypted there, so the lock is a screen gate only. Web is a layout preview: [biometrics](https://docs.expo.dev/versions/v58.0.0/sdk/local-authentication/), [SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/), contacts and SMS lack web support. SQLite on web also needs WebAssembly asset support and [cross-origin isolation headers](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/); preview on `localhost` and check `crossOriginIsolated`.

```js
// metro.config.js
const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('wasm');
config.server.enhanceMiddleware = (mw) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  mw(req, res, next);
};
module.exports = config;
```

## Ship the ledger first, then cashbook, then cloud

| Phase | Scope | Done when |
|---|---|---|
| 0. Prove the stack | Scaffold, theme tokens, fonts, SQLite migration, form sheet, PDF share, QR render | SQLite works on a phone and web; ₹ and Hindi render; sheet and PDF work on a phone |
| 1. Core ledger | Screens 1 to 15, English and Hindi, light and dark, reminders, due-date notifications, PIN, backup and CSV | Acceptance tests pass offline; restore reproduces every balance |
| 2. Daily extras | Cashbook tab, multiple books, move party between books, UPI QR, business card, guided one-by-one bulk reminders, backup with photos, biometrics in a development build | Cash totals reconcile; moving a party preserves history and totals |
| 3. Connected service | OTP login, sync and multi-device, shareable read-only statement links, automatic SMS, staff roles | Starts only after backend, security, messaging-rule and privacy research |

Loans, coins, quizzes and ads are excluded. GST billing and inventory are separate product decisions that need tax research not done here.

Phase 1 money tests start from Khatabook's observed arithmetic and extend it to edits our rules must survive; all four balance sequences below passed in the SQLite check.

| Step | Expected running balances, oldest first (₹) | Header |
|---|---|---|
| Gave 450, received 250, gave 155, received 75 on successive days | 450, 200, 355, 280 | To collect ₹280 |
| Delete the 250 entry | 450, 605, 530 | To collect ₹530 |
| Undo | 450, 200, 355, 280 | To collect ₹280 |
| Add received 500 dated before the first | −500, −50, −300, −145, −220 | To pay ₹220 |

Add tests for exact settlement, decimals, a zero or negative input, `123456700` paise showing as ₹12,34,567, totals that keep receivables and payables separate, and a backup round trip. Before release, check greyscale, colour-vision simulation, 200% Hindi text and outdoor glare, and watch **five to eight shop owners** add a person, record both directions, fix a mistake and send a reminder.

## Conclusion

The teardown changes what "premium" should mean for this product. Khatabook's ledger loop is already good, so adding taps or decoration to it would lose. The room to win is in **trust and consistency**: a money rule that holds on every surface, balances that stay correct after back-dating, data users can export and erase, and screens that never sell them a loan. Those are mostly decisions in the schema and the design tokens, which makes them cheap now and expensive to retrofit.

Three bets remain unproven. Rust-for-collect may clash with users' instinct that green means incoming money; a first release without cloud sync leaves data safety dependent on manual backup, which weighs heavily against an incumbent advertising automatic backup; and nothing here has run on a phone in Expo. Test the colour rule on a clickable prototype, make backup age impossible to miss, and finish Phase 0 before polishing screens. If anyone later installs Khatabook with dummy data, its Money and More tabs, supplier ledger and PDF layout are the observations most likely to change this specification.
