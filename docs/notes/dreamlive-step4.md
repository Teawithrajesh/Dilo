# DreamLive step 4 — सीखने का नोट (18 Dec 2026)

## 1. क्या बनाया?
**Achievement gallery · पूरे हुए सपने**।
- सपना पूरा होने पर "Achieved 🎉" → card पर **"🏆 Real photo & card"**।
- `/dreamlive/achieved/`: सारे पूरे हुए सपनों की gallery (असली फ़ोटो के साथ)।
- `?id=…`: "You did it! · आपने कर दिखाया!" — तारीख, असली ज़िंदगी की फ़ोटो, आपकी कहानी।
- **Dream vs Real card** (1080 × 1350): बाईं ओर सपने की फ़ोटो, दाईं ओर असली फ़ोटो, तारीखें और
  "830 days from dream to real 🎉"। Save या WhatsApp पर Share।

## 2. क्यों बनाया?
सपना पूरा होने का जश्न और सबूत — आगे के सपनों के लिए हिम्मत। Plan का step 4; इसके साथ Phase 1 (website) पूरा।

## 3. कैसे काम करता है?
- सपने में नया हिस्सा `achievement: { story, photo, shareStory }`। फ़ोटो IndexedDB में (400 KB तक)।
- Card canvas पर phone में ही बनता है (`lib/dreamlive/card.ts`)। कहीं upload नहीं।
- **Privacy**: कहानी card पर तभी जब आप "Put my story on the card" चुनें। रक़म, "why" और अपनी फ़ोटो कभी नहीं।
- पुरानी/बदली हुई फ़ोटो phone से हट जाती है; Cancel करने पर नई फ़ोटो भी। सपना delete = उसकी सारी फ़ोटो delete।

## 4. आपने क्या सीखा?
- Tests ने 3 असली bugs पकड़े:
  1. फ़ोटो चुनते-चुनते लिखी कहानी मिट जाती थी (पुरानी state इस्तेमाल हो रही थी) → `setA((p) => …)`।
  2. Gallery और एक सपने के बीच जाने पर page नहीं बदलता था (address बदला, page वही) → `useSearchParams`।
  3. दूसरी बार फ़ोटो बदलने पर पुरानी फ़ोटो phone पर बची रह जाती थी → ताज़ा data से हटाना।
