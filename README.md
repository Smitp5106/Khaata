# KHAATA — Voice-First Bookkeeping Mobile App

An offline-first, multilingual (English, Gujarati, Hindi) React Native + Expo Go mobile app rebuilt from scratch using the `ag-kit` **mobile-design** skill and the original KHAATA logo.

## Mobile Architecture (`mobile/`)

- **Original Logo:** [components/KhaataLogo.tsx](mobile/components/KhaataLogo.tsx) renders the extracted `assets/khaata-logo.png` cleanly cropped inside a rounded frame (no dark outer corners).
- **Theme:** Pure White (`#FFFFFF`) + Soft Neutral (`#F6F4F0`) + Crimson (`#B92732`) + Gold (`#E9B84B`) in [theme/tokens.ts](mobile/theme/tokens.ts) (no dark navy).
- **Screens:**
  - `app/index.tsx` — Splash screen with original logo & GPU-animated waveform.
  - `app/(tabs)/index.tsx` — Main **Ledger** (virtualized `FlatList`, live `Online`/`Offline` toggle, open balance hero, quick actions, thumb-zone floating **Bolkar Likho** button).
  - `app/(tabs)/people.tsx` — Customer directory (virtualized `FlatList`, search, sort, quick WhatsApp remind, add customer sheet).
  - `app/(tabs)/remind.tsx` — Localized WhatsApp payment reminders (`English` / `ગુજરાતી` / `हिन्दी`).
  - `app/(tabs)/shop.tsx` — Shop profile, language preference, offline simulator switch, and audio proof toggle.
  - `app/speak.tsx` — Voice Studio (`expo-audio`, GPU-only 60fps animations, live transcript preview).
  - `app/review.tsx` — Receipt check & save with editable amount, type pills, and customer disambiguation picker.
  - `app/person/[id].tsx` — Customer account passbook with virtualized history.

## Run in Expo Go

```powershell
cd mobile
npx expo start --clear
```

Scan the QR code with **Expo Go** on Android or iOS.
