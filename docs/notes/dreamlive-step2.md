# DreamLive step 2 — सीखने का नोट (18 Dec 2026)

## 1. क्या बनाया?
**सपनों का wallpaper** (`/dreamlive/wallpaper/?id=…`)। Dashboard पर हर सपने में "🖼 Wallpaper" बटन।
- **10 अलग designs** — सिर्फ़ रंग नहीं, layout भी अलग: Royal Gold (सुनहरा frame), Midnight Luxury (बड़ी गिनती),
  Cinematic (फ़िल्मी काली पट्टियाँ), Spiritual Aura (गोल फ़ोटो + आभा), Billionaire (काला panel), Elegant Minimalism,
  Himalayan (पहाड़), Modern Architectural (तिरछा फ़ोटो), Golden Manifestation (मेहराब + तारे), Magazine Cover।
- **✨ Auto**: सपने के प्रकार के हिसाब से सबसे सही design (घर → Royal Gold, यात्रा → Cinematic …)।
- **Lock / Home** preview: घड़ी और app icons की जगह दिखती है ताकि text उनके नीचे न दबे।
- क्या दिखे: नाम, तारीख, समय, बाकी दिन, संकल्प, progress, अगला कदम। **Privacy mode** = सिर्फ़ फ़ोटो।
- फ़ोटो को खिसकाना और brightness।
- **Save / Share**: इसी phone की screen के नाप की PNG फ़ोटो।

## 2. क्यों बनाया?
DreamLive का असली मक़सद: सपना रोज़ phone खोलते ही दिखे। Plan (T23) का step 2।

## 3. कैसे काम करता है?
- एक ही function `renderWall()` (`lib/dreamlive/render.ts`) preview, छोटे thumbnails और PNG — तीनों बनाता है।
  इसलिए जो दिखता है, वही save होता है।
- Wallpaper की settings एक छोटा JSON है (`Wall`, `spec: 1`)। आगे Android app भी यही JSON पढ़ेगा।
- **Safe area**: lock screen पर text 30%–85% ऊँचाई के बीच (ऊपर घड़ी, नीचे shortcuts)। Home screen पर
  सिर्फ़ नाम, तारीख, बाकी दिन — एक हल्के panel पर, ताकि उजली फ़ोटो पर भी पढ़ा जा सके।
- Privacy: रक़म, "why" और अपनी फ़ोटो wallpaper पर **कभी नहीं** बनती।
- Fonts (Cinzel, Playfair, Great Vibes, Space Mono) पहले load होते हैं, फिर canvas पर text बनता है।
- सच्ची बात: website खुद wallpaper नहीं लगा सकती। Page पर Gallery से लगाने के 3 steps हैं।
  "बाकी दिन" saved फ़ोटो में fixed रहते हैं — रोज़ अपने-आप बदलना Android app (step 5) करेगा।

## 4. आपने क्या सीखा?
- Canvas पर `drawImage` से "object-fit: cover" जैसा crop कैसे करते हैं (focus point के साथ)।
- Test में canvas के अंदर का text पढ़ा नहीं जा सकता, इसलिए `fillText` को "सुनकर" जाँचा कि रक़म कभी नहीं बनी।
- Test ने एक असली bug पकड़ा: Privacy mode में भी "DREAM HOME" लिखा आ रहा था — ठीक किया।
