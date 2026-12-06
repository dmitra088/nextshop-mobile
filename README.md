# nextshop-mobile

[![CI](https://github.com/dmitra088/nextshop-mobile/actions/workflows/ci.yml/badge.svg)](https://github.com/dmitra088/nextshop-mobile/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

> Part of **[NextShop](https://github.com/dmitra088/nextshop-infra)**: Next.js 16 multi-zone microfrontends with Express 5 + PostgreSQL
> services. [Live demo](https://140-245-254-0.sslip.io) · [Architecture](https://github.com/dmitra088/nextshop-infra/blob/main/docs/architecture.md) ·
> [All eleven repos](https://github.com/dmitra088/nextshop-infra#repos)

The NextShop app for **iOS and Android**, built with React Native and Expo (SDK 58, Expo Router, TypeScript). It shares
accounts and the catalog with the web store: sign-in goes to the same auth-service, products come from catalog-service,
and the cart, saved items, checkout, orders, returns and addresses run on the device until order-service ships, as they
do in the web zones.

<p align="center">
  <img src="docs/images/home.png" alt="Home" width="200">
  <img src="docs/images/category.png" alt="A category listing" width="200">
  <img src="docs/images/product.png" alt="A product page" width="200">
  <img src="docs/images/sign-in.png" alt="The sign-in sheet at the checkout gate" width="200">
</p>
<p align="center">
  <img src="docs/images/review.png" alt="Checkout review step" width="200">
  <img src="docs/images/order-placed.png" alt="Order placed" width="200">
  <img src="docs/images/account.png" alt="Account, signed in" width="200">
  <img src="docs/images/home-dark.png" alt="Home in dark mode" width="200">
</p>

## Highlights

- **A sign-in sheet that brings you back.** Anything that needs an account (checkout, saving, orders, returns) opens the
  sheet with a `next` route, and signing in or creating an account returns you there: the right checkout step, the
  saved list, or the order a link pointed at. Protected routes use `Stack.Protected`, and an unsafe `next` falls back
  to Account.
- **Real APIs, or none at all.** With `EXPO_PUBLIC_API_URL` set, the app signs in through Better Auth's REST API
  (email and password, Google with a native ID token, Apple on iOS) and reads catalog-service. Without it, every call
  is answered on the device from the same mock data, so the app runs with no backend.
- **Native on each platform.** On iOS the sign-in sheet is a page sheet with Sign in with Apple. On Android it opens
  full screen, and hardware back closes it, steps back through checkout and exits at a tab root. Both are edge to edge,
  with keyboard-aware forms.
- **The session stays on the device.** The session token lives only in the Keychain / Keystore (expo-secure-store) and
  is restored before the splash screen hides; a 401 signs you out cleanly.
- **Light and dark, accessible.** It follows the system or an in-app Appearance setting, and every control has a
  screen-reader label and state, a 44 dp target (a link inside a sentence keeps the height of its line, as WCAG
  allows), capped Dynamic Type and Reduce Motion support.
- **Tested on both platforms.** More than 1,500 Jest tests run under the iOS and Android presets, including the spec's
  acceptance checklist driven end to end through the router.

## Where the data comes from

| Area                                                              | Source                                                                                                                                                     |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign-in, sign-up, password reset, session                         | auth-service: Better Auth's REST API. The session cookie is read from `set-cookie` and kept in SecureStore; `Origin` is sent only on cookie-bearing writes |
| Departments, listings, search, product pages                      | catalog-service's public endpoints (prices arrive in cents)                                                                                                |
| Cart, saved items, checkout, orders, tracking, returns, addresses | On the device: zustand stores persisted with AsyncStorage, plus seed orders `1001` and `0994` for `priya@example.com`                                      |

Leave `EXPO_PUBLIC_API_URL` unset and sign-in and the catalog switch to bundled mocks as well.

## Run it

You need Node 24 (`.nvmrc`) and Android Studio (SDK and an emulator) or Xcode on a Mac. The app uses native modules
(Google Sign-In, Apple Authentication, SecureStore, Keyboard Controller), so it runs in a development build rather than
Expo Go:

```sh
npm ci
npx expo run:android      # builds and installs the dev client, then starts Metro
npx expo run:ios          # macOS only
```

After the first build, `npm start` serves the JavaScript to the installed app.

On Windows, the Ninja that comes with the Android SDK's CMake 3.22.1 can't open paths longer than 260 characters, and
native modules go past that from a deeply nested folder. When prebuild runs on Windows, `app.config.ts` sets Expo's
`expo.android.cmakeObjectPathMax` Gradle property to 250, so CMake shortens long object file paths and the Android build
also works from a nested folder such as the NextShop workspace's `mobile/`.

**Mock mode** is the default (no `.env`). Sign in with any email and a password of 4+ characters (`wrong` shows the
error state); creating an account needs 8+. Track order `1001` or `0994` with `priya@example.com`.

**Against the APIs**, copy `.env.example` to `.env` (it points at `http://localhost:3000`) and start the NextShop
workspace as the [nextshop-infra quick start](https://github.com/dmitra088/nextshop-infra#quick-start-windows-powershell-or-git-bash)
describes: its `npm run dev` serves the gateway on port 3000. On an Android emulator or a USB device, forward the port
with `adb reverse tcp:3000 tcp:3000`.

| Variable                                                               | What it does                                                                                       |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_API_URL`                                                  | The gateway in front of auth-service and catalog-service. Unset: mock mode                         |
| `EXPO_PUBLIC_WEB_URL`                                                  | The web store's origin: the `Origin` auth-service trusts, and the base of the legal and help links |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Google Sign-In; the web client ID must match auth-service's Google provider                        |
| `EXPO_PUBLIC_APPLE_SIGN_IN`                                            | `true` shows Sign in with Apple on iOS (off until auth-service configures the Apple provider)      |

`eas.json` has `development`, `preview` (an installable APK) and `production` profiles for EAS Build, which needs your
own Expo account and project.

## Project structure

```
src/
  app/          Expo Router routes: thin files that render a feature's screen
  features/     one folder per area (auth, home, catalog, product, cart, checkout, orders, account…): screens,
                private components and hooks, tests
  components/   the shared UI kit, styled only with the design tokens
  data/         API clients, mocks, error mapping and TanStack Query hooks
  domain/       types and business rules (pure functions, unit tested)
  store/        zustand stores: session, cart, saved, checkout draft, settings
  hooks/        hooks shared across features
  theme/        design tokens and the light/dark runtime
  lib/          formatting, the `next` contract, small helpers
  test/         render helpers, the router harness and the acceptance tests
docs/           the product spec the app implements
```

## Scripts

| Script                            | Does                                                                      |
| --------------------------------- | ------------------------------------------------------------------------- |
| `npm start`                       | Metro for the development build                                           |
| `npm run android` / `npm run ios` | Build, install and launch the development build                           |
| `npm run lint`                    | ESLint (`eslint-config-expo` plus the project rules below), zero warnings |
| `npm run typecheck`               | Generates the typed routes, then `tsc --noEmit`                           |
| `npm test`                        | Jest with the `jest-expo` iOS and Android projects                        |
| `npm run format` / `format:check` | Prettier                                                                  |
| `npm run bundle:check`            | `expo export` for both platforms, as CI does                              |
| `npm run doctor`                  | `expo-doctor`                                                             |

### Conventions

- **No comments.** A local ESLint rule (`nextshop/no-comments`) rejects every comment; names and tests carry the
  intent.
- **One import per icon.** Icons come from `lucide-react-native/icons/<name>`, and lint rejects the barrel, so the
  bundle carries only the icons the app uses.
- **Tokens only.** Colours, fonts, spacing and radii come from `src/theme/tokens.ts`.
- **Typed routes.** Navigation uses complete typed hrefs, and route files stay thin.

## CI

- `.github/workflows/ci.yml` runs on pull requests and by hand: `npm ci`, lint, typecheck, Prettier, Jest, an iOS and
  Android export, and `expo-doctor`.
- Dependabot opens monthly grouped updates for runtime and tooling packages and GitHub Actions. Expo SDK packages are
  left to `npx expo install --fix` when the SDK is upgraded.

## License

[MIT](LICENSE)
