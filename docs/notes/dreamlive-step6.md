# DreamLive step 6 — सीखने का नोट (18 Dec 2026)

## 1. क्या बनाया?
- **Lock-screen picture mode**: जिन phones की lock screen live wallpaper नहीं दिखाती, वहाँ app lock screen पर
  सपने की सीधी (still) picture लगाता है।
- **Phone report**: phone model, Android version, app ने कितनी बार picture बनाई और कितना CPU समय लगा। सिर्फ़ गिनती;
  सपनों के नाम या photos नहीं।
- **Emulator tests**: GitHub हर बदलाव पर Android 8 और Android 14 के नकली phone (emulator) पर 7 tests चलाता है।

## 2. क्यों बनाया?
Samsung, Xiaomi जैसे कई phones lock screen पर अपनी picture दिखाते हैं। उनके लिए दूसरा रास्ता चाहिए था।
और बिना नापे "battery कम खाता है" कहना गलत होता — इसलिए नापने का तरीका बनाया।

## 3. कैसे काम करता है?
- Android का **JobScheduler** (Android में पहले से मौजूद) app को हर 15 मिनट (या आपके चुने समय) पर थोड़ी देर जगाता है।
  15 मिनट Android की सबसे छोटी सीमा है। सही समय Android चुनता है।
- App तभी नई picture लिखता है जब सपना या दिन बदला हो — बेकार काम नहीं।
- चालू करने से पहले चेतावनी: आपकी पुरानी lock-screen picture बदल जाएगी, वापस नहीं आएगी।
- नई permissions सिर्फ़ दो, दोनों "normal" (अपने-आप मिलती हैं): wallpaper लगाना, और restart के बाद check चालू रखना।
  Internet अब भी नहीं।
- Emulator पर एक lock picture बनाने में लगभग 20 ms लगे (Android 8: 23 ms, Android 14: 18 ms)।

## 4. आपने क्या सीखा?
- **Fallback** = मुख्य तरीका न चले तो दूसरा भरोसेमंद रास्ता।
- **Emulator** = computer के अंदर नकली Android phone; tests के लिए अच्छा, पर असली phone की जगह नहीं।
- **Measure, don't promise**: battery का दावा तभी, जब असली phone पर नापा हो।
