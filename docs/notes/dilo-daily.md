# DILO Daily + "आज क्या पहनें"

## क्या बनाया?
- नया bottom tab **✨ Daily**: slogan "हर दिन, आपके साथ · DILO Daily — Har din, aapke saath"।
- **आज का दिन** card: तारीख़, परिवार का अगला celebration, और आपका "Today's look"।
- **Tiles**: 👗 आज क्या पहनें (चालू) + 📅 calendar, 📍 मेरे ठिकाने, ⭐ ठिकाना review, 🍽️ खाना और calories ("Coming soon")।
- **👗 आज क्या पहनें**:
  - Style card (photo नहीं): पहनावा, skin tone, undertone, कद, body shape, Indian/Western पसंद।
  - 9 मौके: office, college, day out, puja, wedding, haldi, mehendi, party, date।
  - Combination: 3 रंग (रंग के गोले), outfit, जूते, accessories, क्यों अच्छा लगेगा, कद/shape tips, क्या avoid करें।
  - 🔁 Another option, ❤️ Save look (My Looks), ✏️ Edit style card।

## क्यों बनाया?
- परिवारों का feedback: app सिर्फ़ functions के लिए लगता है। रोज़ खोलने की वजह चाहिए।

## कैसे काम करता है?
- `lib/daily/registry.ts`: नया feature = एक line + उसका page।
- `lib/style/rules.ts`: आसान styling नियम (warm → maroon/mustard + gold, cool → navy/emerald + silver …)। कोई AI या ख़र्च नहीं।
- Style card और My Looks सिर्फ़ इसी phone पर (localStorage), delete account पर मिटते हैं।
- Tests: `tests/daily.spec.ts` (4 tests × phone + desktop)।

## आपने क्या सीखा?
- **Retention:** रोज़ की छोटी value से लोग app पर लौटते हैं।
- **Registry pattern:** features की list से app बढ़ाना आसान और साफ़ रहता है।
- **Privacy by design:** skin tone जैसी जानकारी बिना photo, सिर्फ़ user के phone पर।
