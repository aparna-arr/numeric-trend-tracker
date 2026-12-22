# Trend Tracker

Track any number you like, through the day or once per date, and see what it is doing. One codebase for Android and iPhone.

![The Today screen, a field's trends, and a year view in dark mode](docs/screenshots.png)

## What it does

- **Your own fields.** Name, unit, colour and an optional daily goal ("at least" or "at most"). You choose whether several entries in a day are added up (water), averaged (mood), or the latest one counts (weight).
- **Quick logging.** Tap + on the Today screen. The date and time are filled in and can be changed, so you can log something you forgot.
- **Trends in plain words.** Average day, change from the period before, and whether the numbers are rising, falling or holding steady.
- **Several views of the same data.** Over time, by day of the week, by time of day, and a calendar shaded by value. Tap or drag on a chart to read a day.
- **Compare two fields.** See whether, for example, mood goes up on days with more sleep.
- **Yours.** Entries stay on the phone in SQLite. No account, nothing sent anywhere. Export everything as CSV.

## Run it

You need Node 22.13 or newer.

```bash
npm install
npx expo start
```

Scan the QR code with a phone that has [Expo Go](https://expo.dev/go) for SDK 58, or press `w` for a browser preview.

To build a standalone app:

```bash
npx expo run:android            # needs Android Studio
npx expo run:ios                # needs a Mac with Xcode
npx eas-cli@latest build        # builds in the cloud, needs an Expo account
```

## How the numbers are worked out

- A day without entries is a gap, never a zero.
- For added-up fields, today is left out of averages and trends until the day is over.
- A trend counts as rising or falling only when the slope is at least twice its standard error. Otherwise it reads as steady.
- Weekday patterns and links between fields are also only called out when they are clearer than chance would explain. A link does not show that one thing causes the other.

## Code

| Where | What |
|---|---|
| `src/app` | Screens (Expo Router) |
| `src/components` | Charts and form controls |
| `src/lib/stats.ts` | All calculations, with no UI code |
| `src/lib/db.ts` | SQLite schema and queries |
| `tests` | Tests for the calculations and the real SQL |

```bash
npm run typecheck
npm test
```
