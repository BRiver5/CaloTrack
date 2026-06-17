# CaloTrack (Expo / React Native)

Offline-first calorie & nutrition tracker. No account, no ads, no subscriptions.
All data is stored locally on-device with `expo-sqlite`; the FastAPI backend in
`../backend` is an optional sync target.

## Requirements

- Node.js 18+ and npm
- The Expo Go app on your phone, or an Android/iOS emulator

## Setup

```bash
cd app
npm install
npm start
```

Then scan the QR code with Expo Go (Android) / the Camera app (iOS), or press
`a` / `i` in the terminal to open an emulator.

## Optional backend sync

The app works fully offline out of the box. To mirror writes to the FastAPI
backend, add the API base URL to `app.json`:

```json
{
  "expo": {
    "extra": { "apiBaseUrl": "http://YOUR_LAN_IP:8000" }
  }
}
```

Use your machine's LAN IP (not `localhost`) so a physical device can reach it.

## Project structure

```
app/
  app/                 # expo-router routes
    _layout.tsx        # root stack + DB/store init
    (tabs)/            # Home, Stats, Diet Plan, Profile + custom tab bar
    add-food.tsx       # food picker modal
    create-food.tsx    # custom food modal
    create-preset.tsx  # meal preset modal
    trend.tsx          # weight/water trend modal
  src/
    components/        # ProgressRing, charts, FoodRow, QuantityStepper, ...
    db/                # expo-sqlite schema, seed and queries (source of truth)
    store/             # Zustand store
    api/               # optional FastAPI sync client
    theme.ts           # design tokens
    types.ts           # shared types
    utils/             # date helpers
```

## Notes

- Charts are drawn with `react-native-svg` (progress rings, bars, pies, sparklines).
- Animations use `react-native-reanimated` (ring fill, staggered card entrances,
  the "+X kcal" toast, the tab "+" button spring).
- No login/auth flows anywhere; a single local profile is created on first launch.
