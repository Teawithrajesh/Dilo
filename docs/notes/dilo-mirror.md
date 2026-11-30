# DILO Mirror (आईना)

## क्या बनाया?
- **Daily → 🪞 DILO आईना** (और "आज क्या पहनें" में बड़ा button)।
- Front camera आईने की तरह खुलता है; कंधों पर एक **रंगीन कपड़े की पट्टी (drape)**। 14 रंग, swipe या ‹ › से बदलो, या नीचे रंग के गोलों से चुनो।
- **Design:** सादा, ज़री border, बांधनी, चिकनकारी।
- **⚖️ दो रंग साथ में:** आधा-आधा, ताकि तुलना हो सके।
- हर रंग पर सलाह (style card के हिसाब से): "✨ खिलेगा / 👍 ठीक / 🙂 थोड़ा कम", और गहने: gold/silver/rose-gold।
- **📸 Photo लो:** photo सीधे phone में save (Downloads/Gallery)।
- Camera न हो या इजाज़त न मिले: "photo चुनें" का रास्ता।
- Style card अब आसान: सिर्फ़ 2 ज़रूरी सवाल (पहनावा, रंग); बाकी optional, हिंदी में।

## क्यों बनाया?
- पढ़कर समझने के बजाय खुद पर रंग देखना आसान और मज़ेदार है; रोज़ खोलने की वजह।

## कैसे काम करता है?
- `app/daily/mirror/page.tsx`: camera → canvas पर आईने जैसा उल्टा चित्र + ऊपर drape (canvas drawing)।
- `lib/style/rules.ts`: `MIRROR_COLOURS`, `colourFit()`।
- **Privacy:** camera और photo सिर्फ़ phone पर; DILO पर कुछ upload नहीं। Camera live site (HTTPS) पर ही खुलता है।
- Tests: `tests/mirror.spec.ts` (नकली camera से, 3 tests × phone + desktop)।

## आगे
- असली कपड़ा body पर पहना हुआ दिखाना (virtual try-on) paid AI से ही अच्छा बनेगा: ख़र्च और privacy देखकर, approval से।
