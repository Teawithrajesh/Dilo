# Live site से demo accounts हटाए (10 Dec 2026)

## क्या बनाया?
- dilowish.com पर अब Priya, Amit, Neha, Ravi, DILO Admin जैसे demo लोग और Sharma Family जैसे sample groups नहीं दिखते।
- "Try the demo" की जगह "Sign in" (email code) है। `/signin/` अपने-आप `/login/` पर ले जाता है।
- Banner अब "EARLY VERSION" लिखता है, "DEMO DATA" नहीं।
- फ़ोन वाला `preview/` पहले जैसा है — वहाँ demo चलता रहेगा।

## क्यों बनाया?
अब असली customers आने वाले हैं। नकली लोग देखकर वे उलझ सकते थे कि असली कौन है।

## कैसे काम करता है?
- `lib/auth.ts` में `demoAllowed()` है: Supabase की settings हों (live build) तो demo बंद।
- `lib/demo/store.tsx` live build में खाली lists से शुरू होता है; demo person चुनना बंद है।
- Database में demo accounts थे ही नहीं — वहाँ सिर्फ़ एक असली account है, उसे नहीं छुआ।

## आपने क्या सीखा?
- **एक code, दो builds:** एक ही code से phone (demo) और website (असली) दोनों बनते हैं; एक setting फ़र्क़ करती है।
- **Test race:** test ने link पढ़ा उससे पहले कि screen पर link आए। पहले "link आ गया" का इंतज़ार, फिर पढ़ना।
