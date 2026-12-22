# DreamLive Android — devices and battery (what is really tested)

Rule: a phone goes in "Tested" only after someone ran `docs/qa/DREAMLIVE_STEP6_QA.md` on it and sent the
**Phone report** from the app. No battery number is published until it is measured.

## Automatic tests (GitHub Actions, every change to `android/`)

| System | What runs | Result |
|---|---|---|
| Android 8 emulator (API 26, the oldest we support) | 7 device tests: website pack import, broken file refused, countdown drawn, lock-screen picture mode (sets / skips / next dream), background check scheduled and stopped, live wallpaper offered to Android | 7/7 passed 18 Dec 2026 (one lock picture with countdown: 23 ms) |
| Android 14 emulator (API 34) | same 7 tests | 7/7 passed 18 Dec 2026 (one lock picture with countdown: 18 ms) |
| Android 8 + Android 14 emulators | step 7b: + 2 tests (account sync with a real website manifest: connect, daily Wi-Fi check scheduled, update, "up to date", offline and disconnected link keep the pictures, disconnect; the website link opens the app, https only) | 9/9 passed on both, 22 Dec 2026 (lock picture: 15 ms / 20 ms). The emulator gets the pictures from a fake account (no internet in the test) |

An emulator is not a real phone: it says nothing about Samsung / Xiaomi lock screens or battery savers.

## Real phones

| Phone | Android | Live wallpaper on home | on lock screen | Lock-screen picture mode | Battery (24 h) | Date |
|---|---|---|---|---|---|---|
| — not yet tested — | | | | | | |

## How battery is measured (phone only, no computer)

1. Day 1 without DreamLive (normal wallpaper): note Settings → Battery → battery usage for the day.
2. Day 2 with DreamLive set (and, on a second day, with Lock-screen picture mode on).
3. Settings → Battery → App battery usage → **DreamLive %** for the last 24 h. Also share the app's Phone report
   (it shows how often it drew and the CPU seconds it used).
4. Write both into the table above. Different phones show this differently; if DreamLive is not in the list, it
   used too little to be shown — write "not listed".
