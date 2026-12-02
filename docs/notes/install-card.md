# "📲 DILO install करें" card

## क्या बनाया?
- Home पर एक छोटा card: "DILO को phone में install करें · Install DILO like an app"।
- **Android Chrome** (जब browser install offer देता है): "Install करें" → एक tap में install popup।
- **बाकी जगह** (Brave, Samsung, iPhone Safari, computer): "कैसे install करें?" → उसी phone के हिसाब से 2–3 आसान steps।
- Install हो जाए, या app home screen से खुला हो → card नहीं दिखता। "बाद में" → 14 दिन तक नहीं।

## क्यों?
- सबको अपने-आप install का notification नहीं आता (browser तय करता है; iPhone पर कभी नहीं)।

## कैसे काम करता है?
- `lib/install.ts`: browser का install offer (`beforeinstallprompt`) जल्दी पकड़ना, platform पहचानना, "बाद में" याद रखना।
- `components/RegisterSW.tsx`: शुरू में ही offer पकड़ता है। `components/app/InstallCard.tsx`: card।
- Tests: `tests/install.spec.ts` (5 tests; Android, desktop, iPhone, install offer, पहले से installed)।
