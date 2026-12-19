# DreamLive live countdown page — सीखने का नोट (19 Dec 2026)

## 1. क्या बनाया?
`/dreamlive/live/` — पूरी screen पर सपने की photo, और नीचे **दिन · घंटे · मिनट · सेकंड** जो हर second चलते हैं।
Dashboard पर हर active सपने (तारीख वाले) पर **"⏳ Live countdown"** बटन।

## 2. क्यों बनाया?
आपने पूछा कि wallpaper की गिनती अपने-आप क्यों नहीं बदलती। Website से बनी wallpaper एक photo है, और website
phone का wallpaper बदल नहीं सकती। इसलिए website पर अपने-आप चलने वाला countdown एक **page** के रूप में बनाया।
इसे home screen पर रखकर एक tap में खोला जा सकता है (Android और iPhone दोनों)।

## 3. कैसे काम करता है?
- हर second page समय दोबारा गिनता है। गिनती सपने के अपने **time zone** में होती है (जैसे New York का सपना
  New York की आधी रात तक)। समय न दिया हो तो उस दिन की 12:00 AM तक।
- ← → बटन, swipe या keyboard के arrow से अगला/पिछला सपना। सिर्फ़ active सपने दिखते हैं।
- "☀ Screen on": phone की screen बंद नहीं होती (battery ज़्यादा खर्च होती है, इसलिए खुद चालू करना पड़ता है)।
- रक़म, "why" और अपनी फ़ोटो कभी नहीं दिखती। सब कुछ phone में ही रहता है।

## 4. आपने क्या सीखा?
- **Page ≠ Wallpaper**: website page दिखा सकती है, wallpaper नहीं बदल सकती।
- **Time zone**: एक ही तारीख दुनिया में अलग-अलग पल पर आती है।
- **Fake clock in tests**: tests में घड़ी रोककर एक-एक second आगे बढ़ाया, ताकि गिनती पक्की जाँची जा सके।
