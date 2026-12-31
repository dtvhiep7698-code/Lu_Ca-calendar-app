# Lu_Ca

Vietnamese lunar calendar with reminders for memorial days (giỗ) and other lunar dates, in Vietnamese and English. Store name: **Lịch Vạn Niên Lu_Ca**. The full plan is in [lunar-calendar-spec.md](lunar-calendar-spec.md) and the work log in [JOURNAL.md](JOURNAL.md), both in Vietnamese.

**Status: work in progress, milestones M1 to M5 done.** Tested on Android. Not tested on iPhone, and not in any app store.

## What it does

- Month and day calendars with solar and lunar dates, 1900 to 2100
- Memorials, birthdays and other lunar events, repeating yearly, monthly or daily
- Reminders on the phone for events and Vietnamese holidays
- Notes for a day
- Send events to family as a file. The receiver sees a preview before importing
- Add a yearly event to a calendar on the phone, on the right solar date for the next 10 years
- Countdown to the Lunar New Year, weather, and links to fortune and prayer pages

Lunar dates use UTC+7 for every user, wherever the phone is.

## Data and network

There is no account and no server. Events and notes stay on the phone unless you share them or add them to a calendar. The calendar and reminders work offline.

Weather comes from [Open-Meteo](https://open-meteo.com/). It receives the place you search for, or your location rounded to about 1 km if you allow it.

## Run on Android

You need Node.js 26, JDK 17 and the Android SDK. The app needs a development build; Expo Go is not enough. On Windows, use a short folder path outside OneDrive.

```
npm ci
npm run android
```

If the Windows build fails on a path longer than 260 characters, add this to `defaultConfig` in the generated `android/app/build.gradle`:

```
externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=250" } }
```

## Test

```
npm run typecheck
npm test
npx expo-doctor
```
