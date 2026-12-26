# हर page पर "यह क्या है?" पट्टी (26 Dec 2026)

## 1. क्या बनाया?
App के लगभग हर अंदर वाले page पर ऊपर एक सुनहरी पट्टी आती है:
- एक line में बताती है कि यह page क्या है;
- 3 छोटे कदम दिखाती है (जैसे "Design चुनें → नाम-तारीख भरें → WhatsApp पर भेजें");
- "समझ गया, छुपाएँ" दबाने पर छुप जाती है;
- छुपने के बाद वहाँ छोटा **"? यह क्या है?"** बटन रहता है, उसे दबाने पर पट्टी फिर खुल जाती है।

यह 23 pages पर है: groups, जश्न, Daily, calendar, राशिफल, notifications, profile, privacy, Sparkles,
निमंत्रण studio और editor, business निमंत्रण, DreamLive के pages, और Gift finder।

## 2. क्यों बनाया?
Founder: "कोई भी बंदा एंटर करके हर एक पेज पे एक्सप्लेनेशन समझ सके क्या है।"
नया आदमी किसी page पर पहुँचे, तो उसे पहली नज़र में पता चल जाए कि यहाँ क्या होता है।

## 3. कैसे काम करता है?
- सारी पट्टियों का text एक ही जगह है: `lib/features.ts` में `PAGE_HELP`।
  Text बदलना हो तो सिर्फ़ यही file बदलनी है।
- `components/app/PageHelp.tsx` page का address देखता है (जैसे `/sparkles/`) और उसी page का text दिखाता है।
- इसे AppShell और DreamShell में एक बार लगाया है, इसलिए उनके सारे pages में यह अपने-आप आ गई।
  बाकी pages (studio, business, event, gifts, editors) में हाथ से लगाई।
- आपने किस page की पट्टी छुपाई, phone यह याद रखता है (localStorage `dilo-help-hidden`)।
  हर page अलग याद रखा जाता है।
- अगर browser storage बंद हो, तो भी छुपाना उस visit के लिए काम करता है।
- Home, sign-in, founder का letter और मेहमान वाले pages पर पट्टी नहीं है। Home पर 4 बड़े बटन पहले से समझाते हैं।
- DreamLive के "खुद बदलें" (canvas) editor पर भी नहीं है: वहाँ पट्टी picture को screen से नीचे धकेल देती थी,
  और ठीक पहले वाला wallpaper page पहले ही समझा देता है।

## 4. आपने क्या सीखा?
- **एक component, कई pages**: एक जगह बना और address से text चुना, तो 23 pages पर बिना copy-paste के आ गया।
- **Hindi पर letter-spacing नहीं**: अक्षरों के बीच ज़्यादा जगह देने से हिंदी के जुड़े अक्षर टूटे दिखते हैं।
  इसलिए wide spacing सिर्फ़ English शब्दों पर रखी।
- **Keyboard वालों का ध्यान**: छुपाने के बाद focus "? यह क्या है?" बटन पर आता है, ताकि कोई भटके नहीं।
