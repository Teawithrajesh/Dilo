# Templates — Step 1 (9 Dec 2026)

## 1. क्या बनाया?
`/templates/` page: 3 category — **Static** (चालू), **Animated** और **Premium** ("Coming Soon")।
Static में 6 original design: हिन्दू, मुस्लिम, सिख, ईसाई शादी + बच्चों और बड़ों का जन्मदिन।
भाषा: हिन्दी, English, ਪੰਜਾਬੀ। हर कार्ड पर "SAMPLE · DILOWISH" watermark और नीचे dilowish.com।

## 2. क्यों बनाया?
Founder के Templates rules (T1–T14)। पहले customer को design दिखें, कीमत GST के साथ साफ़ दिखे।
Payment अभी नहीं (T7 तय होना बाकी), इसलिए "Buying opens soon" button बंद है।

## 3. कैसे काम करता है?
- `lib/templates/catalog.ts` — सारे design और demo text एक list में।
- `lib/templates/price.ts` — कीमत **paise** में: 29900 + 18% = 5382 → कुल 35282 paise = ₹352.82। (paise में गिनने से दशमलव की गलती नहीं होती)
- `components/templates/StaticCard.tsx` — कार्ड HTML + SVG से बनता है (कोई image file नहीं), इसलिए हल्का और तेज़।
- Watermark CSS से ऊपर बिछा है; असली कार्ड (बाद में) बिना watermark बनेगा।

## 4. आपने क्या सीखा?
- **Container query units (cqw):** कार्ड छोटा हो या बड़ा, text उसी हिसाब से छोटा-बड़ा होता है।
- **Fonts:** Devanagari और Gurmukhi के लिए अलग Noto Serif fonts (free, OFL license)।
- **Tests:** Playwright ने जाँचा — 3 tabs, watermark, filters, ₹352.82, button बंद, Urdu नहीं।
