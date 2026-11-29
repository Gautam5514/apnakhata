# Khatabook visual design and UX teardown, with premium directions for an original ledger app

## What do the official store screenshots and website show (visual language and screen layouts)?

### Takeaway
Khatabook's app is a utilitarian, Material-style ledger: deep blue app bars (about #0652AD), white cards on cool grey, red/green money columns, outline blue icons, a crimson "Add Customer" pill and two large bottom buttons ("YOU GAVE" / "YOU GOT"). The website and marketing use a separate red-and-yellow brand theme (#C82128 / #FEC855) with flat shopkeeper illustrations.

### Cited Findings

**Method note (verified vs inferred).** Screen descriptions below come from viewing the 8 Google Play and 4 Apple App Store screenshot images and one website image, downloaded on 29 Nov 2026. App hex values were pixel-sampled from those compressed marketing images, so treat them as accurate to within a few units. They are not official brand tokens. Website theme values were read from the site's public JavaScript.

**Sources used for screenshots** (shorthand used below)
- P1 home [image](https://play-lh.googleusercontent.com/RKKwlw8cHkvPPLRsEmLaoPsU0_kO4Iw1bBaeVk4WFNnQOKx1D8lKnK3zC64xdQPvzo_6E11O6UvDwAPpRC4kqA=h1600-rw); P2 party ledger [image](https://play-lh.googleusercontent.com/0r8dpZUguyyyfLo_cM3q75Rjdg2CdRcekqzIceCSASltT-yW7IfvR9jiuWz-JR2jBA_Ymolfd4BZzV9x3QO5sY4=h1600-rw); P3 reminder sheet [image](https://play-lh.googleusercontent.com/dc8ORtJckGBrguziyRZzmxJbVcD8O69ihm_d7k0x6bRzoPOFBHN76cD5phgOhUCDDVz7va1Mcp9zaxhUFv22=h1600-rw); P4 invoice [image](https://play-lh.googleusercontent.com/xdeESwEfIEboR6UwBclBW673_B7WsFs_QK4Dnnoq_GAuKUeSx1oTs9lTNYKAhTzw9ki2HKnDxQcQ_GXMhweyuok=h1600-rw); P5 loan offer [image](https://play-lh.googleusercontent.com/j0Ze0aNWSlzRkb28xrHbkB-1dJsQMxz--LJvF6puWCdJbGPedC24ZeAyMBBxUsb967r8Sir0a7yQztujRsot=h1600-rw); P6 inventory [image](https://play-lh.googleusercontent.com/1rQZueO664ABMwWR2aEuKJa_hJTeMsLSEIsWZiXJiBMKrY9m3Y9LK58yCCa9hpOkeZZbYrVk3yb14MREXS_ekA=h1600-rw); P7 language [image](https://play-lh.googleusercontent.com/SGmmYCm10kgYgzvmq5RLBb8s8CDThULYNf04zd4a8IsokVztLPZtulHZObg46Xx1yWcVujG9OkEGbO5sKOB0EQ=h1600-rw); P8 trust poster [image](https://play-lh.googleusercontent.com/AxAquTTtu7o0k4UgDs5eik9HDZh8IqsmUHw3tt-FB6-GAOXP7VLgQswDbd6If_94hGSTKef7BmYHdkjzH65YKA=h1600-rw)
- A1 onboarding [image](https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/18/10/a9/1810a9e0-912d-fa6d-338f-f7ff3892f8f6/25c3b8a7-de72-47ea-9af5-0f62a50a351b_Home_screen__U00285.5_U0029.jpg/1242x2208bb.jpg); A2 party ledger [image](https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/be/51/ab/be51ab33-3ce9-b787-658a-c3ee3b023887/0d997556-37c3-4abf-821f-eb674b7e626e_Transaction__U00285.5_U0029.jpg/1242x2208bb.jpg); A3 home [image](https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/93/0e/df/930edf37-15ed-17f9-5d12-5eced15a0f60/c1b98993-ac3b-4da3-a6e0-5889e09c18e5_Customer__U00285.5_U0029.jpg/1242x2208bb.jpg); A4 languages [image](https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/9e/0f/e1/9e0fe127-bb17-fded-c3c5-109c73d22a34/e0d1ffaa-2a7c-456d-954c-a20f13192186_Languages__U00285.5_U0029.jpg/1242x2208bb.jpg)
- W1 website hand-and-phone asset [image](https://khatabook-assets.s3.ap-south-1.amazonaws.com/common/images/hand_holding_phone_1.png)

**Store facts**
- Google Play: updated 17 Nov 2026; 100M+ downloads; 4.5 stars (page shows 5.93L reviews in the header, 5.89L in the phone ratings panel); "Contains ads"; developer ADJ Utility Apps Pvt Ltd; description covers ledger, reminders, GST billing, inventory, QR collection, loans, 10+ languages — [Google Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- Apple App Store: "Khatabook Vyapar App", version 4.6.22 (17 Sep 2026), 4.72 average from 127,438 ratings, minimum iOS 13, 13 language codes listed (including English and Indonesian) — [iTunes lookup](https://itunes.apple.com/lookup?id=1488204139&country=in); [App Store](https://apps.apple.com/in/app/khatabook-vyapar-app/id1488204139)
- The iOS screenshots look older than the Android ones: ledger entries are dated Oct 2022 and the sample business is named "4.5.0" ([A2](https://apps.apple.com/in/app/khatabook-vyapar-app/id1488204139), [A3](https://apps.apple.com/in/app/khatabook-vyapar-app/id1488204139)). Android mock entries are dated 2024 ([P2](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)).

**Observed colour values (pixel-sampled)**

| Role | Android (current Play art) | iOS (older art) |
|---|---|---|
| App bar blue | #0652AD (P1, P2) | #0752AD (A2, A3) |
| Primary button blue | #0653AB "SEND REMINDER" (P3); a brighter #176FDA "DONE" (P4) | #0752AD (A1) |
| "YOU GAVE" button | #DF1837 (P2) | #C23734 (A2) |
| "YOU GOT" button | #44995F (P2) | #048648 (A2) |
| Receivable summary figure | green about #127F4C (P1 "You will get") | red (A3 "You will get") |
| Payable summary figure | red about #BE271C to #D62B1F (P1 "You will give") | green (A3 "You will give") |
| Add Customer pill | crimson-plum #9B2252 (P1) | about #A80757 (A3) |
| Active tab underline | amber about #F7B432 (P1) | white (A3) |
| Neutral backgrounds | #F3F5F9 summary footer, #F1F3F4 search, #F3F5F7 ledger (P1, P2) | #F2F2F2 (A2) |
| "Gave" column tint | #FFF0F0 (P2) | very light grey (A2) |
| Logo red | n/a | about #DB343B (A1) |

Image sources: [Play listing](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN), [App Store listing](https://apps.apple.com/in/app/khatabook-vyapar-app/id1488204139), individual images linked above.

**Home screen (Android, P1)** — [P1](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- Top to bottom: blue app bar with book glyph, business-name switcher with chevron, and a coin badge marked "NEW"; uppercase tabs CUSTOMERS / SUPPLIERS with amber underline and a "STAFF" link.
- Summary card (white, rounded, shadowed) overlapping the blue header: three columns split by dotted rules (You will get ₹4,33,567; You will give ₹4,200; Online Collections ₹42,567 in blue with a chevron), then a grey footer strip with VIEW REPORTS and OPEN CASHBOOK.
- Search field ("Search by name or number") beside an outlined "Bulk Reminder" button; chip row (All, Due Today with amount, Upcoming, a truncated fourth chip) plus Filter and PDF icon-buttons.
- Party row: pale circular initials avatar, name, relative time ("4 days ago"), and a tinted right-hand amount column with an optional blue action ("REQUEST" under red amounts, "PAY" under a green amount). Hairline dividers.
- Extended floating pill "+ ADD CUSTOMER" bottom right.
- Indian digit grouping (₹4,33,567) is used.

**Home screen (older iOS, A3)** — [A3](https://apps.apple.com/in/app/khatabook-vyapar-app/id1488204139)
- Two-column summary (give / get) with a full-width "VIEW REPORT" row, a separate "OPEN CASHBOOK" card, search with sort and PDF icons, rows with solid blue-shade initial avatars (or photo), amount with "You'll Give" / "You'll Get" caption, "Add Customer" pill, and bottom tabs HOME / MONEY / MORE.

**Home variant on website art (W1)** — [W1](https://khatabook-assets.s3.ap-south-1.amazonaws.com/common/images/hand_holding_phone_1.png)
- Compact one-line summary strip (get, give, VIEW REPORTS), search with Filter and Cashbook, multi-colour initials avatars, green/red tinted amount column with "Remind >" under red amounts, "ADD CUSTOMER" pill, and a two-item bottom bar (Parties, More). This shows at least three visual generations in official assets.

**Party ledger (P2 and A2)** — [P2](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN), [A2](https://apps.apple.com/in/app/khatabook-vyapar-app/id1488204139)
- Blue header: back arrow, initials avatar, name, "Customer" chip (Android), "View settings" (iOS: "Click here to view settings"), call icon.
- White balance card: "You will get ₹4,603" (red) and a second row "Set collection reminder / SET DATE" (iOS: "Set Collection Dates >").
- Four equal icon-plus-label actions: Report (PDF), Payment (rupee in circle), Reminder (WhatsApp), SMS. All blue outline icons.
- Date separator pill, tiny uppercase column heads ENTRIES / YOU GAVE / YOU GOT.
- Entries are not chat bubbles in these screenshots. They are full-width white cards in three columns: date and time, "Bal. ₹…" chip, optional note on the left; amount placed in the gave (middle, tinted) or got (right) column.
- Sticky bottom pair of equal buttons: red "YOU GAVE ₹" left, green "YOU GOT ₹" right.

**Bottom sheets** — [P3](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN), [P4](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN), [P7](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- Reminder (P3): dimmed ledger behind; sheet titled "Send reminder to Gaurav", a preview card with mandala ornament showing amount, date and sender, then one full-width blue "SEND REMINDER".
- Invoice (P4): document preview with Edit in the app bar; sheet with template segments Premium (New badge) / Thermal / Basic, round actions Theme / Download / Share on WhatsApp, and an outline "CREATE NEW" plus filled "DONE".
- Language (P7): "Select your language" modal over onboarding, two-column grid of cards each with a script-initial circle and native-script name.

**Other screens**
- Onboarding (A1): logo and language dropdown, shopkeeper photo, headline "Manage your business: Send reminders and receive payments!", "100% safe secure" seal with "Trusted by 2 Crore+ businesses", full-width blue "Start Using Khatabook", legal links — [A1](https://apps.apple.com/in/app/khatabook-vyapar-app/id1488204139)
- iOS language screen (A4): grid of 13 options including Hinglish, selected card outlined blue — [A4](https://apps.apple.com/in/app/khatabook-vyapar-app/id1488204139)
- Inventory (P6): Products / Services tabs, search and sort, All Items / Low Stock chips with red dot, item cards with selling price, stock count and outlined "+ IN" (green) / "− OUT" (red) buttons; this pairs sign, word and colour — [P6](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- Loan offer (P5): blue screen with Call Us and WhatsApp, party-popper "Congratulations!" dialog with a very large ₹5,00,000 — [P5](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- Store art style: pink gridded gradient, red uppercase verb plus navy subtitle, flat illustrated shopkeepers, hanging sachets and lemon-chilli motifs, photographic merchants with a gold "5 Crore+" seal — [P1–P8](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)

**Website (khatabook.com)**
- The served HTML is an empty Next.js shell (content rendered by JavaScript); it preloads Source Sans Pro (300–900), Noto Sans (400/700), Grand Hotel and Poppins; theme-color #fff — [khatabook.com](https://khatabook.com/)
- Theme palette in the app bundle: primary #C82128 (light #FCF4F4), secondary #FEC855, info #20386E, warning #D34D53, text grey #212121 — [_app bundle](https://khatabook.com/kbwebsite/assets/_next/static/chunks/pages/_app-28a2117651382fb8.js)
- Same bundle's type theme: family Source Sans Pro, Noto Sans, Helvetica, Arial; h1/h2 5rem 700, line-height 1.0625, letter-spacing −0.2rem (2.875rem under 900px); h3 3.125rem (1.87rem mobile); body1 Noto Sans 1.5rem/1.5 (1.25rem mobile); body2 1.25rem/1.4; buttons 1.25rem, no uppercase; buttons have 2px primary border, 0.375rem radius, 0.875rem × 2.625rem padding, hover opacity 0.8; selected tabs red with 3px indicator — [_app bundle](https://khatabook.com/kbwebsite/assets/_next/static/chunks/pages/_app-28a2117651382fb8.js)
- The site bundles also contain a second theme/extended palette: Noto Sans, 4px spacing unit, h1 2rem 600, h2 1.5rem 600; named colours include brightRed #DC343B, darkRed #B81E26, lightPink #FDF2F3, lightGreen #3CB17C, lightBlue #3788EA, lightYellow #FAC515, darkBlue #0E1725, grey #F6F7F9 — [khatabook.com scripts](https://khatabook.com/) (bundle chunks linked from the home HTML)
- Home page strings in the bundle include "Get started with Khatabook", phone-number field and OTP flow, "Use Khatabook on Desktop", a "How we help" pill (#DC343B on #FAE0E4), "One platform for all your business needs", "Digital India ka Digital Khata", "5Cr+ businesses", "3X faster", a sample demo account link, blog list, app-download QR and store badges, and footer certifications (ISO 27001, IRDAI, AMFI) — [page chunk](https://khatabook.com/kbwebsite/assets/_next/static/chunks/4153-84af6e0830b0be01.js)
- Illustration style on the "why use" banner: flat shopkeeper on a tin-can phone, string leading to a red/pink geometric tile mosaic — [image](https://khatabook-assets.s3.ap-south-1.amazonaws.com/kb-pwa/why-use-kb-63ca75c5bd.webp)

### Inferences
- App typeface appears to be the platform default (Roboto-like on Android art, San Francisco-like on iOS art). Marketing headlines look like a geometric sans (Poppins-like) on Play and Open Sans/Noto-like on iOS. Not confirmed from app files.
- The product runs two palettes: red as brand (logo, website), blue as app chrome, with red then reused for money semantics and a crimson FAB. This dilutes what red means.
- Iconography is mostly Material-style outline glyphs with text labels, plus emoji-like or illustrated icons in newer modules (box, party popper, coin).
- Corner radii look small (roughly 4–8 on cards, full pill on FAB and chips, larger on sheets); shadows are soft and low. Estimated by eye from scaled mockups.

### Gaps
- No official screenshot shows the add-entry screen, calculator keypad, empty states, cashbook, reports, settings or dark mode. A teardown of these needs hands-on capture from an installed app.
- The website's rendered section order and layout were not observed (no browser render); only code and image assets were inspected. The web ledger (desktop) UI was not seen.
- No official Khatabook brand guideline or design-token documentation was found.
- Exact in-app font family, spacing and radius values could not be verified.

## What critiques, case studies and redesigns exist, and what are the usability strengths and weaknesses?

### Takeaway
Rigorous public design critique of Khatabook is thin; the best evidence is store reviews plus what is visible in official assets. Strengths are a very direct two-button ledger loop and wide language support; weaknesses include inconsistent red/green meaning across official art, low-contrast grey metadata, upsell/loan intrusion and imperfect dark mode.

### Cited Findings

**Case studies and concepts found (limited depth)**
- Dribbble lists a "Khatabook App Redesign" shot by Karthick Murari (title only; content not verified) — [Dribbble profile](https://dribbble.com/KarthickMurari)
- Khatabook's own design team has a Dribbble account with product, website and billing work — [Khatabook.Design on Dribbble](https://dribbble.com/khatabook)
- A search result describes a self-initiated redesign of the customer-facing ledger by Bushra Pathan with a Figma walkthrough; fetching the page returned 404, so findings are unverified — [Contra](https://contra.com/bushra_khan_pathan/work)
- A Notion "Khatabook App Redesign" page exists but its content could not be read — [Notion](https://app.notion.com/p/Khatabook-App-Redesign-a1a010ff4f878248b10381340c5741d0)
- A Medium essay "Khatabook: App to SuperApp" exists; fetch was blocked (403) — [Medium](https://medium.com/@anoopjoyjoy/khatabook-app-to-superapp-f2b452255598)
- Search summaries say Khatabook's Medium blog describes a Hinglish localisation effort with its UX writing team; the blog itself returned 403 — [Khatabook Medium](https://khatabook.medium.com/)

**User complaints (store reviews; individual opinions)**
- 16 Oct 2026 review, 43 found helpful: dark mode does not work in the hidden section, hidden customers are not properly hidden, dark mode "gives a weird mix of sharp colours"; also asks to move customers across khatas and import/export the database; calls it a good app overall — [Google Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- 24 Nov 2026 reviews (23 and 17 helpful): repeated loan and promotional calls, concern over data deletion — [Google Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- Undated review in page data: "highly confusing with a messy interface", removed QR feature, loan promotions followed by "not eligible" — [Google Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- Undated reviews in page data: in Cash Book a black pop-up covers the In/Out buttons for about 3 seconds after a back-dated entry; editing a product jumps the list back to the top — [Google Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- Older (about 2022) reviews, via an aggregator search summary, not directly fetched: "You gave / You got" is confusing for suppliers (users wanted "Purchase / Payment"); "Entries" text is small and thin next to bold totals — [AppGrooves](https://appgrooves.com/android/com.vaibhavkalpe.android.khatabook/khata-book-udhar-bahi-khata-credit-ledger-account/khatabook-business-apps)

**Colour semantics observed in official assets**
- Current Play home: "You will get" summary is green and "You will give" red, but in the list the red amounts carry "REQUEST" (money due to the merchant) and the green one "PAY" ([P1](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)). The party screen shows "You will get ₹4,603" in red ([P2](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)).
- Website art repeats it: green "You will get", red "You will give", red rows with "Remind" ([W1](https://khatabook-assets.s3.ap-south-1.amazonaws.com/common/images/hand_holding_phone_1.png)).
- Older iOS art uses the opposite summary mapping: "You will give" green, "You will get" red, matching its rows ([A3](https://apps.apple.com/in/app/khatabook-vyapar-app/id1488204139)).

**Contrast, computed from sampled colours (WCAG relative-luminance formula; samples from compressed images)**
- White on #0652AD 7.45:1; white on #DF1837 4.86:1; white on #44995F 3.52:1 (below 4.5:1 for normal-size text); white on #048648 4.66:1; white on #C23734 5.40:1; white on #9B2252 7.65:1 — [Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN), [App Store](https://apps.apple.com/in/app/khatabook-vyapar-app/id1488204139)
- Grey metadata in iOS art: about #A0A0A0 on white 2.61:1 (row time and caption); column headers about #A9A9A9 on #F2F2F2 2.10:1 — [App Store](https://apps.apple.com/in/app/khatabook-vyapar-app/id1488204139)
- Android column headers in P2 are visibly very faint (sample #D3D2D5 on #F3F5F7, 1.38:1; small thin text makes sampling less reliable) — [P2](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- The two semantic colours have nearly equal luminance (#127F4C vs #D62B1F 1.01:1), so they are indistinct without hue perception — [P1](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- WCAG 2.2 SC 1.4.1: colour must not be the only visual means of conveying information; add text, shape, icon or pattern — [W3C](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)

### Inferences
**Strengths (from observed layouts)**
- One-glance answer at the top of both home and party screens (how much to get or give).
- The core action is two large, persistent, thumb-zone buttons with plain-language verbs and ₹.
- Column placement (gave vs got) gives a non-colour cue in the ledger, mirroring a paper khata.
- Initials avatars, relative time and a per-row action make the party list scannable and actionable.
- WhatsApp/SMS reminders and native-script language cards match user habits.
- Icons are paired with text labels almost everywhere.

**Weaknesses**
- Red/green meaning changes between summary, rows and versions. These are marketing mockups, so the live app may differ, but this is the top thing to test.
- In list rows (Android) the "You'll get / give" words are gone, leaving colour plus an optional action link; green and red rows without a link (P1 "Virat", "Ramkumar") rely on colour alone.
- Home has high density: header, tabs, staff link, coin badge, 3-column summary, 2 links, search, bulk reminder, chips, filter, PDF, then rows, plus a FAB covering row content.
- Feature sprawl (loans, coins, staff, inventory, billing, collections) competes with the ledger; reviews support this.
- Mixed button styles and two blues, uppercase labels, tiny grey column headers and crimson/amber accents read as assembled over time, not one system. This is the main "not premium" signal.
- Uppercase English styling has no equivalent in Devanagari, so hierarchy that depends on it weakens in Hindi.
- The older "Click here to view settings" copy shows that tappability was not self-evident.

### Gaps
- No Behance Khatabook redesign was found; no peer-reviewed or professional usability audit of Khatabook was found.
- No task-time, error-rate or accessibility-audit data exists publicly (none found).
- TalkBack/VoiceOver behaviour and font-scaling behaviour are untested.

## What makes 2025–2026 fintech mobile apps feel premium, and what do low-literacy and Hindi-speaking shop owners need?

### Takeaway
Premium in 2026 reads as calm, consistent and numerically precise: tabular figures, restrained colour, designed dark mode, purposeful motion and haptics, and clear hierarchy. For shop owners this must sit on large targets, strong contrast, icon + word + position cues (plus optional voice), and native-script typography.

### Cited Findings

**Premium fintech cues (agency opinion, not research)**
- Wandr (12 Jun 2026): tabular figures keep columns aligned; tune the type scale so currency values don't fight labels; colour should inform rather than alarm; design light and dark palettes; restrained identities over gradient-heavy maximalism; information density with progressive disclosure over sparse oversized layouts; motion only where it teaches or reassures; skeletons for perceived speed — [Wandr](https://www.wandr.studio/blog/fintech-design-trends-2026)
- ProCreator (3 Jan 2026, updated 4 Apr 2026): support reduced motion across core flows, haptics on completed payments, real-time progress indicators, screen readers, dynamic text scaling, theme choice with contrast first — [ProCreator](https://procreator.design/blog/best-fintech-ux-practices-for-mobile-apps/)

**Platform guidance**
- Apple HIG: default control 44×44 pt, minimum 28×28 pt on iOS; about 12 pt padding around bezelled controls and 24 pt around unbezelled ones; contrast 4.5:1 up to 17 pt, 3:1 for 18 pt or bold; don't convey information by colour alone, noting red–green confusion; default text 17 pt, minimum 11 pt; allow at least 200% text enlargement; avoid thin weights — [Apple HIG Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Apple HIG dark mode: at least 4.5:1, aim for 7:1 for custom colours especially small text; use dimmer base and brighter elevated surfaces; don't assume simple inversion; follow the system appearance setting and avoid an app-only setting — [Apple HIG Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode)
- Android: touch targets at least 48×48 dp with 8 dp or more separation — [Android Accessibility Help](https://support.google.com/accessibility/android/answer/7101858?hl=en)
- WCAG 2.2: minimum target 24×24 CSS px (AA, with exceptions); enhanced 44×44 — [W3C](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- Material motion duration steps: 50, 100, 150, 200 (short1–4), 250–400 (medium1–4), 450–600 (long1–4), 700–1000 ms (extralong1–4) — [Flutter Durations](https://api.flutter.dev/flutter/material/Durations-class.html)
- Easing curves per third-party ports of Material 3: emphasized cubic-bezier(0.2, 0, 0, 1), accelerate (0.3, 0, 0.8, 0.15) — [bevy_material_ui](https://docs.rs/crate/bevy_material_ui/latest/source/src/motion.rs); decelerate (0.05, 0.7, 0.1, 1) — [motion token guide](https://camoa.github.io/dev-guides/css/css-craft/motion-design-tokens)

**Low-literacy research**
- Medhi et al.: text interfaces were unusable for first-time low-literacy users and error-prone for literate novices; task completion in mobile banking was highest with a graphical interface; a live operator was far more accurate than text interfaces in a health task — [Microsoft Research](https://www.microsoft.com/en-us/research/publication/designing-mobile-interfaces-for-novice-and-low-literacy-users/)
- A comparison study of mobile money-transfer interfaces for non-literate and semi-literate users in India (CHI 2009) — [ACM](https://dl.acm.org/doi/pdf/10.1145/1518701.1518970)
- A 2023 systematic review found audio, images/photos, icons/symbols and text-free design the most cited considerations (from search summary) — [SAGE Open](https://journals.sagepub.com/doi/10.1177/21582440231172741)

**Fonts with Latin + Devanagari + ₹ (checked by inspecting Google Fonts files)**

| Family | ₹ / Devanagari / Latin | Default digit widths | `tnum` feature |
|---|---|---|---|
| [IBM Plex Sans Devanagari](https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexsansdevanagari/IBMPlexSansDevanagari-Regular.ttf) | yes | equal (tabular by default) | none |
| [Noto Sans Devanagari](https://raw.githubusercontent.com/google/fonts/main/ofl/notosansdevanagari/NotoSansDevanagari%5Bwdth%2Cwght%5D.ttf) | yes | equal | none |
| [Anek Devanagari (variable)](https://raw.githubusercontent.com/google/fonts/main/ofl/anekdevanagari/AnekDevanagari%5Bwdth%2Cwght%5D.ttf) | yes | proportional | yes |
| [Mukta](https://raw.githubusercontent.com/google/fonts/main/ofl/mukta/Mukta-Regular.ttf) | yes | proportional | yes |
| [Hind](https://raw.githubusercontent.com/google/fonts/main/ofl/hind/Hind-Regular.ttf) | yes | proportional | none (avoid for amounts) |

(Files sit in Google Fonts' `ofl` directory. "Equal" describes ASCII digits in the Regular or default instance.)

### Inferences
- "Premium" for this audience means certainty more than decoration: one meaning per colour, aligned figures, instant saved state, visible offline/backup status, no surprise promotions on money screens.
- Set stricter targets than the minimums: 56 dp for money actions and keypad keys, 48 dp for everything else, body text 16 sp or more, nothing under 13 sp, 7:1 for amounts and primary labels.
- Redundant coding for every money state: word ("दिया / मिला"), arrow (↑ out, ↓ in), sign or column position, and colour. Test in greyscale.
- Offer an audio read-back of amount and name before or after saving ("रमेश को ₹500 दिया") and amount-in-words under the keypad to catch extra zeros.
- Devanagari needs looser line height (about 1.45–1.55) because of the headline bar and stacked matras; never clip with fixed row heights; avoid letter-spacing and all-caps. Allow about 30% string expansion in layouts.
- Use Indian digit grouping and ASCII digits by default.
- Apple advises following the system appearance; for shared shop phones with older Android versions, an in-app override may still be wanted, but default to "System".

### Gaps
- No 2025–2026 controlled research linking specific visual choices to perceived premium quality was found; the trend sources are agency content.
- The Material 3 specification pages and the ACM guideline paper ([3449210](https://dl.acm.org/doi/10.1145/3449210), 403) were not read directly.
- No study specific to Hindi-speaking shopkeepers' reading or numeracy with ledger apps was found.

## What original-brand design directions and token set are proposed?

### Takeaway
Recommended direction: "Ink and Paper" — aubergine-indigo ink, warm paper neutrals, marigold highlight, and a rust/teal money pair that is always doubled with words and arrows. Everything in this section is a proposal (inference), not sourced fact; contrast ratios were computed with the WCAG luminance formula.

### Cited Findings
- Identity elements observed on Khatabook that an original app should not reuse or closely imitate: the name and registered logo with red book glyph, tagline "Business hua Easy", illustrations and photography — [App Store A1](https://apps.apple.com/in/app/khatabook-vyapar-app/id1488204139), [Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- Observed combination to stay away from: blue #0652AD header + amber tab underline + crimson add pill, and the red #C82128 / yellow #FEC855 web theme — [P1](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN), [_app bundle](https://khatabook.com/kbwebsite/assets/_next/static/chunks/pages/_app-28a2117651382fb8.js)

### Inferences

#### Three directions
1. **Ink and Paper (recommended).** Fountain-pen indigo, warm off-white, marigold accent, ruled-ledger hairlines, large tabular amounts. Trustworthy and distinct; money colours stay separate from brand colour.
2. **Night Counter.** Dark-first graphite-violet with marigold actions and high-luminance money colours; suits evening reconciliation and OLED phones. Weaker in direct sunlight, so ship it as the dark theme of direction 1.
3. **Peetal (brass).** Warm brown-black ink, brass accent, stone surfaces, stamp-like "settled" marks. Most premium-looking and culturally grounded, but brown near rust weakens money-state separation; use only for statements/PDF styling.

#### Money semantics (one rule everywhere)
- **Rust = दिया (You gave)** and the resulting **लेना है (to collect)**. **Teal = मिला (You got)** and the resulting **देना है (to pay)**. This follows the entry that created the balance, which matches the column convention in the observed party ledger and rows, so switching users are less likely to be confused. Apply identically to summary, rows, PDFs and notifications; validate with users.
- Settled = neutral grey with a tick. Errors use a separate rose-crimson plus icon, never the rust.
- Rust and teal have almost equal luminance (1.05:1 light, 1.14:1 dark), so arrow, word and position are mandatory.
- Microcopy: use own phrasing such as "दिया / मिला", "लेना है / देना है"; for suppliers offer "ख़रीद / भुगतान" (Purchase / Payment).

#### Colour tokens

| Token | Light | Dark |
|---|---|---|
| color.bg | #F7F5F0 | #111016 |
| color.surface | #FFFFFF | #1A1921 |
| color.surface2 | #EFECE4 | #24222D |
| color.text | #1B1A22 | #EEEBF5 |
| color.text2 | #514E5C | #C3BFCE |
| color.text3 (metadata) | #686473 | #A09CAD |
| color.outline (controls) | #8A8594 | #787387 |
| color.divider (decorative) | #E4E0D8 | #302E3A |
| color.primary | #3B2F6B | #BFB2F5 |
| color.onPrimary | #FFFFFF | #1F1646 |
| color.primaryContainer | #E7E2F6 | #352B60 |
| color.onPrimaryContainer | #251C4A | #E7E2F6 |
| color.accent (text/icon) | #8A5A00 | #F2C46B |
| color.accentFill | #F2B544 | #F2B544 |
| color.onAccentFill | #241700 | #241700 |
| money.gave | #A93C0C | #FF9D70 |
| money.gaveContainer | #FCE9DF | #3A2016 |
| money.got | #00695C | #6FD3C0 |
| money.gotContainer | #DDF1EC | #10302B |
| money.onSemantic | #FFFFFF | #1A0F0A |
| color.error | #A8123E | #FF8FAB |
| color.scrim | #111016 at 48% | #000000 at 60% |

Computed contrast (light / dark): text on surface 17.25 / 14.80; text2 on surface 8.10 / 9.68; text3 on surface 5.74 / 6.52; text3 on surface2 4.86 / 5.85; outline on surface 3.58 / 3.82; onPrimary on primary 11.64 / 8.64; onAccentFill 9.58 / 9.58; accent on surface 5.93 / 10.69; gave on surface 6.29 / 8.56; gave on its container 5.35 / 7.37; got on surface 6.61 / 9.76; got on its container 5.63 / 7.94; onSemantic on gave 6.29 / 9.23; onSemantic on got 6.61 / 10.53; error on surface 7.44 / 8.11. The divider and scrim tokens were not contrast-checked. Light money colours are below the 7:1 stretch target, so set amounts at 18 sp SemiBold or larger.

#### Typography
- UI and amounts: IBM Plex Sans Devanagari (Latin + Devanagari, equal-width digits). Optional display face: Anek Devanagari with `tnum` enabled. Verify glyphs per additional script before launch (Tamil, Bengali etc. need sibling families).

| Token | Size / line (sp) | Weight | Use |
|---|---|---|---|
| display.amount | 40 / 52 | 600 | Keypad amount, balance hero |
| headline | 28 / 40 | 600 | Screen heroes |
| title.l | 22 / 32 | 600 | App bar, sheet title |
| title.m | 18 / 28 | 600 | Party name, row amount |
| body.l | 17 / 26 | 400 | Default reading |
| body.m | 15 / 24 | 400 | Notes, secondary |
| label.l | 16 / 24 | 600 | Buttons (sentence case) |
| label.s | 13 / 20 | 500 | Metadata (floor) |

₹ symbol at about 75% of the amount size, same colour. Support 200% scaling with rows that wrap.

#### Spacing, size, radius, elevation, motion
- Spacing (dp): 2, 4, 8, 12, 16, 20, 24, 32, 40, 48; screen gutter 16; card padding 16 (hero 20).
- Sizes: min target 48; money buttons 56–60; keypad keys at least 64 high; party row min 72; avatar 44; icons 24 (20 inline), 2 px rounded stroke, filled when selected.
- Radius: xs 6, sm 10, md 14, lg 20, xl 28 (sheet top), full 999.
- Shadows (light): e0 none + 1 px divider; e1 0 1 2 rgba(27,26,34,.06) + 0 1 3 rgba(27,26,34,.08); e2 0 4 12 rgba(27,26,34,.10); e3 0 12 32 rgba(27,26,34,.16). Dark: express elevation with surface → surface2 plus 1 px #302E3A border; shadow only on sheets.
- Motion: press 100 ms; selection/chip 150 ms; fade and small changes 200 ms; sheet enter 350 ms decelerate (0.05,0.7,0.1,1); sheet exit 200 ms accelerate (0.3,0,0.8,0.15); screen transition 300 ms emphasized (0.2,0,0,1); balance count/settle 500 ms; nothing over 600 ms in the entry flow. Reduced motion: cross-fades of 100 ms or less, no counting or confetti. Haptics: light on key, success on save, warning on delete; optional spoken confirmation.

#### Component specs
- **Summary card:** two columns only (लेना है, देना है), each arrow + word + display amount; collections and reports move to a secondary row. Hide-amount eye toggle for counter privacy. Visible "Saved / Offline, will sync" line.
- **Party row:** 72 dp min; avatar from a neutral-violet set that excludes rust and teal; name title.m; "2 दिन पहले" label.s; right: amount + arrow + words "लेना है". One "Remind" button only on overdue rows, with a 48 dp target.
- **Gave / Got buttons:** sticky, equal width, 56–60 dp, 12 dp gap (above the 8 dp Android minimum); left "↑ मैंने दिया ₹", right "↓ मुझे मिला ₹"; filled semantic colours; never swap positions.
- **Entries:** option to test chat-style bubbles (gave aligned right, got aligned left) against the column ledger. Default to a column-aligned ledger card, since it preserves scanning and paper-khata familiarity. Show running balance in words ("बाक़ी ₹355 लेना है"), date group headers at label.s in text3, attachment thumbnail, sync tick.
- **Calculator keypad:** custom, bottom-docked; large amount and amount-in-words on top; 4-column grid with digits, 00, decimal, backspace (long-press clear), + − × ÷; live expression line; Save is a full-width semantic button repeating verb and amount ("₹500 दिया — सेव करें"). Note, date, photo as chips above the keypad. No ads, toasts or pop-ups over actions.
- **Bottom sheets:** xl top radius, drag handle plus explicit close button, one primary action, scrim; reminder preview shows exactly what the customer receives, with language selector.
- **Empty states:** one original line illustration, one sentence in the user's language, one primary button ("पहला ग्राहक जोड़ें"), a "from contacts" secondary, and a 15-second audio/video help. Separate states for no search result (offer "add this name"), no entries, settled (tick stamp), offline.
- **Language picker:** first screen, native script names, play-audio button on each.
- **Navigation:** three labelled tabs (Parties, Cashbook, More); put Add Party as a labelled button that never covers row amounts.
- **Trust and restraint:** no loan upsell, popper dialogs or coin badges on ledger screens; marketing lives under More with consent controls.

#### Validation plan
- Greyscale and colour-vision simulation; outdoor glare test; 200% font scale in Hindi; 5–8 shop owners with mixed literacy doing add party, record gave/got, correct a mistake, send reminder; compare error rate for the colour rule and bubble vs column layouts.

### Gaps
- No product name is proposed. Naming and trademark clearance are needed; whether specific colour pairs or phrases carry legal protection was not researched.
- Tokens have not been tested on devices or with users; per-script font coverage beyond Devanagari/Latin was not checked.
