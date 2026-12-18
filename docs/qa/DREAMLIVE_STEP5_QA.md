# DreamLive step 5 — Android test app QA (founder)

यह **test APK** है (Play Store पर नहीं)। सिर्फ़ अपने phone पर आज़माएँ।

## A. Pack बनाना (website)
1. `/dreamlive/` पर कम से कम 2 सपने (Active + "use for wallpapers" on)।
2. नीचे **📱 Android app pack** → **Make pack** → `dreamlive-pack.zip` Downloads में (या Share)।
3. Note में "Pack ready: N dreams (… KB)" दिखे। Paused / Achieved सपने pack में नहीं होते।

## B. APK लेना
1. Browser में GitHub → Dilo repo → **Actions** → "Android (DreamLive)" → सबसे नया हरा ✅ run।
2. नीचे **Artifacts → dreamlive-test-apk** download (zip के अंदर `app-debug.apk`)।
3. Files app में zip खोलें → `app-debug.apk` tap → "Install unknown apps" की अनुमति (सिर्फ़ इसी बार) → Install।

## C. App
1. **DreamLive** app खोलें → **Import pack** → `dreamlive-pack.zip` चुनें → सपनों की list दिखे।
2. **Set as my wallpaper** → preview → "Set wallpaper" (Home and lock screen, अगर phone पूछे)।
3. Screen बंद करें, फिर on: lock screen पर lock picture + "N DAYS TO GO"।
4. Unlock: home picture दिखे।
5. Interval "Every time" → screen off/on → अगला सपना। "Random order" on → वही सपना लगातार दो बार नहीं।
6. **Next dream now** → तुरंत अगला सपना।
7. Interval "Only when I tap" → screen off/on पर सपना न बदले।
8. गलत zip (कोई और zip) import → साफ़ error, पुराना pack बना रहे।
9. अगले दिन: दिन की गिनती एक कम।

## जानी हुई सीमाएँ
- कुछ phones (जैसे कुछ Xiaomi / Samsung settings) lock screen पर live wallpaper नहीं दिखाते — तब lock पर
  phone का अपना wallpaper रहेगा (step 6 में static fallback)।
- Battery अभी नापी नहीं (step 6)।
- नया APK install न हो तो पुराना uninstall करके दोबारा install करें (test APK हर बार अलग key से बन सकता है)।
