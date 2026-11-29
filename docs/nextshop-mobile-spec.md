# NextShop mobile app — build spec for Claude Code

Design: **NextShop Mobile App** page in the *Ecommerce site architecture* canvas
(https://claude.ai/artifact/UccJ7ciZsXPLtgsD7iywQn#page-NextShop-Mobile-App).
Screen codes below (A1–E3) match the labels on that page. This file is the source of truth for code; the canvas is the visual reference.

## 0. How to use this file

Put it in the repo (for example `docs/nextshop-mobile-spec.md`) and give Claude Code a scoped prompt, one milestone at a time:

```text
Read docs/nextshop-mobile-spec.md. Create the Expo app in ./mobile following sections 2–5:
theme tokens, fonts, the navigation skeleton (every route as a placeholder screen) and the
auth session with the `next` contract. Stop when `npx expo start` runs and every route opens.
```

Then: "Build A1–A6 from section 7", "Build B1–B5", "Build C1–C3", "Build D1–D4", "Build E1–E3", "Run the section 11 checklist".

Values are React Native numbers (dp). Colours are hex or rgba strings. Copy in quotes is final copy.

---

## 1. Decisions the design makes

1. **No login wall.** The app opens on Home. Browsing, search, product, cart, saved items and guest order tracking work signed out.
2. **Sign-in is a sheet.** It is a modal (`(auth)` group) that opens over the screen that needed it, and closes back to it. It is opened from the Cart checkout button, the Saved banner, the Account tab, guarded deep links and "Your orders" on Track.
3. **`next` is the contract.** Every route into sign-in passes `next` (the route to continue to). On success the sheet closes and the app continues to `next`.
4. **Apple + Google + email.** iOS shows "Continue with Apple" above "Continue with Google" (App Store guideline 4.8 expects an equivalent privacy-friendly option when Google sign-in is offered). Android shows Google only. Email/password stays visible below.
5. **Five tabs:** Home · Browse · Saved · Cart · Account. The mobile web's Search tab is replaced by a search field on Home and Browse (plus a search icon in pushed headers); its slot goes to Account.
6. **Checkout is a full-screen modal**: no tab bar, no swipe-to-dismiss, a three-step meter, one primary button per step, and "‹ Cart" as the only way out. Placing the order replaces the modal with the confirmation screen.
7. **Routes mirror the Next.js app.** `/products/[id]`, `/cart`, `/checkout/shipping|payment|review`, `/order/[id]`, `/account/orders/[id]`, `/track`, `/login`, `/register`, `/forgot-password` keep their web paths. Only `/c/[...slug]` changes: it becomes `/browse/[...slug]` so categories stay inside the Browse tab.
8. **Terminology:** the web says "wishlist"; the app says **Saved** everywhere (tab, buttons, toasts).

## 2. Stack

- Expo SDK 58, created with `npx create-expo-app@latest`. Use a **development build**: native Google Sign-In does not run in Expo Go.
- Expo Router (file-based, typed routes on), TypeScript `strict: true`.
- Install with `npx expo install` so versions match the SDK:

```bash
npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants \
  expo-status-bar expo-font expo-splash-screen @expo-google-fonts/geist @expo-google-fonts/geist-mono \
  react-native-svg lucide-react-native expo-secure-store @react-native-async-storage/async-storage \
  expo-apple-authentication @react-native-google-signin/google-signin zustand
```

- State: `zustand` stores (`session`, `cart`, `saved`, `checkout`, `settings`). Persist cart, saved, checkout draft and settings with AsyncStorage. Keep the session token in `expo-secure-store` only.
- Data: there is no API yet. Put every read and write behind `src/data/api.ts` (async functions), backed by `src/data/mock.ts` for now, so a real backend can replace it later.
- Icons: `lucide-react-native`, `strokeWidth={1.75}`, sizes 18–24 (section 6).
- App scheme: `nextshop` (set `scheme` in `app.json`).

## 3. File tree

```text
mobile/
  app.json                        scheme "nextshop", plugins: expo-router, expo-font, expo-apple-authentication,
                                  @react-native-google-signin/google-signin, expo-secure-store
  src/app/                        (or app/ — keep Expo's template default)
    _layout.tsx                   Root <Stack>: providers, fonts, guards (4.3)
    (tabs)/
      _layout.tsx                 <Tabs tabBar={(p) => <TabBar {...p} />}>
      index.tsx                   B1 Home                 /
      browse/_layout.tsx          <Stack> for the Browse tab
      browse/index.tsx            B2 Browse               /browse
      browse/[...slug].tsx        C2 Category             /browse/electronics/audio
      saved.tsx                   B3 Saved                /saved
      cart.tsx                    B4 Cart                 /cart
      account/_layout.tsx         <Stack> for the Account tab (guards sub-screens)
      account/index.tsx           B5 (signed out) / E1 (signed in)   /account
      account/orders/index.tsx    E2 Orders               /account/orders
      account/orders/[id].tsx     E3 Order detail         /account/orders/0994
      account/returns/index.tsx   Returns (spec only, 7.6)
      account/returns/new.tsx     Start a return (spec only)
      account/addresses.tsx       Addresses (spec only)
      account/profile.tsx         Profile & security (spec only)
    (auth)/
      _layout.tsx                 <Stack> shown as the sign-in sheet
      login.tsx                   A1–A3                   /login?next=
      register.tsx                A4                      /register?next=
      forgot-password.tsx         A5                      /forgot-password
    checkout/
      _layout.tsx                 <Stack> with CheckoutHeader + StepMeter
      shipping.tsx                D1                      /checkout/shipping
      payment.tsx                 D2                      /checkout/payment
      review.tsx                  D3                      /checkout/review
    products/[id].tsx             C3 Product              /products/1
    search.tsx                    C1 Search               /search?q=
    track.tsx                     A6 Track an order       /track
    order/[id].tsx                D4 Order placed         /order/1002
  src/theme/tokens.ts             section 5
  src/theme/useTheme.ts
  src/components/*.tsx            section 6
  src/lib/next.ts                 section 4.4
  src/lib/format.ts               section 8
  src/store/*.ts                  session, cart, saved, checkout, settings
  src/data/api.ts, mock.ts        section 8
```

## 4. Navigation

### 4.1 Navigators and presentation

| Navigator | File | Presentation | Chrome |
|---|---|---|---|
| Root stack | `app/_layout.tsx` | — | none (each child brings its own) |
| Tabs | `(tabs)/_layout.tsx` | bottom tabs | custom `TabBar` |
| Browse stack | `(tabs)/browse/_layout.tsx` | card push inside tab | native header, tab bar visible |
| Account stack | `(tabs)/account/_layout.tsx` | card push inside tab | native header, tab bar visible |
| Product, Track, Order | root stack | card push | native header, **no tab bar** |
| Search | root stack | `animation: 'fade'` | custom search header, no tab bar |
| Sign-in sheet `(auth)` | root stack | `presentation: 'modal'` (iOS page sheet; Android full screen) | `SheetHeader` (✕ or ‹ + wordmark) |
| Checkout | root stack | `presentation: 'fullScreenModal'`, `gestureEnabled: false` | `CheckoutHeader` + `StepMeter` |

Root layout sketch (check the exact API against the Expo Router docs for SDK 58):

```tsx
export default function RootLayout() {
  const isSignedIn = useSession((s) => s.status === 'signedIn');
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="products/[id]" options={{ headerShown: true }} />
      <Stack.Screen name="search" options={{ animation: 'fade' }} />
      <Stack.Screen name="track" options={{ headerShown: true, title: 'Track an order' }} />
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="(auth)" options={{ presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="checkout" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="order/[id]" />
      </Stack.Protected>
    </Stack>
  );
}
```

### 4.2 Routes and params

| Route | Params | Screen |
|---|---|---|
| `/` | — | B1 |
| `/browse` | `dept?` (department slug to preselect) | B2 |
| `/browse/[...slug]` | `slug: string[]` (1–3 taxonomy levels), `sort?`, `filters?` | C2 |
| `/saved` | — | B3 |
| `/cart` | — | B4 |
| `/account` | — | B5 / E1 |
| `/account/orders` · `/account/orders/[id]` | `id: string` | E2 · E3 |
| `/products/[id]` | `id: string`, `section?: 'reviews' \| 'specifications' \| 'shipping'` | C3 |
| `/search` | `q?: string` | C1 |
| `/track` | `id?`, `email?` (prefill from emails) | A6 |
| `/login` · `/register` | `next?: string` | A1–A3 · A4 |
| `/forgot-password` | `email?` | A5 |
| `/checkout/shipping` · `/payment` · `/review` | — | D1 · D2 · D3 |
| `/order/[id]` | `id: string` | D4 |

### 4.3 Guards and the gate

| Routes | Guard | When it fails |
|---|---|---|
| `(auth)/*` | `!isSignedIn` | Already signed in → close the sheet, go to `next` |
| `checkout/*`, `order/[id]` | `isSignedIn` | Open the sheet with `next=/checkout/shipping` (or the requested route) |
| `account/orders`, `returns`, `addresses`, `profile` | `isSignedIn` (inside `account/_layout.tsx`) | Fall back to `/account`, which shows the signed-out prompt |
| everything else | public | — |

- A protected route that is reached by a deep link while signed out opens the sign-in sheet with that route as `next`. After sign-in, the app continues there.
- Pressing Cart's checkout button calls `requireAccount('/checkout/shipping')`:

```ts
export function useRequireAccount() {
  const router = useRouter();
  const isSignedIn = useSession((s) => s.status === 'signedIn');
  return (next: NextRoute) =>
    isSignedIn ? router.push(next) : router.push({ pathname: '/login', params: { next } });
}
```

- When sign-in succeeds: store the session, close the sheet, then `router.push(next)` (unless `next` is the screen under the sheet). The `(auth)` guard flipping to `false` already removes the sheet from history; navigate to `next` once the session state has updated.
- When the session ends (sign-out or 401 on refresh): guarded screens drop out of history; the Account tab shows B5; an open checkout closes to Cart.

### 4.4 The `next` contract

```ts
// src/lib/next.ts
export type NextRoute = `/${string}`;

const AUTH = ['/login', '/register', '/forgot-password'];

export function safeNext(raw: unknown, fallback: NextRoute = '/account'): NextRoute {
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//')) return fallback;
  if (AUTH.some((p) => raw === p || raw.startsWith(p + '?') || raw.startsWith(p + '/'))) return fallback;
  return raw as NextRoute;
}

export const isCheckoutNext = (next: NextRoute) => next.startsWith('/checkout');
```

- Only internal paths are accepted, and never an auth route (no loops).
- Defaults: opened from Account → `/account`; from Saved → `/saved`; from Cart → `/checkout/shipping`; from Track's "Your orders" → `/account/orders`.
- `next` survives the hop to Register: the Sign in sheet passes it on when it pushes `/register` and `/forgot-password`.
- `isCheckoutNext(next)` switches the Sign in copy to the gate variant (A3). The step shown is `1 + index of the first incomplete checkout step` (shipping → 1, payment → 2, review → 3).
- Apple and Google run as native SDK calls inside the app, so no browser redirect is needed. If OAuth through a browser is ever added, carry `next` in the OAuth `state`, never in storage.

### 4.5 Tab bar

- Five tabs, labels always shown: Home (`House`), Browse (`LayoutGrid`), Saved (`Heart`), Cart (`ShoppingBag`), Account (`User`).
- Height 49 + bottom safe-area inset; top border `line2`; background `card`.
- Active: icon + label `ink`, label weight 600. Inactive: `subtle`, weight 500. Icon 24, label 10.5/12.
- Badges on Saved and Cart: min-width 20, height 20, radius 10, 2px `card` border, `ink` fill, `onInk` text 11/16 weight 600, positioned top −5 / left 14 from the icon. Hidden at 0. Accessibility label "Cart, 2 items".
- Re-tapping the active tab pops its stack to the root, then scrolls to the top.
- The tab bar is hidden on Product, Search, Track, Order and in both modals (those are root-stack screens, so this happens by structure, not by options).

### 4.6 Deep links (scheme `nextshop://`)

`nextshop://products/1` · `nextshop://browse/electronics/audio` · `nextshop://track?id=0994&email=…` · `nextshop://order/1002` · `nextshop://account/orders/0994` · `nextshop://reset-password?token=…` (reset screen is out of scope; route it to the web for now). Universal links are later work: because paths match the web, only `/c/…` needs rewriting to `/browse/…`, in `app/+native-intent.tsx`.

## 5. Theme — `src/theme/tokens.ts`

Names match the web prototype's CSS variables (`--accent-soft` → `accentSoft`). Hex values are the oklch values of the web prototype converted to sRGB. Body and label pairs pass 4.5:1 in both themes. Don't put `subtle` text on `wash` in dark mode (4.47:1); use `muted` there.

```ts
export const palette = {
  light: {
    card: '#ffffff', canvas: '#fafaf9', panel: '#fcfcfb', wash: '#f2f1f0', stripe: '#eeedec', stripeAlt: '#f7f6f5',
    ink: '#171717', inkPressed: '#333333', onInk: '#ffffff', onInkDim: '#c9c9c6',
    muted: '#5c5c58', subtle: '#6b6b67', faint: '#a3a39f', field: '#8f8e8a',
    line1: 'rgba(23,23,23,0.07)', line2: 'rgba(23,23,23,0.12)', line3: 'rgba(23,23,23,0.18)', line4: 'rgba(23,23,23,0.26)',
    scrim: 'rgba(23,23,23,0.4)',
    accent: '#2e69b2', accentStrong: '#0b4c92', accentDim: '#4773ab', accentSoft: '#e7f1fe',
    deal: '#994a00', dealSoft: '#feece1', success: '#006836',
  },
  dark: {
    card: '#1a1a19', canvas: '#211f1e', panel: '#1e1e1c', wash: '#302f2c', stripe: '#262523', stripeAlt: '#2e2d2a',
    ink: '#f2f1ef', inkPressed: '#d6d5d2', onInk: '#17171a', onInkDim: '#5a5a57',
    muted: '#adaca7', subtle: '#97958f', faint: '#7d7b76', field: '#6e6d69',
    line1: 'rgba(255,255,255,0.09)', line2: 'rgba(255,255,255,0.15)', line3: 'rgba(255,255,255,0.22)', line4: 'rgba(255,255,255,0.3)',
    scrim: 'rgba(0,0,0,0.6)',
    accent: '#75aef5', accentStrong: '#a3ceff', accentDim: '#5c88c1', accentSoft: '#1c2f46',
    deal: '#ffbb87', dealSoft: '#452813', success: '#63d18f',
  },
} as const;

export type ColorName = keyof typeof palette.light;

export const fonts = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
  bold: 'Geist_700Bold',
  mono: 'GeistMono_500Medium',
} as const;

export const type = {
  display:  { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 32, letterSpacing: -0.7 },
  price:    { fontFamily: fonts.semibold, fontSize: 26, lineHeight: 30, letterSpacing: -0.5 },
  largeTitle: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 34, letterSpacing: -0.7 },
  title:    { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  productName: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 25, letterSpacing: -0.2 },
  headline: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
  navTitle: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20 },
  body:     { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  input:    { fontFamily: fonts.regular, fontSize: 16, lineHeight: 20 },
  button:   { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  callout:  { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  cardName: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19 },
  label:    { fontFamily: fonts.regular, fontSize: 13, lineHeight: 16 },
  footnote: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 17 },
  caption:  { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
  tab:      { fontFamily: fonts.medium, fontSize: 10.5, lineHeight: 12 },
  overline: { fontFamily: fonts.mono, fontSize: 11, lineHeight: 14, letterSpacing: 1.3, textTransform: 'uppercase' },
  badge:    { fontFamily: fonts.mono, fontSize: 10.5, lineHeight: 12, letterSpacing: 0.6 },
  wordmark: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 22, letterSpacing: -0.36 },
} as const;

/** 4-point scale; keys read as multiples of 4 (space[3] = 12). */
export const space = { 0.5: 2, 1: 4, 1.5: 6, 2: 8, 2.5: 10, 3: 12, 3.5: 14, 4: 16, 5: 20, 6: 24, 8: 32 } as const;

export const radius = { badge: 3, input: 4, button: 6, card: 8, sheet: 12, chip: 22, round: 999 } as const;

export const size = {
  hitTarget: 44, control: 48, header: 52, tabBar: 49,
  screenX: 20, sheetX: 24,
  icon: 22, tabIcon: 24,
  thumbXs: 44, thumbS: 48, thumbM: 56, thumbL: 80, thumbXl: 88,
} as const;
```

- `useTheme()` returns `{ mode, c: palette[mode], type, space, radius, size }`. `mode` comes from `settings.appearance` (`'system' | 'light' | 'dark'`, default `'system'`) and `useColorScheme()`.
- Load fonts with `useFonts` from `@expo-google-fonts/geist` and `@expo-google-fonts/geist-mono`. Keep the splash screen up until they load. Set `fontFamily` per weight; never use `fontWeight` with these families.
- Status bar: `expo-status-bar` style `auto`. Don't draw a status bar.
- Borders are 1 dp (`StyleSheet.hairlineWidth` is too faint for these alpha colours).
- Image placeholders until real photos exist: `stripe`/`stripeAlt` 135° stripes (9 dp bands; 6 dp on thumbnails ≤ 64), radius 6.

## 6. Components (`src/components/`)

| Component | Props | Spec |
|---|---|---|
| `Screen` | `edges`, `background` | `SafeAreaView` from react-native-safe-area-context; background `card` |
| `Button` | `variant: 'primary' \| 'secondary'`, `loading`, `disabled`, `icon?` | Height 48, radius 6, `button` type. Primary: `ink` fill, `onInk` text, pressed `inkPressed`. Secondary: `card` fill, 1.5 `line4` border. Loading: spinner + progressive label ("Signing in…"), not pressable |
| `SmallButton` | `label` | Height 44, padding 14, 1 `line3` border, radius 6, 13.5/600 |
| `TextLink` | `label`, `onPress` | `accent`, 13–14/500, hitSlop to 44 |
| `SocialButton` | `provider: 'apple' \| 'google'` | Apple: `AppleAuthenticationButton` (type CONTINUE, style BLACK in light / WHITE in dark, cornerRadius 6, height 48), iOS only. Google: secondary Button with Google's official "G" asset (24 dp area) and "Continue with Google" |
| `TextField` | `label`, `value`, `placeholder`, `error?`, `hint?`, `secure?`, `labelRight?`, `state` | Label 13/16 `muted`, gap 6. Input 48 high, radius 4, padding 14, 16/20 text. Borders: default 1 `field`; focused 1.5 `ink`; error 1.5 `deal` + message 12.5/17 `deal` with `CircleAlert` 15. Secure: "Show"/"Hide" text button inside the right edge (44×44) |
| `Banner` | `tone: 'error' \| 'info'`, `children` | Padding 12/14, radius 6, 13.5/20 weight 500. Error: `dealSoft` fill, `deal` text, `CircleAlert` 18, `accessibilityRole="alert"`. Info: `accentSoft`/`accentStrong`, `Info` 18, polite live region |
| `TextDivider` | `label` | Two `line2` rules and an `overline` label, gap 14 |
| `SearchField` | `mode: 'pressable' \| 'input'` | 44 high, radius 6, 1.5 `line3` border (focused: `ink`), `Search` icon 19, placeholder "Search 5,000+ products" in `subtle`. Pressable mode navigates to `/search` |
| `Chip` | `selected` | 44 high, radius 22, padding 16, 14/500. Selected: `ink` fill, `onInk` 600 |
| `QuantityStepper` | `qty`, `min 1`, `max 10` | 44 high, 1 `line3` border, radius 6. Minus becomes `Trash2` ("Remove …") at 1; plus is disabled at 10 |
| `StepMeter` | `current: 1 \| 2 \| 3` | Row 52 high: 24 dp dots (done: `ink` + `Check`; current: `ink` + number; future: 1.5 `line4` ring + number in `subtle`), 13.5 labels, connectors `ink` when passed else `line3`. Done steps are pressable (go back); future steps are not |
| `ProductCard` | `product`, `variant: 'grid' \| 'carousel'` | Square placeholder/photo radius 6; sale badge top-left ("−17%", `deal` on `dealSoft`, `badge` type); heart button top-right (44 target, 32 dp `card` disc with 1 `line2` border). Text: brand 12 `subtle` (grid only), name 14/19 two lines, rating "★★★★☆ 1,284" 12 `muted` (grid only), price 15/600 + compare-at 12.5 strikethrough `subtle`. Carousel width 156 |
| `PriceText` | `price`, `compareAt?`, `size` | `money()`; compare-at strikethrough |
| `Rating` | `rating`, `reviews` | Stars = `round(rating)` filled out of 5; accessibility label "Rated 4.4 out of 5, 1,284 reviews" |
| `ListRow` | `icon`, `title`, `note?`, `value?`, `onPress` | Min height 56, padding 8/20, icon 21 `muted`, title 15/20, note 12.5/17 `muted`, `ChevronRight` 18 `faint`, bottom border `line1` |
| `TabBar` | Expo Router tab bar props | Section 4.5 |
| `SheetHeader` | `left: 'close' \| 'back'` | 52 high; ✕ (`X` 22) or ‹ (`ChevronLeft` 26) in a 44 button; centered wordmark 18; right spacer 44 |
| `CheckoutHeader` | — | 52 high; left "‹ Cart" (closes checkout); centered wordmark 17; right `Lock` 15 + "Secure" 12.5 `muted` |
| `SummaryToggle` | `count`, `total`, `lines` | 48 high on `canvas`, `ShoppingBag` 18, "Order summary · 2 items", total 600, `ChevronDown`; expands to lines and totals |
| `OrderCard`, `OrderMetaStrip`, `OrderProgress` | `order` | Meta strip on `canvas`: ORDER / PLACED / TOTAL (overline 10 + value 13/500). Progress: three 4 dp bars, "Order placed → Shipped → Delivered", reached = `{processing: 1, 'in-transit': 2, delivered: 3}` |
| `FactRows` | `rows: {k, v, sub?, onChange?}[]` | Bordered card, rows padding 13/16, key column 72 wide 600, "Change" link |
| `Totals` | `subtotal`, `tax`, `total` | Rows 14/20 (`muted` key, `ink` value), "Delivery · Free", total row 15/600 + 19/600 above a 1 `line3` rule |
| `Toast` | `text`, `action?` | `ink` fill, `onInk` 14/500, radius 6, above the tab bar or buy bar, 2.8 s; action underlined 600 |
| `ImagePlaceholder` | `w`, `h`, `label?` | Section 5 stripes; overline label in `subtle` |

Icons (`lucide-react-native`): `House`, `LayoutGrid`, `Heart` (filled when saved), `ShoppingBag`, `User`, `Search`, `X`, `ChevronLeft`, `ChevronRight`, `ChevronDown`, `Check`, `SlidersHorizontal`, `ArrowUpDown`, `Plus`, `Minus`, `Trash2`, `Share`, `Package`, `Truck`, `RotateCcw`, `MapPin`, `ShieldCheck`, `CreditCard`, `Contrast`, `CircleHelp`, `LogOut`, `Lock`, `CircleAlert`, `Info`, `CircleCheck`, `Clock`, `ArrowUpLeft`.

## 7. Screens

Layout is listed top to bottom. "→" means navigation. All screens use `Screen` with the correct safe-area edges; scroll content sits in a `ScrollView`/`FlatList` with `contentInsetAdjustmentBehavior="automatic"` where a native header is shown.

### 7.1 Sign-in sheet — Zone 0

**A1 Sign in** — `/login?next=` · `(auth)/login.tsx` · sheet
- `SheetHeader` close (accessibility label "Close sign in"). Content padding 8/24, gap 16; scrolls; keyboard-aware (`KeyboardAvoidingView` behaviour `padding` on iOS).
- `display` "Sign in to NextShop"; `body` `muted` "Orders, addresses and returns in one place."
- `SocialButton` apple (iOS only), `SocialButton` google, gap 10.
- `TextDivider` "OR USE EMAIL".
- `TextField` "Email" (placeholder "you@example.com", `keyboardType="email-address"`, `autoCapitalize="none"`, `autoComplete="email"`, `textContentType="username"`).
- `TextField` "Password" (placeholder "Your password", secure, `textContentType="password"`, `autoComplete="current-password"`, `labelRight` = `TextLink` "Forgot?" → push `/forgot-password?email=…`).
- `Button` "Sign in". Return key on Password submits.
- `callout` "New to NextShop? **Create an account**" → push `/register?next=…`.
- Bordered box (radius 8, padding 14/16, 13/19): "**Just tracking a parcel?** No account needed — track your order with the order number and email." "track your order" → close sheet, push `/track`.
- `caption` centered `subtle`: "By continuing you agree to the Terms and Privacy Policy." (links open the web pages).
- ✕ or swipe down → close; nothing else changes.

**A2 Sign in · wrong password** — same screen, states:
- Client checks before sending: email contains "@", password not empty. Mark the field inline ("Enter an email like name@example.com.").
- Sending: Button loading "Signing in…", inputs read-only.
- 401: keep the email, clear the password and focus it, show `Banner` error "That email and password don't match." between Password and the button.
- Network failure: `Banner` error "Can't reach NextShop. Check your connection and try again."

**A3 Sign in · checkout gate** — `/login?next=/checkout/shipping`
- Same screen. When `isCheckoutNext(next)`: `overline` in `accent` "RETURNING TO CHECKOUT · STEP 1 OF 3" above the title; title "Sign in to check out"; blurb "Checkout needs an account so orders, addresses and returns stay attached to you."; close label "Close and return to cart".
- Success → close the sheet, open checkout at the first incomplete step. ✕ → back to Cart, the cart untouched.

**A4 Create account** — `/register?next=` · push inside the sheet
- `SheetHeader` back ("Back to sign in"). `display` "Create an account"; blurb "Track orders, start returns and keep a wishlist across devices."
- Fields: "Full name" (`textContentType="name"`), "Email", "Password" (placeholder "Choose a password", secure, hint "At least 8 characters.", `textContentType="newPassword"`).
- `Button` "Create account". Error banner: "Enter your name, a valid email and a password of at least 8 characters."
- "Already have an account? **Sign in**" → back. Legal: "By creating an account you agree to the Terms and Privacy Policy."
- Password accounts only; Apple and Google on A1 create an account on first use. Success = same as sign-in success.

**A5 Reset password** — `/forgot-password` · push inside the sheet
- `display` "Reset your password"; blurb "Enter the email you signed up with and we'll send you a link to choose a new password."
- "Email" prefilled from A1. `Button` "Send reset link". `TextLink` "Back to sign in".
- After sending, replace the form with `Banner` info: "If there's an account for that email, a reset link is on its way. It expires in one hour." Same message whether or not the account exists.

**A6 Track an order** — `/track` · root card push, native header "Track an order"
- Intro `body` `muted`: "No sign-in needed. Enter your order number and the email address you checked out with."
- Fields "Order number", "Email"; `Button` "Track order". Matching is on id (leading "#" stripped) + email (case-insensitive).
- Hit → result card (border `line2`, radius 8, padding 16, gap 14): "Order 0994" headline + "Placed 24 Aug 2026"; status line 14/600 in `deal` (or `success` if delivered) "In transit · arrives Thu 17 Sep"; `OrderProgress`; first item row (48 thumb, name, "Slate · Qty 1 · $64.00").
- Miss → `Banner` error "We couldn't find an order with that number and email. Check both and try again."
- Footer: "Have an account? **Your orders** shows every order with tracking, returns and receipts." → sign-in sheet `next=/account/orders`.

### 7.2 Tabs — signed out where it matters

**B1 Home** — `/`
- Header row 48: wordmark 21. `SearchField` pressable (padding 4/20/12).
- Hero card (margin 20, height 148, radius 8, `wash`): text column — "Autumn edit" (22/26 600), "New season. Free 30-day returns on everything." (13/18 `muted`), small primary button "Shop today's deals" (44 high) → deals listing (`/browse` with `filters=deals`); right: 132-wide image (placeholder "SEASONAL HERO").
- Section header (44 high): "Shop by department" + "See all" → `/browse`. Horizontal list of the 6 featured departments (Electronics, Home, Apparel, Beauty, Sports, Grocery): 64 tile radius 8, label 12.5/500, tile width 80, gap 10 → `/browse?dept=…`.
- "Today's deals" + "See all": horizontal `ProductCard` carousel (width 156, gap 12) of products with a compare-at price.
- Below the fold: "Popular right now" (8 most-reviewed products, grid), "Recently viewed" (hidden when empty).

**B2 Browse** — `/browse`
- `largeTitle` "Browse" (in content, height 52); `SearchField` pressable.
- Two panes: left rail 128 wide on `canvas` with the 12 departments (48 rows, 14 text; selected: `card` fill, 3 dp `ink` left edge, 600). Selecting changes the right pane in place — no navigation.
- Right pane: `overline` department name; rows 48 high with `ChevronRight`: "Shop all {Department}" (600) → `/browse/{dept}`; one row per category → `/browse/{dept}/{cat}`.

**B3 Saved** — `/saved`
- `largeTitle` "Saved" + count "3 items" (13 `muted`).
- Signed out: banner card (`canvas`, 1 `line2` border, radius 8): "Saved on this phone. Sign in to keep your list on every device." + `SmallButton` "Sign in" → sheet `next=/saved`. Signed in: no banner. On sign-in, merge the device list into the account (union, newest first).
- Rows (padding 16/20, divider `line1`): 88 thumb; brand 12 `subtle`; name 14/19 two lines; price; actions: `SmallButton` "Add to cart" (adds default colour, toast "{Short name} added to cart · View cart") and a filled `Heart` button (44) "Remove {name} from Saved".
- Empty: "Nothing saved yet. Tap the heart on any product to keep it here." + `Button` secondary "Browse departments".

**B4 Cart** — `/cart`
- `largeTitle` "Cart" + "{n} items".
- Lines (padding 16/20): 80 thumb → product; name 14/19 500 two lines + line total 15/600 on the right; meta "Matte black · $248.00 each"; `QuantityStepper` + `TextLink` "Save for later" (moves the line to Saved).
- `Totals`: Subtotal, Delivery Free, Tax (8%), Total.
- Fixed footer above the tab bar (border-top `line2`, padding 12/20): signed out — `Button` "Sign in to check out" → `requireAccount('/checkout/shipping')` + note 12.5 `subtle` "Checkout requires an account — you'll come straight back to shipping."; signed in — "Proceed to checkout" + "Next: shipping, payment, then a review step before anything is charged."
- Empty: "Your cart is empty." + "Browse departments" and "View saved items" — never a dead end.

**B5 Account · signed out** — `/account`
- `largeTitle` "Account". Card (padding 20, border `line2`, radius 8): headline "Your orders, addresses and returns"; checklist 13.5 `muted` with ✓ in `ink`: "Order history and reorder in one click", "Saved addresses and payment methods", "Self-serve returns without contacting support"; `Button` "Sign in" → sheet `next=/account`; `Button` secondary "Create account" → `/register?next=/account`.
- `ListRow`s: "Track an order" / "Guest tracking, no sign-in needed" → `/track`; "Help centre" / "Delivery, returns and payments" → web help; "Appearance" value "System" → action sheet System / Light / Dark.
- Footer `caption` mono: "NextShop {version} ({build})".

### 7.3 Discover and decide

**C1 Search** — `/search?q=` · fade in, no tab bar
- Header 56: `SearchField` input (autofocus, focused border `ink`, clear button 44 with a 20 dp `wash` disc and `X` 13) + "Cancel" (15/500) → back.
- Empty query: `overline` "RECENT" with "Clear" (last 8 queries, persisted) and "POPULAR".
- Typing (debounce about 200 ms): `overline` "CATEGORIES" — rows with a 44 `wash` tile + `LayoutGrid`, name, "in Electronics › Audio · 198 products", `ArrowUpLeft`; then `overline` "PRODUCTS" — up to 4 rows (44 thumb, name one line, "{brand} · {price}").
- `Button` secondary "See all results for “{q}”" or the return key → results grid in place (same `ProductCard` grid as C2) with a "Refine within {Department}" chip when most results share one department.
- Matching: every term must appear in name + brand + taxonomy labels; a trailing "s" is optional (same as the web `matchesQuery`).

**C2 Category** — `/browse/[...slug]` · push in the Browse stack
- Native header: back (previous title), right `Search` → `/search`, `ShoppingBag` with badge → Cart tab.
- `largeTitle` "{Category}" + "{n} products". `Chip` row (horizontal scroll): "All" + the next taxonomy level.
- Toolbar: `Filter` (`SlidersHorizontal`) → bottom sheet with Type, Price (min/max), Rating ("4 stars & up", "3 stars & up"), Deals; `Sort` "Most relevant" → action sheet: Most relevant, Price: low to high, Price: high to low, Customer rating, Newest.
- Grid: two columns, gap 12 × 20, padding 20; `ProductCard` grid; heart toggles Saved (toast "Saved · View saved" / "Removed from Saved"). Load 12 at a time on scroll.
- The same template serves department (1 segment), category (2) and subcategory (3).

**C3 Product** — `/products/[id]` · root push, tab bar hidden
- Native header: back, right `Share` (system share sheet with the product URL) and Cart with badge.
- Gallery: full width, 272 high, horizontal paging, 4 images, dots (6 dp; active `ink`, rest `line4`).
- Padding 14/20, gap 6: breadcrumb "Electronics / Audio / Headphones" (12.5 `muted`, each part → `/browse/…`), brand 13 `muted`, name `productName`, rating line 13 `muted` "★★★★☆ 4.4 · 1,284 reviews" (→ reviews section), price row: `price` "$248.00" + "$299.00" strikethrough 14 `subtle` + badge "SAVE 17%".
- Colour: "Colour — **Matte black**" + swatches (44 targets, 30 dp discs; selected ring 2 `card` + 2 `ink`). Hidden when a product has one colourway or none.
- Delivery card (border `line2`, radius 8, padding 12/14): `Truck` "**Free delivery** Tue 22 Sep" (today + 7 days); `RotateCcw` "**Free returns** within 30 days".
- Below the fold: "**Sold by** Aurelis Audio · 98% positive"; accordions Overview, Specifications (Brand, Category path, Colours, Item number "NS-00001" in mono), Reviews · 1,284, Shipping & returns ("Free standard delivery on every order, usually within 5–7 days. Changed your mind? Returns are free within 30 days — start one from Your orders.").
- Buy bar (fixed; border-top `line2`, padding 12/20 + bottom inset): `Heart` toggle 52×48 (outlined) + `Button` "Add to cart · $248.00". Adding stays on the page: toast "{Short name} added to cart · View cart" and the header cart badge scales up and back (skip the animation when Reduce Motion is on).

### 7.4 Checkout — Zone 3 (full-screen modal, signed in)

Shared chrome: `CheckoutHeader`, `StepMeter`, scroll content padding 20, fixed bottom bar (border-top `line2`, padding 12/20 + inset) with one primary `Button`. The checkout draft (address, payment choice) lives in the `checkout` store for the session; `/checkout` alone redirects to the first incomplete step. Android back steps back one step; at Shipping it closes checkout.

**D1 Shipping** — `/checkout/shipping`
- `SummaryToggle` "Order summary · 2 items · $287.28".
- `title` "Shipping". Fields: "Full name", "Address", "City" + "Postcode" side by side (gap 12), "Phone" (`keyboardType="phone-pad"`). Prefill from the account's most recent address.
- Note with `Truck`: "**Free delivery** on every order, usually within 5 days."
- `Button` "Continue to payment". Any empty field → `Banner` "Every field is required before payment."

**D2 Payment** — `/checkout/payment`
- `title` "Payment". Ship-to card: `MapPin`, overline "SHIP TO", "Priya Nair · 41 Residency Rd, Bengaluru 560025", "Change" → Shipping.
- "Payment method" radio cards (52 high rows, radio 20 dp: selected 6 dp `ink` ring; card border 1.5 `ink` when selected, else 1 `line2`): **Card** ("Visa · Mastercard · Amex · RuPay"; expands to "Card number", "Expiry" + "CVC"), **UPI**, **Net banking**.
- `Button` "Review order". Card incomplete → "Enter a card number, expiry and CVC."
- Production: card entry must come from the payment provider's native SDK component (PCI scope); the drawn fields are a stand-in. UPI and Net banking hand off to the provider's flow.

**D3 Review** — `/checkout/review`
- `title` "Review your order". `FactRows`: Ship to (+ Change → Shipping), Payment "Card ending 4242" (+ Change → Payment), Delivery "Free · arrives by Sun 20 Sep" (order date + 5 days).
- `overline` "ITEMS · 2" + item rows (52 thumb, short name, "Matte black · Qty 1", line total). `Totals`. Note 13 `muted`: "Anything you order can be returned free within 30 days."
- `Button` "Place order · $287.28" → loading → create order → empty cart → close the checkout modal and open `/order/{id}` (no way back into checkout). Failure → stay, `Banner` error.

**D4 Order placed** — `/order/[id]` · root push
- Header: right "Done" (16/600) → Home tab. No back.
- `CircleCheck` 44 `success`; `display` "Order confirmed"; 17/500 "Thank you — order 1002 is placed."; 14/21 `muted` "A confirmation is on its way to priya@example.com. Processing · arrives Sun 20 Sep."
- `Button` "Track this order" → `/account/orders/{id}`; `Button` secondary "Continue shopping" → the category of the first item.
- Card: "ITEMS · 2" rows + Total. Reopens from the confirmation email and after an app restart (data comes from the order, not navigation state).

### 7.5 Manage — Zone 4 (signed in)

**E1 Account** — `/account` (signed in)
- `largeTitle` "Account". Profile row: 56 avatar on `wash` with initials (18/600), "Hello, {first name}" (20/26 600), email 13.5 `muted`, chevron → Profile.
- Three tiles (grid, gap 10; padding 12; border `line2`; radius 8): "2" Orders → `/account/orders`; "4" Saved items → Saved tab; "1" Eligible to return → `/account/returns`.
- "MOST RECENT ORDER" + "All orders" → `/account/orders`; `OrderCard` compact (meta strip, status "Delivered 6 Sep" in `success`, first item, "+1 more item") → order detail.
- `ListRow`s: Orders "2 orders · track, reorder, return"; Returns "1 item eligible for return"; Addresses "1 saved address"; Profile & security "Email, password, connected accounts"; Appearance "System"; Sign out "Also clears checkout progress on this phone".
- No Saved row: Saved has its own tab.
- Sign out → native confirm "Sign out?" / "Signing out also clears checkout progress on this device." → clear session and the checkout draft, keep cart and device saved list, show B5.

**E2 Orders** — `/account/orders`
- Native header "Orders". `OrderCard` per order, newest first, gap 16: meta strip; status (14/600, `success` when delivered else `deal`); item row (56 thumb, short name, "Matte black · Qty 1 · $248.00 · +1 more item", chevron → detail); actions as `SmallButton`s filling the row: delivered → "Buy again" (adds every item, toast) + "Start a return" → `/account/returns/new?order=…`; in flight → "Track parcel" + "View order" → detail.
- Empty: "No orders yet. Start with a department." → Browse.

**E3 Order detail** — `/account/orders/[id]`
- Native header "Order 0994". Status 17/22 600 (`deal` / `success`) "In transit · arrives Thu 17 Sep"; 13 `muted` "Placed 24 Aug 2026 · Total $69.12"; `OrderProgress`.
- "ITEMS · 1" rows (56 thumb, "Slate · Qty 1 · $64.00 each", line total). `FactRows`: Ship to (name + address, phone), Payment. `Totals`. `Button` secondary "Buy again"; "Start a return" only when delivered.

### 7.6 Spec only (follow the web prototype pages)

- **Returns** `/account/returns`: eligible items (delivered, within 30 days) with "Return this item"; after a request: "Return requested for order {id}. We've emailed you a prepaid label — drop the parcel at any courier point within 14 days." Empty: "Nothing to return right now. Delivered items can be returned for 30 days."
- **Start a return** `/account/returns/new`: steps "1 · Choose an item", "2 · Tell us why" (Changed my mind / Arrived damaged or faulty / Not as described / Wrong item sent / Doesn't fit), "3 · Choose a refund"; "Cancel", "Submit return".
- **Addresses** `/account/addresses`: "Addresses you've shipped to. Add a new one during checkout." with the most recent marked.
- **Profile & security** `/account/profile`: Name (editable), Email (read-only, "Contact support to change the email on your account."), "Save changes" → "Profile updated."; connected accounts (Apple / Google); Sign out.

## 8. Data and formatting

```ts
export type Colour = { name: 'Matte black' | 'Sand' | 'Slate'; hex: '#171717' | '#c9c5bd' | '#5c6470' };
export type Product = {
  id: string; name: string; brand: string; price: number; compareAt?: number;
  rating: number; reviews: number; path: string[]; colours: Colour[];
};
export type CartLine = { productId: string; colour: string; qty: number };
export type Address = { name: string; line1: string; city: string; postcode: string; phone: string };
export type OrderStatus = 'processing' | 'in-transit' | 'delivered';
export type Order = {
  id: string; email: string; placedAt: string; status: OrderStatus; deliveryDate: string;
  items: { productId: string; name: string; colour?: string; qty: number; price: number }[];
  subtotal: number; tax: number; total: number; payment: string; shipTo: Address;
};
```

- Catalog: reuse the web project's `lib/catalog.ts` (12 departments, 72 products; ids follow row order, so id "1" is the Studio Over-Ear Monitor). Copy it into `src/data/catalog.ts` until there is an API.
- Seed orders: "1001" (priya@example.com, placed 2026-09-02, delivered 2026-09-06, Studio Over-Ear Monitor Matte black ×1 $248 + Braided USB-C Cable ×1 $18, tax 21.28, total 287.28, Card ending 4242) and "0994" (placed 2026-08-24, in transit, delivery 2026-09-17, Sport Clip Earphone Slate ×1 $64, tax 5.12, total 69.12, UPI). Demo address: Priya Nair, 41 Residency Rd, Bengaluru 560025, +91 98450 01234.
- Rules: tax = 8% of subtotal; delivery always free; quantity 1–10; new order id = highest existing id + 1 (so "1002"); review step ETA = order date + 5 days; product page ETA = today + 7 days; discount % = `round((1 − price / compareAt) × 100)`.
- Status label: delivered → "Delivered {6 Sep}"; in transit → "In transit · arrives {Thu 17 Sep}"; processing → "Processing · arrives {Sun 20 Sep}".
- `src/lib/format.ts` (same as the web `lib/format.ts`; Hermes supports `Intl`):

```ts
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const count = new Intl.NumberFormat('en-US');
const short = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const long = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

export const money = (n: number) => currency.format(n);                 // $1,149.00
export const fmtCount = (n: number) => count.format(n);                 // 6,041
export const fmtShort = (iso: string) => short.format(new Date(iso));   // 6 Sep
export const fmtDate = (iso: string) => long.format(new Date(iso));     // 2 Sep 2026
export const fmtWeekday = (iso: string) => weekday.format(new Date(iso)).replace(',', ''); // Thu 17 Sep
export const stars = (r: number) => '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r));
export const shortName = (name: string) => name.split(',')[0];
```

## 9. Auth and session

- `session` store: `{ status: 'unknown' | 'signedOut' | 'signedIn', user?: { firstName; name; email }, token? }`. Restore from SecureStore before hiding the splash screen; `unknown` renders nothing.
- Email: `api.signIn(email, password)`, `api.register(name, email, password)`, `api.requestReset(email)`. The mock accepts any email with "@" and a password of 8+ characters (4+ for sign-in, like the web prototype), and returns 401 for the password "wrong" so A2 can be tested.
- Apple (iOS): `AppleAuthentication.signInAsync({ requestedScopes: [FULL_NAME, EMAIL] })` → send `identityToken` to `api.signInWithApple`. Apple only returns the name on the first sign-in; store it then.
- Google: `@react-native-google-signin/google-signin` (config plugin; development build required) → `idToken` to `api.signInWithGoogle`. Hide the button if Play Services are missing.
- A first-time Apple or Google user is registered by the same tap.
- After any sign-in: merge device Saved items into the account, then continue to `next` (4.3).

## 10. Accessibility and platform

- Every pressable has `accessibilityRole` and a label; icon-only buttons are labelled ("Close sign in", "Search", "Cart, 2 items", "Save Studio Over-Ear Monitor, matte black", "Clear search"). Selected chips, swatches and departments set `accessibilityState={{ selected: true }}`; radios set `checked`.
- Targets ≥ 44×44 (use `hitSlop` on text links such as "Forgot?", "Change", "See all").
- Dynamic Type stays on. Cap `maxFontSizeMultiplier` at 1.3 on tab labels, chips and badges only.
- Banners are announced (`accessibilityRole="alert"`; on Android `accessibilityLiveRegion="polite"`).
- Respect Reduce Motion for the cart badge pop and gallery auto-advance (there is none by default).
- Android: sign-in opens full screen (no page sheet), no Apple button, hardware back closes the sheet / steps back in checkout / pops the tab stack, and exits at a tab root. Native header shows a back arrow and a left-aligned title.
- iOS: page sheet for sign-in; swipe down closes it; checkout cannot be swiped away.
- Both: edge-to-edge with safe-area insets; never hard-code 59/34 (they are only the canvas frame values).

## 11. Acceptance checklist

- [ ] Cold start lands on Home with no sign-in prompt.
- [ ] Signed out, Cart → "Sign in to check out" opens the sheet with "RETURNING TO CHECKOUT · STEP 1 OF 3"; ✕ returns to Cart with the lines intact.
- [ ] Signing in from that sheet lands on `/checkout/shipping`; from Account lands on the Account overview; from Saved returns to Saved with the device items merged.
- [ ] "Create an account" and "Forgot?" keep `next`; after registering from the gate the app continues to Shipping.
- [ ] Signed out, `nextshop://account/orders/0994` opens the sheet and continues to the order after sign-in. Signed in, `nextshop://login` does not show the sheet.
- [ ] Wrong password shows "That email and password don't match.", keeps the email, clears and focuses the password.
- [ ] Apple button appears only on iOS.
- [ ] Product hides the tab bar; Add to cart stays on the page and updates the badge.
- [ ] Checkout can't be swiped away; "‹ Cart" closes it; completed steps in the meter go back; Android back steps back one.
- [ ] Place order replaces checkout with `/order/[id]`; back never reopens checkout; the cart is empty.
- [ ] Re-tapping the active tab pops to its root.
- [ ] Light, dark and the Appearance override all render with the section 5 tokens; no text below 4.5:1.
- [ ] Money and dates match the web app's strings ($287.28, 2 Sep 2026, Thu 17 Sep).
- [ ] `safeNext` rejects `//evil.com`, `https://…`, `/login?next=/login` and accepts `/checkout/shipping` (unit test).

## 12. Open questions

- Backend: endpoints, token refresh and the OAuth client IDs (Apple Services ID, Google iOS/Android/web client IDs).
- Payment provider for card, UPI and Net banking, and whether Apple Pay / Google Pay should be added at the payment step.
- Real product photos (the canvas uses striped placeholders).
- Push notifications for shipping updates (would deep link to E3).
