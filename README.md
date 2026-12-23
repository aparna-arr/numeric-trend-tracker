# Trend Tracker

Track any number you like, through the day or once per date, and see what it is doing. One codebase for Android, iPhone and computers.

![The Today screen, a field's trends, and a year view in dark mode](docs/screenshots.png)

## What it does

- **Your own fields.** Name, unit, colour and an optional daily goal ("at least" or "at most"). You choose whether several entries in a day are added up (water), averaged (mood), or the latest one counts (weight).
- **Quick logging.** Tap + on the Today screen. The date and time are filled in and can be changed, so you can log something you forgot.
- **Trends in plain words.** Average day, change from the period before, and whether the numbers are rising, falling or holding steady.
- **Several views of the same data.** Over time, by day of the week, by time of day, and a month or year heatmap. Tap or drag on a chart to read a day, and pinch it or use its buttons to zoom.
- **Summaries.** Average, total, lowest and highest for each week, month or year.
- **Text size.** Four sizes in Settings, and the page itself can be pinched larger.
- **Compare two fields.** See whether, for example, mood goes up on days with more sleep.
- **Yours.** Entries stay on the phone in SQLite. No account, nothing sent anywhere. Export everything as CSV, or erase it all.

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

## Android app

The Android build asks for no permissions, not even internet access, and is left out of Google's automatic backup, so entries stay on the phone. To build an `.apk`, run `npx expo prebuild -p android`, then `./gradlew assembleRelease` in `android/`.

## Web app for iPhone

Every push to `main` publishes the web app through GitHub Pages, once the repository is public and **Settings > Pages > Source** is set to **GitHub Actions**. On an iPhone it runs only after it is added to the home screen, where it has storage of its own, apart from Safari.

How it protects what you log:

- Entries are stored on the device and there is no server to send them to.
- A content security policy stops the page from contacting any other address, and from running code that did not come from the app.
- Page titles and addresses never contain field names, so they stay out of browser history. Text boxes opt out of autofill history and online spell checking.
- The published site holds only the app's code, never entries.
- **Erase everything** overwrites the deleted data rather than only hiding it.

On a computer it runs in any current browser, with two columns in a wide window, charts that read out under the mouse, Enter to save and Escape to go back. It opens in one tab at a time, and a second tab waits for the first. In Safari on a Mac, use **File > Add to Dock** before logging, because Safari can delete a site's data after a week without a visit.

Each device and browser keeps its own entries. **Settings > Save a copy** moves them by hand.

Limits worth knowing: entries are not encrypted beyond the phone's own lock, and deleting the home screen app deletes them. Other sites published under the same `github.io` address share browser storage with this one in an ordinary browser tab, though not in the iPhone home screen app.

```bash
npm run build:web                            # builds into dist/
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
