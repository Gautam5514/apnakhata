# React Native architecture for a premium offline-first ledger app (JavaScript), as of 29 Nov 2026

Reading guide: **Cited Findings** are verified against the linked source on 29 Nov 2026 (items marked "search summary only" or "developer claim" are weaker). **Inferences** are recommendations, designs and code written for this note; none of the code was run on a device (only the two money helpers were run in Node). Nothing was installed into the project.

## What are the latest stable Expo SDK and React Native versions, and what are the project-creation commands?

### Takeaway
Use Expo SDK 58 (`expo` 58.1.0), React Native 0.88.1, React 19.3.0. The SDK 58 Expo Go is now in the stores, so a JavaScript `blank` project plus manually added expo-router runs on a phone and on web with only Node and no Xcode or Android Studio builds.

### Cited Findings
- `expo` latest = 58.1.0 (published 26 Nov 2026); `sdk-57` tag = 57.0.34 — [npm: expo](https://registry.npmjs.org/expo)
- `react-native` latest = 0.88.1 (27 Oct 2026); `next` = 0.89.0-rc.3 (23 Nov 2026), not stable — [npm: react-native](https://registry.npmjs.org/react-native)
- SDK 58 maps to React Native 0.88.1, React 19.3.0, `expo ~58.1.0`; `expoGoSdkVersion` is 58.0.0 — [Expo versions API](https://api.expo.dev/v2/versions/latest)
- `react` npm latest is 19.3.1, but SDK 58 pins `react` and `react-dom` to 19.3.0 — [npm: react](https://registry.npmjs.org/react), [bundledNativeModules.json for expo 58.1.0](https://unpkg.com/expo@58.1.0/bundledNativeModules.json)
- SDK 58 released 15 Oct 2026. Node: 22.13+, 24.3+, or 26+ (odd lines 23/25 unsupported). At release the post said Expo Go for SDK 58 would ship "within a few weeks", that `create-expo-app` would make SDK 57 projects until then, and that Expo Go would support only SDK 58 — [Expo SDK 58 changelog](https://expo.dev/changelog/sdk-58)
- That has since changed: the iOS App Store lists Expo Go 58.0.5, released 22 Oct 2026, "This version adds support for SDK 58", minimum iOS 16.4 (US and IN storefronts) — [App Store lookup](https://itunes.apple.com/lookup?id=982107779&country=in)
- The Google Play listing HTML also carried version string 58.0.5 — [Play listing](https://play.google.com/store/apps/details?id=host.exp.exponent); the versions API lists SDK 58 clients iOS 58.0.7 and Android 58.0.6 as direct downloads — [versions API](https://api.expo.dev/v2/versions/latest)
- `expo-template-blank`, `-default` and `-tabs` all have `latest` = `sdk-58` = 58.0.36 — [npm: expo-template-blank](https://registry.npmjs.org/expo-template-blank)
- The `blank` template is plain JavaScript (`App.js`, `index.js`; deps `expo ~58.1.0`, `expo-status-bar ~58.0.5`, `react 19.3.0`, `react-native 0.88.1`) — [blank template tarball](https://registry.npmjs.org/expo-template-blank/-/expo-template-blank-58.0.36.tgz)
- The `default` and `tabs` templates are TypeScript (`.tsx` files) — [default template tarball](https://registry.npmjs.org/expo-template-default/-/expo-template-default-58.0.36.tgz); template list: `default`, `blank`, `blank-typescript`, `tabs`, `bare-minimum` — [create-expo-app docs](https://docs.expo.dev/more/create-expo/)
- `create-expo-app` 5.0.0 is the `latest` package; it depends on `create-expo >=5.0.1` and declares node >=20 — [npm: create-expo-app](https://registry.npmjs.org/create-expo-app)
- React Native 0.88.1 engines: `^22.13.0 || ^24.3.0 || >= 26.0.0` — [npm: react-native 0.88.1](https://registry.npmjs.org/react-native/0.88.1)
- Manual expo-router install: `npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar`; add `react-native-web react-dom` for web; set `"main": "expo-router/entry"`; add `scheme` and the `expo-router` plugin to app.json; babel preset `babel-preset-expo` (config file can be deleted if not customised); `npx expo start --clear` — [Expo Router manual installation](https://docs.expo.dev/router/installation/)
- Since SDK 57-era Expo Go (changelog 3 Sep 2026), you must be logged in to both Expo CLI (`npx expo login`) and the Expo Go app to run a project in development; development builds are exempt (search summary only) — [Login now required for running projects in Expo Go](https://expo.dev/changelog/expo-go-57-login), listed on [Expo changelog](https://expo.dev/changelog)

### Inferences
- Local check: this Mac has `node v24.3.0`, npm 11.4.2. That is exactly the minimum of the supported 24.x range, so it works; do not downgrade.
- Recommended commands (tags verified, commands not executed). Create in a new subfolder:
```bash
npx create-expo-app@latest khatabook-app --template blank@sdk-58
cd khatabook-app
npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar
npx expo install react-dom react-native-web
npx expo install expo-sqlite expo-crypto expo-file-system expo-sharing expo-print expo-document-picker \
  react-native-reanimated react-native-worklets react-native-gesture-handler react-native-keyboard-controller \
  expo-linear-gradient expo-blur expo-haptics expo-font react-native-svg expo-image expo-image-picker \
  expo-contacts expo-sms expo-local-authentication expo-secure-store expo-localization expo-notifications \
  expo-splash-screen expo-system-ui @react-native-community/datetimepicker @shopify/flash-list
npm install zustand i18next react-i18next react-native-qrcode-svg lucide-react-native react-native-gifted-charts \
  @expo-google-fonts/mukta
npx expo-doctor@latest
npx expo login
npx expo start          # scan QR with Expo Go; press w for web
```
- Then: delete `App.js` and `index.js`, set `"main": "expo-router/entry"`, create `app/_layout.js`, add to app.json: `"scheme": "khatabook"`, `"plugins": ["expo-router"]`, `"web": {"bundler": "metro", "output": "single"}`. Skip `experiments.typedRoutes` (TypeScript-only benefit).
- Android over USB: with `adb` and a physical phone, `npx expo start --android` should open/install Expo Go on the device. If LAN discovery fails, use `npx expo start --tunnel`.
- Command-Line-Tools-only means no `expo run:ios` / prebuild iOS builds. Keep every dependency Expo-Go-compatible; EAS cloud development builds are the escape hatch (iOS device builds generally need a paid Apple developer account).

### Gaps
- The Expo Go Android version available through Play per region/device was not confirmed beyond the listing string.
- SDK 59 timing not researched; only canaries exist on npm.

## Which libraries and versions, and which work in Expo Go and web?

### Takeaway
Always add native libraries with `npx expo install`: npm "latest" is ahead of what Expo Go ships for several of them. Everything recommended below works in Expo Go (with Face ID and some permission caveats); MMKV does not.

### Cited Findings
Versions pinned by SDK 58 — [bundledNativeModules.json](https://unpkg.com/expo@58.1.0/bundledNativeModules.json); npm latest — [npm registry](https://registry.npmjs.org/):

| Package | SDK 58 pin | npm latest (if different) |
|---|---|---|
| expo-router | ~58.0.33 | |
| expo-sqlite | ~58.0.18 | |
| react-native-reanimated | **4.7.1** | 4.8.0 |
| react-native-worklets | **0.13.0** | 0.14.0 |
| react-native-gesture-handler | **~3.3.0** | 3.5.0 |
| react-native-screens | ~4.30.1 | |
| react-native-safe-area-context | ~5.11.1 | |
| react-native-keyboard-controller | **1.22.7** | 1.24.0 |
| react-native-svg | 15.16.0 | 15.16.1 |
| react-native-web | ~0.21.4 | |
| @shopify/react-native-skia | 2.14.0 | |
| @shopify/flash-list | ~2.3.2 | 2.3.3 |
| @react-native-async-storage/async-storage | **2.2.0** | 3.1.1 |
| @react-native-community/datetimepicker | 9.2.1 | |
| expo-linear-gradient / expo-blur / expo-glass-effect | ~58.0.4 / ~58.0.6 / ~58.0.6 | |
| expo-haptics / expo-font / expo-symbols | ~58.0.8 / ~58.0.12 / ~58.0.5 | |
| expo-print / expo-sharing / expo-linking | ~58.0.9 / ~58.0.24 / ~58.0.17 | |
| expo-file-system / expo-document-picker | ~58.0.15 / ~58.0.5 | |
| expo-contacts / expo-image-picker / expo-image | ~58.0.11 / ~58.0.10 / ~58.0.19 | |
| expo-local-authentication / expo-secure-store / expo-crypto | ~58.0.3 / ~58.0.3 / ~58.0.9 | |
| expo-localization / expo-sms / expo-notifications | ~58.0.5 / ~58.0.3 / ~58.1.10 | |
| @expo/vector-icons | ^15.0.2 | 15.1.1 |

Pure-JS / unpinned (npm latest) — [npm registry](https://registry.npmjs.org/): zustand 5.1.0; jotai 3.0.2; @gorhom/bottom-sheet 5.2.14 (5.0.0-alpha.11 tagged alpha); react-native-gifted-charts 1.4.83; victory-native 43.1.1; react-native-qrcode-svg 6.3.56; lucide-react-native 1.84.0; @react-native-vector-icons/material-design-icons 14.0.0; i18next 27.2.10; react-i18next 18.0.3; i18n-js 4.5.4; drizzle-orm 0.45.4 (1.0 still beta); react-native-mmkv 4.3.2 + react-native-nitro-modules 0.37.2; @react-navigation/native 7.5.2 (8.0 alpha); @expo-google-fonts/mukta 0.4.1, /hind 0.4.1, /noto-sans-devanagari 0.4.2, /inter 0.4.2; date-fns 4.4.0; dayjs 1.11.23.

Compatibility facts:
- Reanimated 4.7.1 peers: RN 0.86–0.88, worklets 0.13.x. Reanimated 4.8.0 peers: RN 0.87–0.89, worklets 0.14.x — [npm 4.7.1](https://registry.npmjs.org/react-native-reanimated/4.7.1), [npm 4.8.0](https://registry.npmjs.org/react-native-reanimated/4.8.0)
- Reanimated is in Expo Go and web; install with `npx expo install react-native-reanimated react-native-worklets`; "No additional configuration is required", babel-preset-expo adds the plugin — [Expo Reanimated](https://docs.expo.dev/versions/v58.0.0/sdk/reanimated/)
- @gorhom/bottom-sheet 5.2.14 peers: reanimated >=3.16 or >=4, gesture-handler >=2.16.1 — [npm](https://registry.npmjs.org/@gorhom/bottom-sheet/5.2.14). Open reports (search summary only): modal keeps old top inset after rotation on SDK 58 / RNGH 3.3.0 — [issue #2793](https://github.com/gorhom/react-native-bottom-sheet/issues/2793); Reanimated warning when BottomSheetScrollView mounts with RNGH 3.2.1 (sheet still works) — [issue #2758](https://github.com/gorhom/react-native-bottom-sheet/issues/2758)
- Expo Router form sheets: `presentation: 'formSheet'`, `sheetAllowedDetents` (fractions or `'fitToContents'`), `sheetInitialDetentIndex`, `sheetGrabberVisible` (iOS), `sheetCornerRadius`. Android: max 3 detents, no native header or nested stack inside the sheet; web behaviour undocumented — [Expo Router modals](https://docs.expo.dev/router/advanced/modals/)
- Developer report: "How we made an Expo app feel native: Reanimated 4, real form sheets and haptics" by dev.to user `oddeggs` (Expo 58, RN 0.88, Reanimated 4.7.0, RNGH 3.2.1) replaced hand-drawn sheets with native form sheets, uses a four-word haptics wrapper, fires haptics on finger release, uses `scheduleOnRN` from worklets, honours Reduce Motion, and warns that worklet default parameters referencing imports can be undefined — [article](https://dev.to/oddeggs/how-we-made-an-expo-app-feel-native-reanimated-4-real-form-sheets-and-haptics-244c)
- Native tabs: `expo-router/native-tabs` in SDK 58+ (`unstable-native-tabs` in 54–57); on web they fall back to a basic implementation (use `_layout.web` for a custom one) — [native tabs docs](https://docs.expo.dev/router/advanced/native-tabs/)
- expo-blur: in Expo Go and web; on Android (stable since SDK 55) real blur needs content wrapped in `BlurTargetView`, passed via `blurTarget` with `blurMethod`; below Android 12 it falls back to the much less efficient RenderScript — [BlurView docs](https://docs.expo.dev/versions/v58.0.0/sdk/blur-view/)
- expo-glass-effect is iOS/tvOS only — [GlassEffect docs](https://docs.expo.dev/versions/v58.0.0/sdk/glass-effect/)
- expo-haptics: Android should prefer `performAndroidHapticsAsync` over the Vibrator-based calls; web uses the Vibration API (browser-dependent); iOS does nothing in some states such as Low Power Mode — [Haptics docs](https://docs.expo.dev/versions/v58.0.0/sdk/haptics/)
- `@expo/vector-icons` "will be deprecated and is not recommended" — [icons guide](https://docs.expo.dev/guides/icons/); Expo recommends `@react-native-vector-icons/*` (works in Expo Go; codemod `npx @react-native-vector-icons/codemod`; do not mix both families) — [Moving away from @expo/vector-icons, 9 Jun 2026](https://expo.dev/blog/moving-away-from-expo-vector-icons)
- lucide-react-native peers on react-native-svg 12–15 and React up to 19 — [npm](https://registry.npmjs.org/lucide-react-native/1.84.0)
- Fonts: expo-font is in Expo Go; config plugin is recommended for native builds; runtime `useFonts` works on all platforms — [Font docs](https://docs.expo.dev/versions/v58.0.0/sdk/font/)
- react-native-gifted-charts peers: react-native-svg and expo-linear-gradient (or react-native-linear-gradient) — [npm](https://registry.npmjs.org/react-native-gifted-charts/1.4.83)
- victory-native 43.x now peers on a package named `react-native-skia` (>=2.15.x <3), while 42.0.1 peers on `@shopify/react-native-skia` >=2.6.0 <3 — [npm: victory-native](https://registry.npmjs.org/victory-native). Skia is in Expo Go; web needs CanvasKit setup — [Skia docs](https://docs.expo.dev/versions/v58.0.0/sdk/skia/)
- react-native-keyboard-controller is included in Expo Go — [docs](https://docs.expo.dev/versions/v58.0.0/sdk/keyboard-controller/)
- react-native-mmkv v4 is a Nitro module needing `react-native-nitro-modules`, RN 0.76+, and `npx expo prebuild`; lists web support — [MMKV README](https://github.com/mrousavy/react-native-mmkv). Secondary source: not usable in Expo Go (search summary only) — [DeepWiki](https://deepwiki.com/mrousavy/react-native-mmkv/6.3-expo-configuration)

### Inferences
| Concern | Choice | Expo Go | Web | Why / caveat |
|---|---|---|---|---|
| Navigation | expo-router 58 | yes | yes | Default Expo path, URL routes help web preview and deep links. React Navigation 7.5 is the alternative; 8 is alpha. |
| Ledger data | expo-sqlite (raw SQL + repositories) | yes | yes, with headers | Relational, transactions, aggregates. Skip Drizzle: its main benefit is TS typing. |
| Small settings | `expo-sqlite/kv-store` | yes | yes | Removes AsyncStorage; MMKV rejected (not in Expo Go). |
| State | SQLite is truth; zustand for UI/session state only | yes | yes | Do not mirror ledger rows into a global store. |
| Motion/gestures | reanimated 4.7.1, worklets 0.13.0, RNGH 3.3 | yes | yes | Install only via `expo install`; a newer worklets JS than the Expo Go binary will fail at runtime. |
| Sheets | expo-router formSheet first; gorhom 5.2.14 only where a custom in-screen sheet is needed | yes | verify | gorhom needs `GestureHandlerRootView`; test rotation. |
| Tabs | JS `Tabs` with custom tab bar (consistent premium look, web parity); NativeTabs if platform-native look preferred | yes | yes | |
| Surfaces | expo-linear-gradient; expo-blur used sparingly; glass effect iOS-only enhancement | yes | gradient/blur yes | Always give a solid-colour fallback on Android. |
| Icons | lucide-react-native (consistent stroke set) | yes | yes | Or `@react-native-vector-icons/*`. Avoid new use of `@expo/vector-icons`. |
| Fonts | `useFonts` with Mukta (or Hind / Noto Sans Devanagari) for Latin+Devanagari | yes | yes | Config-plugin embedding does not apply to Expo Go. Check that the chosen font has the rupee sign and tabular figures. |
| Charts | gifted-charts, or small hand-drawn react-native-svg bars/donut | yes | likely | Avoid victory-native 43 (peer name conflicts with Expo's Skia). |
| Lists | FlashList 2.3.x (FlatList is fine under a few hundred rows) | yes | yes | |
| Keyboard | react-native-keyboard-controller 1.22.7 | yes | check | |
| QR | react-native-qrcode-svg | yes | likely | Pure JS over react-native-svg. |

### Gaps
- Web support of gorhom/bottom-sheet, gifted-charts, keyboard-controller and qrcode-svg with these exact versions was not verified.
- Expo Go inclusion of FlashList was not separately checked (it is in the SDK pin list).

## Device integrations: PDF, sharing, reminders, UPI, contacts, images, app lock, localisation

### Takeaway
All needed modules are in Expo Go, but contacts, SMS, biometrics and SecureStore have no web support and need `.web.js` fallbacks. UPI links to personal VPAs can be refused, so always show a QR plus copyable UPI ID and never auto-mark a payment as received.

### Cited Findings
- expo-print: Expo Go, Android/iOS/web; `printToFileAsync({ html })` writes a PDF to cache; on web it opens the print dialog (prints the current page); iOS HTML cannot use local asset URLs (inline base64); `margins` is iOS-only — [Print docs](https://docs.expo.dev/versions/v58.0.0/sdk/print/)
- expo-sharing web uses the Web Share API: limited browser support, HTTPS required, local file URIs cannot be shared; check `isAvailableAsync()` — [Sharing docs](https://docs.expo.dev/versions/v58.0.0/sdk/sharing/)
- expo-file-system uses `new File(Paths.cache, name)` / `File.pickFileAsync()` style API; platforms Android, iOS, tvOS, in Expo Go — [FileSystem docs](https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/)
- expo-sms: Android/iOS, Expo Go; Android always resolves `{ result: 'unknown' }` — [SMS docs](https://docs.expo.dev/versions/v58.0.0/sdk/sms/)
- Push notifications are unavailable in Expo Go on Android since SDK 53; local notifications remain available — [Notifications docs](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/)
- `sms:+number` is a common URL scheme; Android 11+ needs manifest intent queries declared; iOS `canOpenURL` needs `LSApplicationQueriesSchemes` and that configuration cannot be tested in Expo Go — [Linking into other apps](https://docs.expo.dev/linking/into-other-apps/)
- WhatsApp click-to-chat: `https://wa.me/<countrycode+number>?text=<urlencoded>`; no `+`, brackets, dashes or leading trunk zero (search summary only) — [WhatsApp FAQ](https://whatsapp.com/faq/en/general/26000030), [Bird explainer](https://bird.com/explained/whatsapp/what-is-a-whatsapp-click-to-chat-link)
- NPCI UPI Linking Spec v1.6 (draft, Nov 2017; third-party hosted copy): `upi://pay?...`; `pa` and `pn` mandatory; `am` optional in static, mandatory in dynamic mode; `tr` optional static / conditional dynamic (mandatory for merchants); `tn`, `mc`, `tid` optional; `cu` only `INR`; `mam` minimum amount — [spec PDF](https://www.labnol.org/files/linking.pdf)
- Developer claim: since 1 Apr 2024 NPCI has UPI apps block link/button payments to personal VPAs (show QR and UPI ID as text too); gallery-scanned QR to a personal VPA capped at ₹2,000; since 30 Jun 2025 apps show the bank-registered name, not `pn`. "The upi:// link format: build a UPI payment QR without a gateway", dev.to user `ezyupi` (sells a related tool) — [article](https://dev.to/ezyupi/the-upi-link-format-build-a-upi-payment-qr-without-a-gateway-1n26)
- Developer claim: refusal can arrive after PIN entry (author cites circular OC-76A); offer "pay by UPI ID" fallback and never offer a second route while a payment is pending. "The PIN was accepted and the UPI payment still failed: designing a fallback for a rule outside your app", dev.to user `ashwar_sadh_f7abe6f82c8e9` (AI-drafted, own app) — [article](https://dev.to/ashwar_sadh_f7abe6f82c8e9/the-pin-was-accepted-and-the-upi-payment-still-failed-designing-a-fallback-for-a-rule-outside-your-l8c)
- expo-contacts SDK 58: class-based API (`Contact.presentPicker()`, `contact.getDetails(fields)`, `Contact.getAll()`, iOS 18 `Contact.presentAccessPicker()`); old function-style methods are deprecated and throw at runtime unless imported from `expo-contacts/legacy`; Android/iOS, Expo Go — [Contacts docs](https://docs.expo.dev/versions/v58.0.0/sdk/contacts/)
- expo-image-picker: Android/iOS/web, Expo Go; no permission request needed to open the library; default `allowsEditing: false` returns originals (including HEIC/AVIF); web picker needs a user gesture; handle Android activity destruction with `getPendingResultAsync` — [ImagePicker docs](https://docs.expo.dev/versions/v58.0.0/sdk/imagepicker/)
- expo-local-authentication: Android/iOS only; Face ID is not supported in Expo Go (without the usage description iOS authenticates with device passcode) — [LocalAuthentication docs](https://docs.expo.dev/versions/v58.0.0/sdk/local-authentication/)
- expo-secure-store: Android/iOS/tvOS only; large values (~2048 bytes) have been rejected historically; `requireAuthentication` unsupported in Expo Go when biometrics are available; such items become inaccessible after biometric changes; Android data is lost on uninstall, iOS may persist — [SecureStore docs](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/)
- expo-localization: Expo Go and web; synchronous `getLocales()`; on Android re-read on foreground since locale can change; works with react-i18next — [Localization docs](https://docs.expo.dev/versions/v58.0.0/sdk/localization/)
- react-i18next 18.0.3 requires i18next >=27.0.1 — [npm](https://registry.npmjs.org/react-i18next/latest)
- Hermes `Intl.NumberFormat` is partial — [FormatJS Hermes guide](https://formatjs.github.io/docs/guides/react-native-hermes), [Hermes IntlAPIs](https://github.com/facebook/hermes/blob/main/doc/IntlAPIs.md) (search summary only; neither addresses `en-IN` grouping)

### Inferences
- UPI + WhatsApp helpers:
```js
export function upiUri({ vpa, name, amountPaise, note }) {
  const q = [['pa', vpa], ['pn', name], ['cu', 'INR']];
  if (amountPaise > 0) q.push(['am', (amountPaise / 100).toFixed(2)]);
  if (note) q.push(['tn', note.slice(0, 50)]);
  return 'upi://pay?' + q.map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%40/g, '@')}`).join('&');
}
export function waLink(phone, text) {
  let d = String(phone).replace(/\D/g, '').replace(/^0+/, '');
  if (d.length === 10) d = '91' + d;        // India default
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}
// open: await Linking.openURL(url) inside try/catch; do not gate on canOpenURL in Expo Go
```
- Reminder screen: WhatsApp button, SMS button (`SMS.sendSMSAsync([phone], message)`; the user presses send), "Show QR" with VPA copy. A text deep link cannot attach a PDF; share the PDF through the system share sheet, where the user picks WhatsApp and the contact.
- Record "reminder opened", never "reminder delivered". Include the UPI ID as plain text in the message; many chat apps do not make `upi://` links tappable.
- PDF: pure function `buildStatementHtml(party, rows, locale)`; escape all user text; `<thead>` for repeated headers; then `printToFileAsync` → rename → `Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' })`. On web render a print-only route and call `window.print()`. Test Devanagari rendering and page breaks on both phones.
- Attachments: copy picked images into the document directory (cache can be purged), downscale, store relative paths in the DB (iOS container paths change).
- App lock: 4–6 digit PIN stored as salted hash (`expo-crypto`) in SecureStore, biometrics as a shortcut with PIN always available; lock on cold start and after N seconds in background via `AppState`; attempt back-off. This is a UI gate, not encryption: the SQLite file is unencrypted in Expo Go. Web: `lock.web.js` with PIN only, labelled preview-only.
- i18n: `i18next` + `react-i18next`, `locales/en.json` and `locales/hi.json`, default from `getLocales()[0].languageCode`, user override in kv-store. Keep ledger terms as keys (`youGave`, `youGot`, `youWillGet`, `youWillGive`). Hermes may need `Intl.PluralRules` polyfill for i18next plurals (unverified).
- Money formatting without Intl (run in Node: `123456700 → ₹12,34,567`, `-100005 → -₹1,000.05`, `'1,234.5' → 123450`):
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

### Gaps
- No official NPCI circular text was retrieved for the P2P intent restriction, the ₹2,000 gallery-QR cap or the displayed-name rule; confirm before relying on them. A newer linking spec than v1.6 was not found.
- Whether `Contact.presentPicker()` needs contacts permission on Android in SDK 58 is unverified; request permission if it rejects.
- DLT/TRAI implications of app-composed SMS and WhatsApp business policy were not researched.

## What data model should a ledger use (money, balances, soft delete, audit, backup/export)?

### Takeaway
Normalised SQLite with integer paise, balances derived by SQL (never stored as truth), soft delete plus trigger-written audit rows, and versioned JSON backup plus CSV/PDF export.

### Cited Findings
- Developer report: offline-first SQLite app layered Screen → Hook → Repository → SQLite, with JSON export/import for backup, noting a backup only protects against device loss if stored elsewhere. "Building an Offline-First React Native App with SQLite", dev.to user `bootloader99` — [article](https://dev.to/bootloader99/building-an-offline-first-react-native-app-with-sqlite-3e2b)
- Developer report: append-only event rows, client UUIDs, a monotonic `device_seq` persisted in SQLite (timestamps alone mis-ordered events), indexes matched to screen queries, sync fields kept apart from domain fields. "React Native offline-first: SQLite schema for speed", dev.to user `sathish_daggula` — [article](https://dev.to/sathish_daggula/react-native-offline-first-sqlite-schema-for-speed-1mcm)
- expo-sqlite offers `backupDatabaseAsync`, `serializeAsync` (database as `Uint8Array`) and `deserializeDatabaseAsync` (in memory), including on web; migrations are documented with `PRAGMA user_version` in `SQLiteProvider onInit`; a change listener exists via `enableChangeListener` — [SQLite docs](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/)

### Inferences
Schema (design for this app; not executed):
```sql
PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;
CREATE TABLE business (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT, upi_vpa TEXT, logo_path TEXT,
  currency TEXT NOT NULL DEFAULT 'INR', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER);
CREATE TABLE party (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id),
  kind TEXT NOT NULL CHECK (kind IN ('CUSTOMER','SUPPLIER')), name TEXT NOT NULL, phone TEXT, address TEXT, photo_path TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER);
CREATE TABLE txn (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id),
  party_id TEXT NOT NULL REFERENCES party(id),
  direction TEXT NOT NULL CHECK (direction IN ('GAVE','GOT')),
  amount_paise INTEGER NOT NULL CHECK (typeof(amount_paise)='integer' AND amount_paise > 0),
  entry_date TEXT NOT NULL,              -- 'YYYY-MM-DD' local business date
  note TEXT, attachment_path TEXT, is_opening INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER);
CREATE TABLE cashbook_entry (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id),
  direction TEXT NOT NULL CHECK (direction IN ('IN','OUT')),
  amount_paise INTEGER NOT NULL CHECK (typeof(amount_paise)='integer' AND amount_paise > 0),
  mode TEXT NOT NULL CHECK (mode IN ('CASH','ONLINE')), category TEXT, note TEXT, entry_date TEXT NOT NULL,
  source_txn_id TEXT UNIQUE REFERENCES txn(id), version INTEGER NOT NULL DEFAULT 1,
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

CREATE TRIGGER txn_audit_u AFTER UPDATE ON txn BEGIN
  INSERT INTO audit_log(entity, entity_id, action, before_json, after_json, at) VALUES ('txn', OLD.id,
    CASE WHEN OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN 'DELETE'
         WHEN OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN 'RESTORE' ELSE 'UPDATE' END,
    json_object('amount_paise',OLD.amount_paise,'direction',OLD.direction,'entry_date',OLD.entry_date,'note',OLD.note,'party_id',OLD.party_id,'version',OLD.version),
    json_object('amount_paise',NEW.amount_paise,'direction',NEW.direction,'entry_date',NEW.entry_date,'note',NEW.note,'party_id',NEW.party_id,'version',NEW.version),
    NEW.updated_at);
END;
CREATE TRIGGER txn_no_delete BEFORE DELETE ON txn BEGIN SELECT RAISE(ABORT,'soft delete only'); END;
CREATE TRIGGER audit_no_update BEFORE UPDATE ON audit_log BEGIN SELECT RAISE(ABORT,'append only'); END;
CREATE TRIGGER audit_no_delete BEFORE DELETE ON audit_log BEGIN SELECT RAISE(ABORT,'append only'); END;
```
Add a matching AFTER INSERT audit trigger for `txn`, and the same pair for `cashbook_entry` and `party`.

Balance rules:
- `balance = SUM(GAVE) - SUM(GOT)` over non-deleted rows. `> 0` = "You will get" (party owes you); `< 0` = "You will give" (advance, or you owe supplier); `0` = settled. Same sign rule for customers and suppliers; only labels/filters differ.
- Opening balance is an ordinary `txn` with `is_opening = 1`.
- Dashboard "will get" = sum of positive party balances; "will give" = absolute sum of negative ones. Do not net them against each other.
- Running balance: `SUM(CASE direction WHEN 'GAVE' THEN amount_paise ELSE -amount_paise END) OVER (ORDER BY entry_date, created_at, id)`. Compute it over the full history, then apply date filters in an outer query so the opening figure stays correct.
```sql
SELECT p.id, p.name,
  COALESCE(SUM(CASE t.direction WHEN 'GAVE' THEN t.amount_paise WHEN 'GOT' THEN -t.amount_paise END),0) AS balance_paise,
  MAX(t.created_at) AS last_activity
FROM party p LEFT JOIN txn t ON t.party_id = p.id AND t.deleted_at IS NULL
WHERE p.business_id = ? AND p.kind = ? AND p.deleted_at IS NULL
GROUP BY p.id ORDER BY COALESCE(MAX(t.created_at), p.created_at) DESC;
```
- Cashbook: cash in hand = `IN - OUT` for `mode='CASH'`; day view = opening (all earlier dates) + day in − day out. A credit sale is not cash: create a linked cashbook row only when money actually moved (explicit toggle), and soft-delete/update it in the same transaction as its `txn`.
- JS numbers stay exact to 2^53−1 paise (about ₹90 lakh crore), so plain `Number` is fine; never `REAL`, never `parseFloat(x)*100`. Cap input length.
- Soft-deleting a party hides its transactions via the join; do not cascade-delete.
- IDs from `Crypto.randomUUID()`; keep `version`, `updated_at`, `deleted_at` for future sync. Full event sourcing (as in the cited workout app) is unnecessary here: current-state rows plus audit log give simpler balance queries.
- Backup: `{ format:'ledger-backup', schemaVersion, exportedAt, checksum, tables:{...} }` JSON including soft-deleted rows and audit log; attachments need a separate bundle (JSON alone omits images). Restore: validate version and checksum, take an automatic pre-restore copy, load into a fresh database inside a transaction (the no-delete triggers block in-place wipes), then verify per-party balance totals. CSV export: UTF-8 BOM for Hindi in Excel, amounts in rupees with 2 decimals, prefix text beginning `= + - @` to block formula injection. Show "last backup" age in settings.

### Gaps
- JSON1 functions and window functions are assumed present in Expo's bundled SQLite; the exact SQLite version was not checked.
- Legal record-retention or tax (GST) requirements were not researched.

## What code-architecture patterns suit this app?

### Takeaway
Thin route files, feature hooks, a repository layer that alone touches SQL, pure domain functions, and platform-specific service files for anything missing on web.

### Cited Findings
- `SQLiteProvider` + `useSQLiteContext()` is the documented injection pattern; `onInit` runs migrations; `useSuspense` is available — [SQLite docs](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/)

### Inferences
```
app/                 routes only: _layout.js, (tabs)/{parties,cashbook,reports,more}.js,
                     party/[id].js, txn/new.js (formSheet), lock.js
src/db/              migrations.js, writeQueue.js, repos/{partyRepo,txnRepo,cashbookRepo}.js
src/domain/          money.js, balance.js, upi.js, statementHtml.js, validators.js   (pure, unit-tested)
src/features/<x>/    hooks and components (usePartyList, useLedger, AmountKeypad)
src/services/        share.js, contacts.js + contacts.web.js, lock.js + lock.web.js, reminders.js, backup.js
src/ui/              theme.js (colour/type/spacing/motion tokens), haptics.js, Text, Money, Sheet, Button
src/store/           zustand: activeBusinessId, language, theme, lock state
src/i18n/            index.js, en.json, hi.json
```
- Use JSDoc `@typedef` for entity shapes; validate at repository boundaries since there is no compiler.
- Writes go through one serialised queue so concurrent calls cannot interleave:
```js
let tail = Promise.resolve();
export function write(db, fn) {
  const run = tail.then(async () => {
    let out; await db.withTransactionAsync(async () => { out = await fn(db); }); return out;
  });
  tail = run.catch(() => {});
  return run.then((v) => { useDbVersion.getState().bump(); return v; });
}
```
(`withTransactionAsync` works on web and keeps foreign keys; reads issued during it can still join it, so await writes before refetching.) `useQuery`-style hooks re-run when `dbVersion` changes or the screen focuses.
- Migrations: ordered array of SQL steps; each step in a transaction, then set `PRAGMA user_version`. Never edit a shipped step.
- Premium feel: motion and colour tokens in one file; one haptics wrapper (selection, light, medium, success); animate on the UI thread; respect Reduce Motion; tabular numerals; green/red always paired with a text label.
- Tests: Jest (`jest-expo`) on `src/domain` (rounding, signs, lakh formatting, backup round-trip).

### Gaps
- No source was checked for a published reference architecture specific to ledger apps in JavaScript.

## What are the known gotchas (New Architecture, expo-sqlite on web, Reanimated setup)?

### Takeaway
The main traps are version drift from `npm install`, expo-sqlite web headers and transaction semantics, SDK 58 breaking changes, and Expo Go's single-SDK and login constraints.

### Cited Findings
- SDK 55 and later run only on the New Architecture; it cannot be disabled — [New Architecture guide](https://docs.expo.dev/guides/new-architecture/)
- expo-sqlite web needs `config.resolver.assetExts.push('wasm')` and `Cross-Origin-Embedder-Policy: credentialless` plus `Cross-Origin-Opener-Policy: same-origin` for `SharedArrayBuffer` (also on any production host, or via the expo-router plugin `headers` on Expo Hosting) — [SQLite docs](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/)
- `withTransactionAsync` is not exclusive; `withExclusiveTransactionAsync` is unsupported on web and uses a new connection where `PRAGMA foreign_keys = ON` does not apply; `execAsync` does not escape parameters; finalize prepared statements in `finally`; SQLCipher is not available in Expo Go — [SQLite docs](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/)
- SDK 58 breaking changes: libSQL removed from expo-sqlite; expo-router navigation core reworked and much of the forked React Navigation API removed (`expo-router/react-navigation` imports may need changes); server output is default when `web.output` is unset; `@expo/ui` and `expo-symbols` optional peers; iOS scene life cycle required; R8 on by default for Android release; RN 0.87 removed APIs including `InteractionManager` — [SDK 58 changelog](https://expo.dev/changelog/sdk-58)

### Inferences
- metro.config.js:
```js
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
- Preview web at `http://localhost`, in Chrome first: `SharedArrayBuffer` needs a secure context (plain LAN IP will not qualify) and Safari's handling of `credentialless` is doubtful. If the header injection does not apply to the HTML document, check `crossOriginIsolated` in the console.
- Set `web.output: "single"` so SQLite code is not executed during server rendering. COEP can block third-party images/fonts without CORP headers; bundle assets.
- Cross-origin isolation, no biometrics/SecureStore/contacts/SMS and print-dialog-only PDF make web a layout preview, not a parity target.
- Reanimated: no `babel.config.js` plugin entry; do not add the old `react-native-reanimated/plugin` by hand; run `npx expo start --clear` after dependency changes; read/write shared values only in worklets/handlers, not during render. RNGH 3 introduces a newer API; the cited SDK 58 developer article still uses the `Gesture.Pan()` builder.
- Do not copy pre-2026 tutorials: old expo-contacts and FileSystem calls, `InteractionManager`, `@expo/vector-icons`, `unstable-native-tabs`.
- Expo Go limits for this app: no Face ID, no custom native modules (MMKV, SQLCipher), no Android push, custom splash/icon/app name not representative, one SDK version only. Plan a development build before real release.

### Gaps
- The current docs page showed no "alpha" label for expo-sqlite web, and browser-by-browser behaviour (especially Safari/OPFS, multiple tabs) was not verified.
- Nothing was run end to end on a phone or browser; first task after scaffolding should be a smoke test of SQLite (device and web), form sheet, PDF share and the UPI QR.
