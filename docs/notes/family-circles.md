# मेरे अपने: ननिहाल · ददिहाल · दोस्त (My people)

## क्या बनाया?
- Home पर **"मेरे अपने · My people"**: 3 साफ़ tabs: **ननिहाल (Mother's side) · ददिहाल (Father's side) · दोस्त (Friends)**, हर एक पर groups की गिनती। ("बाकी · Other" tab तभी दिखता है जब उसमें कोई group हो।)
- एक बार में एक tab के groups, बड़े साफ़ cards में। ख़ाली tab पर: "+ ननिहाल का group बनाओ"।
- **⋯** दबाने पर ही "किस column में रखें?" खुलता है (खिचड़ी नहीं)। ये **सिर्फ़ आपके लिए** है: Sharma Family किसी के लिए ददिहाल, किसी के लिए ननिहाल हो सकता है।
- नया group बनाते समय: "ये group किसका है? · Whose group is this?"
- हिंदी + English दोनों।

## Privacy (सबसे ज़रूरी)
- हर group अलग private community है। **ननिहाल, ददिहाल और दोस्त एक-दूसरे को नहीं देख सकते**: न members, न celebrations, न notifications। सिर्फ़ आप (जो सबमें हो) तीनों देखते हो।
- Test: Priya (सिर्फ़ Sharma Family में) Delhi Friends नहीं खोल सकती।

## कैसे काम करता है?
- `lib/demo/data.ts`: `CIRCLES`; `lib/demo/store.tsx`: `circleOf`, `setCircle` (हर person का अपना; default: Family → ददिहाल, Friends → दोस्त)।
- `components/app/CircleColumns.tsx`; `app/communities/new/page.tsx`।
- Tests: `tests/circles.spec.ts` (4 × phone + desktop)।
