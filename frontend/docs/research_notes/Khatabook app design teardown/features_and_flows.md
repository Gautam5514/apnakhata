# Khatabook app: product features, screens and user flows (researched 29 Nov 2026)

## Key question 1: What are the core features today, and which are core vs add-ons?

### Takeaway
Khatabook is a free-to-install, ad-containing ledger app (customer and supplier credit tracking, "You Gave" / "You Got" entries, reminders, reports) with payments/QR, GST billing, inventory, cashbook, staff and business loans layered on top. The current Play description (updated 17 Nov 2026) pushes loans heavily; most detailed how-to material is from 2020 and must be treated as dated.

**Evidence age tags used throughout these notes**
- [2026] = live store listing or review read on 29 Nov 2026.
- [~2022-24 shot] = store marketing screenshot hosted on a live listing; dates inside the mock-ups are 2022-2024, so the UI may be older than the current build.
- [2020] = official Khatabook blog text or screenshot from Sep/Oct 2020. Older, likely changed.
- [Help] = official help centre article (undated).

### Cited Findings
**App identity and scale**
- [2026] Android: "Khatabook Credit Account Book", package com.vaibhavkalpe.android.khatabook, developer "Khatabook - Business Apps" / ADJ UTILITY APPS PRIVATE LIMITED, Finance category, "Contains ads", 100M+ downloads, updated 17 Nov 2026, support +91 96068 00800 and feedback@khatabook.com. — [Google Play IN](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- [2026] Rating differs by storefront: 4.5 (header 5.93L reviews, ratings block 5.89L) on [en_IN](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN); 4.4 (589K) on [en_US](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en&gl=US); 4.3 (589k) on [en_GB](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_GB&gl=GB).
- [2026] iOS: "Khatabook Vyapar App", id1488204139, ADJ UTILITY APPS PRIVATE LIMITED, 4.72 from 127,438 ratings (India), version 4.6.22 dated 17 Sep 2026, first released 29 Nov 2019, iOS 13+, language codes AS, BN, EN, GU, HI, ID, KN, ML, MR, OR, PA, TA, TE. — [iTunes lookup API](https://itunes.apple.com/lookup?id=1488204139&country=in)
- Lookalikes that must not be used as evidence: e.g. App Store id6633420817 is now "Udhar Book: Khata Ledger" by an individual developer, not Khatabook. — [iTunes search API](https://itunes.apple.com/search?term=khatabook&country=in&entity=software&limit=25)

**Features claimed in the current Play description [2026]** — all from [Google Play IN](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- Credit/debit tracking per customer; khata updates automatically when a payment is made in Khatabook.
- Payment reminders with links via SMS/WhatsApp, including "multiple reminders with one tap".
- GST and non-GST invoices shared via WhatsApp.
- Inventory with real-time stock tracking, low-stock alerts, item-wise report export.
- Accounting dashboard (credit, invoices, reports).
- Khatabook QR plus collection by UPI, cards and wallets.
- English, Hindi and "10+ regional languages".
- Business loans via NBFC partners: ₹10,000 to ₹5,00,000, tenure 3-24 months, interest 15-24%, processing fee 0-5%, repaid by EDI (Easy Daily Instalment). Named partners include Western Capital Advisors, Liquiloans, Lendbox, Niyogin, GetVantage, Kinara Capital, Hari and Company Investments Madras (ex-Vivriti), SMFG India Credit, Amica Finance, Slice Small Finance Bank, Cashtree Finance.
- Marketing claim: "5+ crore users".
- Release notes are generic ("Improved app performance and stability" etc.).

**Features claimed in the current iOS description [2026]** — [iTunes lookup API](https://itunes.apple.com/lookup?id=1488204139&country=in)
- "100% Free, Safe and Secure"; free SMS updates to customers on every transaction; automatic online backup; personal khata books for friends and family; "one khata book account on Multiple Phones"; add customer; add and delete transactions; call a customer from the app to chase payment; backup and restore.
- iOS loan range stated as ₹50,000 to ₹5,00,000 (conflicts with Play's ₹10,000 floor).

**Other features seen in official material**
- Multiple books ("Khatabooks") per login. — [Official features blog, 2020](https://khatabook.com/blog/khatabook-app-features/)
- Digital business card; app lock (4-digit PIN); referral "Earn Money" (₹10 per invited friend who adds a first customer); daily quiz; help via How To Use / WhatsApp / Chat / Call; Delete Khata. — [Official features blog, 2020](https://khatabook.com/blog/khatabook-app-features/)
- A search summary of the en_CA Play listing says the app can be secured with the phone's lock (fingerprint, PIN or pattern). I did not open that page; the date is unclear and the en_IN description read on 29 Nov 2026 does not mention it. — [Play en_CA](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_CA)
- Dark mode and a "hidden customers" section exist, per a 16 Oct 2026 user review. — [Google Play IN review](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- A separate "Cashbook" app (com.khatabook.cashbook) handles cash in/out; a third-party mirror says it shows daily balance and cash in hand and offers monthly, day-wise, all cash-in and all cash-out reports (search summary, not opened). — [APKCombo, third party](https://apkcombo.com/cash-book-sales-expense-app/com.khatabook.cashbook/)
- Khatabook's developer page also lists "AlertPay UPI Mobile Soundbox" as a separate app. — [Google Play IN](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)

### Inferences
Suggested core vs add-on split for a rebuild (my judgement, not a Khatabook classification):

| Tier | Features |
|---|---|
| Core ledger (MVP) | Phone login, language choice, business book, customers and suppliers, You Gave / You Got entries with calculator, note, date, bill photo, running balance, home totals, search/sort/filter, edit/delete, PDF statement, WhatsApp/SMS reminder, collection date, backup/sync, app lock |
| Core-adjacent | Multiple books, shareable statement web link, auto SMS per entry, bulk reminders, cashbook, business profile/card |
| Monetisation / add-ons | UPI payment links and QR, GST billing, inventory, staff access, business loans, soundbox, referral/rewards |

- Ads plus loan origination appear to be the main monetisation surfaces (listing says "Contains ads"; loans dominate description). I found no official Khatabook premium price list.

### Gaps
- No official, current list of free vs paid features. A review aggregator mentions a "$1 per month" premium tier ([SoftwareSuggest](https://www.softwaresuggest.com/khatabook)); I did not open or verify it.
- Staff feature: only the "STAFF >" home entry point is verified (see Q2). Roles, permissions and invite flow are not documented in anything I read.
- Whether offline entry works and how conflicts sync across phones is not documented in primary sources I read.
- khatabook.com home page is client-rendered (empty HTML); privacy and terms URLs returned "Access Denied" to a plain request; help centre root returned 403 (individual articles loaded).

## Key question 2: What does each main screen contain, and what is the navigation?

### Takeaway
Navigation is a bottom bar (currently shown as HOME / MONEY / MORE; HOME / MORE in 2020), a book switcher in the top bar, Customers / Suppliers tabs on Home, and a party ledger with two fixed bottom buttons, "YOU GAVE ₹" (red) and "YOU GOT ₹" (green). Onboarding, home, ledger, add customer, add entry, report, reminder, payment, billing and items screens can be reconstructed from official screenshots, of differing ages.

### Cited Findings

**Screenshot sources**
- iOS listing screenshots (4): onboarding, ledger, home, language; in-mock dates 18 Oct 22. Image URLs are in the [iTunes lookup API](https://itunes.apple.com/lookup?id=1488204139&country=in).
- Play listing screenshots (8): home, ledger, reminder, invoice, loan, items, language, trust banner; in-mock dates 2022-2024. [Google Play IN](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- 2020 blog screenshots: [Official features blog](https://khatabook.com/blog/khatabook-app-features/).

**Navigation**
- [~2022 shot] Bottom nav: HOME, MONEY (rupee icon), MORE (grid icon). — [iOS screenshots](https://itunes.apple.com/lookup?id=1488204139&country=in)
- [2020] Bottom nav: Home, More only. — [Add customer screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/khatabook-app-features-1.webp)
- Top bar of Home: book icon + book name + dropdown chevron (switch/create books). [~2024 shot] a coin badge "10" tagged NEW at top right; tabs "CUSTOMERS" | "SUPPLIERS" (underlined active tab) and a "STAFF >" link on the same row. — [Play screenshots](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- [~2022 shot] iOS Home top right has a calendar-with-rupee icon instead. — [iOS screenshots](https://itunes.apple.com/lookup?id=1488204139&country=in)

**S1. Onboarding / welcome** [~2022 shot] — [iOS screenshots](https://itunes.apple.com/lookup?id=1488204139&country=in)
- Logo top left; language dropdown "English" top right; hero photo of a shopkeeper; headline "Manage your business: Send reminders and receive payments!"; "100% Safe Secure" seal with "Trusted by 2 Crore+ businesses across India"; primary button "Start Using Khatabook"; footer "By logging in you agree to our Privacy Policy and T&C".
- [2020] Login is OTP-verified on the phone number; a first khatabook is created by default; language is selected after OTP. — [Features blog](https://khatabook.com/blog/khatabook-app-features/), [Bank account blog](https://khatabook.com/blog/add-bank-account-in-khatabook-app/)

**S2. Language sheet** "Select your language" (close X), two-column cards, each with a round script-initial avatar
- [~2022-24 Play shot] English, हिंदी, Hinglish, मराठी, ગુજરાતી, ਪੰਜਾਬੀ, தமிழ், తెలుగు, ಕನ್ನಡ, বাংলা (10 visible). — [Play screenshots](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- [~2022 iOS shot] the same plus മലയാളം, ଓଡ଼ିଆ, অসমীয়া (13); banner says "Supports 10 Indian languages". — [iOS screenshots](https://itunes.apple.com/lookup?id=1488204139&country=in)

**S3. Home, party list** [~2024 shot] — [Play screenshots](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- Summary card, three columns: "You will get ₹4,33,567" | "You will give ₹4,200" | "Online Collections ₹42,567 >>". Footer links "VIEW REPORTS" and "OPEN CASHBOOK".
- Search field "Search by name or number"; "Bulk Reminder" button (bell icon, sparkle badge).
- Filter chips: "All", "Due Today ₹4,00,000" (amount inside chip), "Upcoming", a fourth truncated "No..."; then "Filter" (funnel) and "PDF" icons.
- Row: initials avatar, name, relative last-activity time ("4 days ago"), right-aligned coloured amount in a tinted column; under it "↙ REQUEST" on receivable rows or "PAY ↗" on payable rows; some rows have no action.
- Floating pill button "ADD CUSTOMER" (maroon, person-plus icon), bottom right.
- Indian digit grouping (₹4,33,567).

**S3b. Home variants**
- [~2022 iOS shot] Two-column card "You will give ₹370" (green) | "You will get ₹458" (red), "VIEW REPORT >", separate "OPEN CASHBOOK" button; "Search Customer" with a sort icon and PDF icon; each row shows amount with caption "You'll Give" or "You'll Get"; photo avatars supported. — [iOS screenshots](https://itunes.apple.com/lookup?id=1488204139&country=in)
- [2020] Empty state: both totals ₹0; "VIEW REPORT >"; buttons "Take Quiz" and "Learn Business"; search "0 Customer" with filter and PDF icons; illustration with "Add customer and maintain your daily Khata"; "ADD CUSTOMER" button with an arrow hint. Top right: rupee icon and contact-card icon. — [Screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/khatabook-app-features-1.webp)

**S4. Add customer** [2020] — [Screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/khatabook-app-features-1.webp)
- App bar "Add New Customer"; outlined field "Customer Name"; country selector with flag "+91"; "Mobile Number"; full-width "SAVE" (grey in the empty-name state, blue once filled); a calculator-style keypad is shown below.
- [Help] Number is optional and can be typed or picked from the phone book; after SAVE the next screen offers You Gave / You Got. — [Help: add a customer](https://khatabook.com/help/en-us/category/X1IofBAAACQAT1tS/)

**S5. Party ledger** — [Play screenshots, ~2024](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN), [iOS, ~2022](https://itunes.apple.com/lookup?id=1488204139&country=in)
- Header: back, initials avatar, name, "Customer" tag chip, subtitle "View settings" (iOS and 2020: "Click here to view settings"), call icon, overflow menu (iOS).
- Balance card: "You will get ₹ 4,603"; second row calendar icon "Set collection reminder" with "SET DATE" (iOS: "Set Collection Dates >"; 2020: "Collection ... SET DATE", then "Collect money on Thu, 17 Sep 20 >").
- Action row, four icons: "Report" (PDF), "Payment" (rupee), "Reminder" (WhatsApp), "SMS".
- Date separator pill "22 Feb 24 • Today"; column header "ENTRIES | YOU GAVE | YOU GOT".
- Entry card: "03 Sep 24 • 02:55 PM", chip "Bal. ₹ 862", note text below; amount sits in the YOU GAVE column (pink tint, red) or YOU GOT column (green).
- Sticky bottom: "YOU GAVE ₹" (red) and "YOU GOT ₹" (green).
- [2020] Empty state: shield banner "Only you and Krishna can see these entries"; prompt "Add first transaction of Krishna" above the two buttons. — [Screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/khatabook-app-features-2.webp)

**S6. Add entry with calculator** [2020] — [Screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/khatabook-app-features-2.webp)
- Title echoes amount and party, colour-coded: "You gave ₹ 2,000 to Krishna" (red) / "You got ₹ 850 from Krishna" (green).
- Large amount field "₹ 2000"; details field placeholder "Enter Details (Item Name, Bill No, Quantity...)" (small text, read from an upscaled image); date chip "10 Sep 20" with dropdown, left; "Attach bills" with camera icon, right.
- Full-width "SAVE" in the direction colour.
- Custom keypad: row 1 `C | M+ | M- | backspace`; row 2 `7 8 9 ÷ %`; row 3 `4 5 6 ×`; row 4 `1 2 3 −`; row 5 `0 . = +` (minus and plus highlighted dark blue).
- First attachment triggers the Android photos/media permission prompt.

**S7. Entry detail** [2020] — [Screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/khatabook-app-features-2.webp)
- App bar "Entry Details"; card with avatar, name, timestamp, amount with "You gave"; "Running Balance ₹ 2,000"; "EDIT ENTRY"; further rows and a green assurance line (obscured by a dialog, not legible); bottom buttons "DELETE" (outlined red) and "SHARE" (blue).

**S8. Customer settings** [Help]
- Reached by tapping the name in the ledger header. Fields: Customer Name, Mobile Number, Address; "DELETE". — [Help: edit/delete customer](https://khatabook.com/help/en-us/category/X1icnxAAACQAa-eB/)
- "Transaction Sharing" section: toggle "Send free SMS"; "SMS Settings" > "SMS Language". — [Help: auto SMS](https://khatabook.com/help/en-us/category/X1icoxAAACQAa-ec/), [Help: SMS language](https://khatabook.com/help/en-us/category/X1ic1RAAACQAa-iD/)

**S9. Reminder sheets**
- [~2022-24 shot] Bottom sheet "Send reminder to Gaurav"; preview card "Payment reminder for ₹ 625 / on 10 Mar 22 / Sent by Sattu Parathe Wala / Satyendra | 7668333444"; button "SEND REMINDER". — [Play screenshots](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- [2020] Same card plus checkbox "Receive payments through link", text "Add bank account to send payment link. Payments will go to your bank account", button "ADD YOUR BANK ACCOUNT". Date sheet "Set Date for Krishna ₹ 1,150" with radios "Next Week", "Next Month", "Calender" (spelled so). SMS sheet "Send Free SMS to Krishna" with preview, "SEND SMS", "NOT NOW". — [Screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/features-of-khatabook-app-6.webp)

**S10. Reports** [2020] — [Screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/features-of-khatabook-4.webp)
- Party report "Report of Krishna": "START DATE" | "END DATE"; search box showing entry count with "ALL" dropdown; "Net Balance ₹ 1,150"; totals row "TOTAL 2 Entries | YOU GAVE ₹ 2,000 | YOU GOT ₹ 850"; rows with timestamp, running balance "₹ 1,150 (You'll Get)", amount in column; "DOWNLOAD" (outlined, PDF) and "SHARE".
- Book-wide "View Report": same layout, rows additionally show party name and note; "DOWNLOAD".

**S11. Request Money / payments** [2020] — [Screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/features-of-khatabook-5_svsoEkg.webp)
- "Request Money": avatar, name, phone, balance "You'll Get"; "₹" input; "Request money through" with "UPI Payments (Free)" checkbox and app logos; "VIEW BANKING CHARGES"; "Share on" WhatsApp / SMS toggle; request button.
- "Payment History": "VIEW OLDER", per-day totals ending "TODAY"; tabs All, QR Code, Request Money, Cashback; "0 Payment"; bank prompt sheet. "Add Your Bank Account": "Rewards & Payments you receive will be transferred to your bank account"; fields Account holder name, IFSC code, Account number; "VERIFY"; "All payments are 100% Safe and Secure on Khatabook." — [Screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/add-bank-account-features-9.webp)

**S12. More / profile / settings** [2020] — [Delete Khata screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/features-of-khatabook-app-14.webp), [Business card screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/features-of-khatabook-7.webp), [Help screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/features-of-the-app-13.webp)
- Profile header: avatar, business name, "Your Name", "EDIT".
- Rows: Request Money, Payment History, QR Code, Earn Money, Business Card, Settings (expands: App Lock, Language, Backup Information, Delete Khata, App Update), Help & Support (expands: How To Use, Help on WhatsApp, Chat With Us, Call Us), About Us; footer "Invite your friends to use Khatabook".
- "Delete Khata": red warning "You are going to delete '799036'. By doing so, you will loose all the entries in this Khata. Are you ABSOLUTELY sure?" (typo in original); field "To delete, type '799036'"; "DELETE" shown greyed out while the field is empty (presumably enabled only on an exact match; inference).
- "Business Card": swipeable design carousel; "EDIT"; fields Business Name, Business Type, Business Category; type picker Retailer/Shop, Wholesaler, Distributor, Services, Manufacturer, Other with "NEXT"; "ADD DETAILS"; "DOWNLOAD" and "SHARE". Editable fields also include address, mobile and email per [Business card blog](https://khatabook.com/blog/khatabook-digital-business-card-feature/). Design count conflicts: 11 in [features blog](https://khatabook.com/blog/khatabook-app-features/), 10 in the business card blog.

**S13. Invoice / bill** [~2022-24 shot] — [Play screenshots](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- "Invoice #1" preview with close and "Edit"; template tabs "Premium" (tagged New), "Thermal", "Basic"; actions "Theme", "Download Invoice", "Share on WhatsApp"; "CREATE NEW" and "DONE".
- Document shows GSTIN and PAN, tax invoice number, dates (including PO and due date), seller block, Bill To, Ship To, transportation details; item columns S.No, Items, HSN, Quantity, Rate/Item, Disc., Tax, Amount; delivery and packing charges, round off, discount; total, received and balance amounts; CGST/SGST tax breakup.

**S14. Items / inventory** [~2022-24 shot] — [Play screenshots](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- "Items" with tabs "PRODUCTS" | "SERVICES"; "Search Items"; "Sort"; chips "All Items", "Low Stock" (red dot); "MY ITEMS ... 5 TOTAL"; item card with icon, name, "SELLING PRICE (₹)", "STOCK NO'S", buttons "+ IN" and "− OUT".

**S15. Loan offer** [~2022-24 shot] — [Play screenshots](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- "Select Loan Offer" with "CALL US" and WhatsApp in header; "You are eligible for instant loan of upto ₹5,00,000"; "Select Loan Amount"; "Congratulations!" eligibility modal.

**Visual language observed** — [Play](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN), [iOS](https://itunes.apple.com/lookup?id=1488204139&country=in)
- Blue app bars and primary buttons, white cards on light grey, red and green for money direction, maroon floating action button, red book logo; iOS creative tagline "Business hua Easy"; all-caps button labels.

### Inferences
- The MONEY tab most likely holds payments, QR and loans (its icon is a rupee and 2020 payment rows lived under More). Not verified.
- The fourth truncated home chip is probably "No Due Date" or similar. Not verified.
- Home rows probably show REQUEST/PAY only when the party has the data needed for payment (e.g. phone number). Not verified.
- In 2020 screenshots the add-entry details/date/attach controls are shown with an amount already typed; whether they appear only after typing (progressive disclosure) is not confirmed.

### Gaps
- No screenshot or documentation found for: current MONEY tab, current MORE tab, add supplier form, supplier ledger, filter/sort bottom sheet, cashbook screens, staff screens, bill creation form, add item form, OTP screen, business profile editor, app lock screen, backup screen, QR card screen, current entry-detail screen, PDF output layout.
- No YouTube transcript text was retrieved.

## Key question 3: What are the exact flows, labels, microcopy and business rules?

### Takeaway
Net balance per party is total You Gave minus total You Got: positive means "You will get" (red), negative means "You will give" (green), and every entry stores or displays a running balance. The official help centre has only nine short articles, covering add, edit, share, delete, SMS, reminders and collection dates.

### Cited Findings

**Balance computation and colour**
- Arithmetic check on the iOS ledger mock (oldest first): gave 450 → Bal 450; got 250 → Bal 200; gave 155 → Bal 355; got 75 → Bal 280; header "You will get ₹280". So Bal = cumulative gave − got. — [iOS screenshots](https://itunes.apple.com/lookup?id=1488204139&country=in)
- 2020 report: gave ₹2,000, got ₹850 → Net Balance ₹1,150, "You'll Get". — [Report screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/features-of-khatabook-4.webp)
- Red = "You Gave" button, column and amounts, and the "You will get" balance; green = "You Got" and "You will give". Seen on [2020 screenshots](https://assets.dev.khatabook.com/media/uploads/2021/06/06/khatabook-app-features-1.webp), [iOS home and ledger](https://itunes.apple.com/lookup?id=1488204139&country=in), and [Play ledger and list rows](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN).
- Conflict: the Play home mock's summary card shows "You will get" in green and "You will give" in red, while the list rows on the same screen use red for REQUEST (receivable) and green for PAY (payable). — [Play screenshots](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- Mock-data caveat: running balances on the Play ledger mock and some home totals on the iOS mock do not add up from visible rows, so only the iOS ledger arithmetic above is relied on.

**Ordering, filtering, sorting**
- Ledger shows newest entry on top (07:55 PM above 07:53 PM). — [iOS screenshots](https://itunes.apple.com/lookup?id=1488204139&country=in)
- A 7 Mar 2021 user reports a back-dated entry appeared at the top as latest instead of in date position, and wanted ascending order in the PDF; old, may be fixed. — [App Store reviews](https://apps.apple.com/in/app/id1488204139?see-all=reviews&platform=iphone)
- [2020] Customer filter: receivables, payables, settled. Sort: most recent, oldest, highest amount, lowest amount, name. — [App benefits blog](https://khatabook.com/blog/khatabook-app-benefits/)

**Flow: first run** [2020]
1. Install, verify phone by OTP. 2. Choose language. 3. Default khatabook exists; edit profile. 4. Add customers, then transactions. — [Features blog](https://khatabook.com/blog/khatabook-app-features/), [Bank account blog](https://khatabook.com/blog/add-bank-account-in-khatabook-app/)

**Flow: add customer** [Help]
1. "Add Customer" on Home. 2. Optionally add contact number or select from phone book; "SAVE". 3. Next screen: "You Gave/You Got". — [Help](https://khatabook.com/help/en-us/category/X1IofBAAACQAT1tS/)

**Flow: add transaction** [Help]
1. Select customer on Home. 2. Tap "You Gave" or "You Got". 3. Enter amount, "SAVE". — [Help](https://khatabook.com/help/en-us/category/X1iHfRAAACQAa4db/). Optional note, date and bill photo per [2020 screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/khatabook-app-features-2.webp).

**Flow: share an entry** [Help]: Home > customer > transaction > "SHARE". — [Help](https://khatabook.com/help/en-us/category/X1icnhAAACQAa-d2/)

**Flow: edit entry** [Help]: Home > customer > transaction > "EDIT ENTRY" to change amount, date, add/remove bills. — [Help](https://khatabook.com/help/en-us/category/X1icoRAAACUAa-eI/). Delete is a button on Entry Details per [2020 screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/khatabook-app-features-2.webp).

**Flow: edit/delete customer** [Help]: customer > tap name > "Customer Settings" > Customer Name / Mobile Number / Address, or "DELETE" to delete their khata. — [Help](https://khatabook.com/help/en-us/category/X1icnxAAACQAa-eB/)

**Flow: manual reminder** [Help]
- If any amount is pending, a "Reminder" button shows in the khata; tap for WhatsApp, or "SMS" for SMS. — [Help](https://khatabook.com/help/en-us/category/X1icohAAAC1Ka-eR/)
- [2020] SMS opens the phone's message composer prefilled: "Dear sir/madam, your payment of Rs. 1,150 is still pending. Make payment as soon as possible. You can see your transaction history at khatabook.com/s2/..." — [Screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/features-of-khatabook-app-6.webp)

**Flow: automatic transaction SMS**
- Per customer toggle "Send free SMS"; language selectable (enable toggle first). — [Help](https://khatabook.com/help/en-us/category/X1icoxAAACQAa-ec/), [Help](https://khatabook.com/help/en-us/category/X1ic1RAAACQAa-iD/)
- [2020] Message template, worded from the recipient's side: "You got ₹2,000 from [business](phone). You will give ₹2,000 in total. See txn history: khatabook.com/s2/..." (sent after the merchant recorded "You gave ₹2,000"). — [Screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/features-of-khatabook-app-6.webp)

**Flow: collection (repayment) date**
- [Help] If payment is pending a "Collection" button appears; set a date; Khatabook sends automatic reminders one day before and on the date. — [Help](https://khatabook.com/help/en-us/category/X1ic1BAAAGYIa-h4/)
- [2020] Bulk version: top-right customer icon > "START NOW" explainer > "Set collection date" with "SELECT ALL" > sort by "Highest Amount" or "Oldest Due" > "Pick Date" > Next week (+7 days), Next month (+30 days) or Calendar. Dates show under customer names; an overview groups Pending / Today / Upcoming; SMS goes the day before, with optional WhatsApp link and payment link. — [Faster returns blog](https://khatabook.com/blog/use-khatabook-for-faster-returns/)

**Flow: new / delete book** [2020]
- Dropdown beside book name > "Create New Khatabook" > business name > "Get Started". — [Features blog](https://khatabook.com/blog/khatabook-app-features/)
- The same customer can exist in several books, each ledger separate; one bank account can serve several books. — [Bank account blog](https://khatabook.com/blog/add-bank-account-in-khatabook-app/)
- Delete requires typing the book name (see S12). — [Screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/features-of-khatabook-app-14.webp)

**Flow: PDF report** [2020]: ledger > "Report" > optional start/end date and entry filter > "DOWNLOAD" or "SHARE". — [Features blog](https://khatabook.com/blog/khatabook-app-features/), [Screenshot](https://assets.dev.khatabook.com/media/uploads/2021/06/06/features-of-khatabook-4.webp)

**Flow: request payment** [2020]: ledger > "Payment" > amount (full or partial) > UPI > "Request money" via WhatsApp or SMS. — [Features blog](https://khatabook.com/blog/khatabook-app-features/)

**Flow: bank account and QR** [2020]
- Bank: More > Payment History (or QR) > Add bank account: account holder name, IFSC, account number > verify; PAN and OTP for KYC. — [Bank account blog](https://khatabook.com/blog/add-bank-account-in-khatabook-app/)
- QR: needs shop name, shop type, address with landmark, bank details, KYC, phone; free; 2 physical codes couriered in 7-8 days; one QR can serve several businesses; compatible with UPI apps. — [QR blog](https://khatabook.com/blog/get-your-free-khatabook-qr-code-delivery-at-home/)

**Flow: cashbook ("Cash Register")** [2020]: More > cash register > red "You Gave" / green "You Got" at bottom > amount and purpose > save > current balance. — [Cash register blog](https://khatabook.com/blog/cash-register-by-khatabook/). Current entry point is "OPEN CASHBOOK" on Home. — [Play screenshots](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)

**Flow: app lock** [2020]: settings dropdown > App Lock > toggle Khatabook PIN > 4-digit PIN. — [Features blog](https://khatabook.com/blog/khatabook-app-features/)

### Inferences
Rebuild specification (all inference unless covered above):
- Entities: User(phone, language) → Book(name, type, category, address, owner) → Party(kind = customer | supplier, name, phone?, address?, collection_date?, sms_enabled, sms_language, hidden?) → Entry(direction = gave | got, amount, note?, entry_date_time, created_at, attachments[], edited/deleted audit fields).
- balance(party) = sum(gave) − sum(got). > 0: "You will get" (red). < 0: "You will give" (green). = 0: settled.
- Home totals are probably the sum of positive balances and the sum of absolute negative balances kept separate (not netted); no source states this.
- Suppliers probably use identical Gave/Got maths, with a negative balance (you owe) being the normal state. No supplier screen was observed.
- Running balance should be computed in entry-date order with created_at as tie-break, and recomputed on edit, delete or back-date. This also fixes the 2021 back-dating complaint.
- Hide or disable Reminder and Collection when balance is zero or negative (help says they show when an amount is "pending").
- Store money as integer paise; format with Indian grouping.
- Calculator should show the expression and evaluate on "=" or save; Khatabook's operator precedence, M+/M- behaviour, % meaning, rounding and amount limits are undocumented.
- Shareable counterparty statement: tokenised read-only web link (mirrors the khatabook.com/s2/ links).

### Gaps
- No documentation for: settle-up action, undo or recycle bin, whether deleted entries notify the counterparty, entry edit history, maximum amount, number of attachments, future-dated entries, how opening balances work, supplier-specific rules, duplicate phone handling, cross-book transfer.
- Current reminder channel limits, message templates and whether WhatsApp sends an image card or text plus link are not documented (the preview card suggests an image).

## Key question 4: What do users praise and complain about (opportunities for a better, more premium app)?

### Takeaway
Praise centres on simplicity, speed, reminders, reports, backup and local languages; the sharpest current complaint is unsolicited loan and promotional calls plus weak privacy and account-deletion control. The review sample I could read is tiny and not representative.

### Cited Findings
**Google Play, current** — all [Google Play IN](https://play.google.com/store/apps/details?id=com.vaibhavkalpe.android.khatabook&hl=en_IN&gl=IN)
- 24 Nov 2026, Mukesh Gupta, 23 found helpful: says personal data is retained, daily loan calls during work and sleep hours, "there is no option" to delete account and personal details.
- 24 Nov 2026, Balaji Prabu, 17 helpful: "I like the Khatabook app, but the daily promotional voice calls are extremely annoying"; blocked numbers are replaced by new ones; considering switching.
- 16 Oct 2026, reviewer "Internet Explorer", 43 helpful: "Add option to move a customer across khatas. Give an option to import/export complete database. Currently dark mode does not work in hidden section." Also says hidden customers are pointless if a "click here to view hidden customers" link is shown, and dark mode has harsh colour mixing; "Overall it is a good app."
- Developer replies to all three are templated apologies directing to WhatsApp support (bit.ly/khatabookwhatsappsupport).

**Apple App Store (India)** — all [App Store reviews page](https://apps.apple.com/in/app/id1488204139?see-all=reviews&platform=iphone)
- 21 Jan (year not shown): very easy for non-tech users, credits/debits recorded in seconds, reminders and clear reports.
- 27 Sep 2025: replaces paper registers, automatic reminders, reports, backup, multiple Indian languages, clean and fast UI.
- 31 Oct 2025: positive; asks for a dedicated "reserve fund" feature.
- 7 Aug 2025: asks for barcode scanning to add items to bills.
- 3 May 2024: cannot find all contacts; wants optional transaction sync/visibility with customers.
- 10 Apr 2024: needs per-transaction or per-book currency; changing the global currency relabels old amounts (e.g. dirhams shown as rupees).
- 3 Jun 2021: used for personal expenses; likes automatic due-date reminders.
- 21 Mar 2021: alleges unexplained money deductions and unreachable support (single unverified claim, old).
- 7 Mar 2021: back-dated entries shown out of order; wants ascending PDF option (old).

### Inferences
Opportunities for a premium competitor, derived from the above and from observed screens:
- No ads, no loan upsell or marketing calls by default; explicit consent; self-serve account and data deletion. This is the strongest differentiator in current reviews.
- Full export and import (CSV/Excel/database) and moving or merging parties across books.
- Properly private hidden/archived parties (behind app lock, no visible teaser).
- A designed dark theme with accessible money colours, plus a non-colour cue (sign, arrow, label) because the app relies on red/green and its own marketing mocks are inconsistent about it.
- Date-correct ledger ordering with ascending/descending toggle in app and PDF.
- Multi-currency per book; barcode scan in billing.
- Calmer information density: the ~2024 home screen stacks coin badge, staff link, three totals, two links, bulk reminder, chips, per-row actions and a floating button.

### Gaps
- No review distribution, theme percentages or large sample; a third-party analysis page (Kimola) returned HTTP 410. Only 3 featured Play reviews and the reviews on one App Store page were read, and Apple's public review RSS feed returned no entries.
- Complaints about sync loss, slowness, delayed bill images or loan-collection conduct surfaced only in an unattributed search summary and are not reported here as findings.

## Key question 5: Competitors, features worth borrowing

### Takeaway
OkCredit is the closest ledger peer (with payment-to-ledger auto-settlement and bill-to-ledger linking); Vyapar and myBillBook are billing/inventory-first with deeper GST, stock and staff tooling.

### Cited Findings
- [2026] OkCredit (Play 4.6, 4.33L reviews, 10M+): auto-shares balance with customers after every transaction; automatic and bulk WhatsApp/SMS reminders; in-app UPI with automatic ledger settlement on payment; kacha/pakka/GST bills that create a ledger entry if unpaid; stock auto-updates from bills; works offline; real-time cloud backup; 11 languages; loans up to ₹1,00,000. — [OkCredit Play listing](https://play.google.com/store/apps/details?id=in.okcredit.merchant&hl=en_IN&gl=IN)
- [2026] Vyapar (Play 4.8, 2.01L reviews, 1Cr+): customisable invoices with logo and formats, item categories and low-stock alerts, e-invoice generation, categorised expense tracking, invoice due-date reminders and payment status. — [Vyapar Play listing](https://play.google.com/store/apps/details?id=in.android.vyapar&hl=en_IN&gl=IN)
- [2026] myBillBook (Play 4.7, 1.5L reviews, 1Cr+): 8+ invoice themes and custom fields, multi-godown stock, batch/serial and barcode, e-invoice and e-way bill, multiple businesses, staff roles with attendance and payroll, 25+ reports, WhatsApp/SMS marketing, loyalty; Silver plan ₹399/year, 14-day trial. — [myBillBook Play listing](https://play.google.com/store/apps/details?id=com.valorem.flobooks&hl=en_IN&gl=IN)
- [2026] iOS India ratings: OkCredit 4.85 (5,068); myBillBook 4.54 (3,276); Vyapar 3.71 (1,372). — [iTunes search API](https://itunes.apple.com/search?term=khatabook&country=in&entity=software&limit=25)

### Inferences
- Worth borrowing: payment auto-posting to the ledger; unpaid bill auto-creating a "You Gave" entry with stock decrement; automatic reminder schedules with bulk send; offline-first with visible sync state; role-based staff access; barcode billing; custom statement/invoice themes.

### Gaps
- Competitor claims are from their own store descriptions; none were tested.
- Excluded source: a "Khatabook UX Flow" PDF found on Squarespace is an agency wireframe flow for Chqbook's own khata product, not the Khatabook app ([PDF](https://static1.squarespace.com/static/57f4fba6d1758e0adc723b98/t/5e56c7bf91b56474936dc17d/1582745536286/Khatabook+UX+Flow.pdf)). Do not use it as evidence of Khatabook behaviour.
