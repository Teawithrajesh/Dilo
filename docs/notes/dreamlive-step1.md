# DreamLive step 1 — सीखने का नोट (18 Dec 2026)

## 1. क्या बनाया?
**DILO DreamLive · सपनों की दीवार** का पहला हिस्सा: एक private dream board।
- `/dreamlive/`: आपके सारे सपने। हर सपने पर फ़ोटो, तारीख, **कितने दिन बाकी**, progress और "Next step"।
- बटन: ऊपर/नीचे करना, Pause, Achieved 🎉, Archive, Delete (पहले पूछता है "Delete forever?")।
- `/dreamlive/edit/`: नया सपना या बदलाव। ज़रूरी सिर्फ़ दो चीज़ें: सपने का प्रकार और नाम। बाकी optional।
- तारीख निकल जाए तो डाँट नहीं: "The date has passed — set a new one?"
- Daily page पर DreamLive का tile।

## 2. क्यों बनाया?
Founder के DreamLive plan (T23) का Phase 1, step 1। Wallpaper से पहले सपनों का data और dashboard चाहिए।

## 3. कैसे काम करता है?
- **Account की ज़रूरत नहीं** (DL9): सपने phone पर ही save होते हैं।
  - Text → `localStorage` (छोटा data)।
  - Photos (400 KB तक) → **IndexedDB**, क्योंकि localStorage में कुल ~5 MB ही होता है।
- फ़ोटो phone पर ही छोटी होती है (`lib/image.ts`); canvas पर दोबारा बनाने से location जैसी EXIF जानकारी हट जाती है।
- "कितने दिन बाकी" सपने के अपने time zone के हिसाब से गिना जाता है (`countdown()` in `lib/dreamlive/types.ts`)।
- अनुमानित रक़म private है — dashboard या wallpaper पर कभी नहीं दिखती।

## 4. आपने क्या सीखा?
- **दो तरह की storage:** छोटा text localStorage में, बड़ी फ़ोटो IndexedDB में।
- **Time zone:** भारत में रात 12:30 बजे भी New York में पिछला दिन चल रहा होता है; इसलिए "आज" हर जगह अलग है।
- Chromium भारत के time zone को "Asia/Calcutta" बुलाता है, "Asia/Kolkata" नहीं — test ने यह पकड़ा।
