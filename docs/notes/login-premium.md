# Premium login page और screens का सही क्रम (10 Dec 2026)

## क्या बनाया?
- Sign in / Create account का नया premium design बनाया। इसमें हैं:
  - glass card;
  - fields में icon;
  - pink→orange gradient button;
  - password का live checklist;
  - पूरी चौड़ाई वाला Cloudflare check।
- Desktop पर बाईं तरफ़ brand panel है: logo, tagline और 3 भरोसे वाली बातें।
- Email link वाला page (`/auth/confirm/`) भी इसी look में बना।
- Screens का नया क्रम:
  - **नया user:** Splash → Welcome → "Start free" → **Create account** → email verify (एक बार) → **welcome tour** → **Home**।
  - **पुराना user:** Sign in → सीधा **Home**।

## क्यों बनाया?
- Founder को पुराना page professional नहीं लगा।
- "Start free" दबाने पर पहले Sign in खुलता था, जबकि नए user को Create account चाहिए।
- Login के बाद बीच में एक खाली `/account/` page आता था। यह एक बेकार step था।

## कैसे काम करता है?
- सारे auth screens के लिए एक ही shared हिस्सा है: `components/auth/AuthShell.tsx`। इससे हर screen एक जैसी दिखती है।
- `PasswordRules` हर अक्षर लिखते समय 4 नियम जाँचता है और हर नियम पर हरा ✓ लगाता है। नियम वही हैं जो `passwordProblem` में हैं।
- `lib/auth.ts` में तीन helper हैं:
  - `rememberNext("/onboarding/")`: account बनाते समय याद रखता है कि बाद में tour पर जाना है।
  - `takeNext()`: login के बाद उसी जगह भेजता है और फिर याद मिटा देता है, ताकि यह सिर्फ़ एक बार चले।
  - Invite link (`?next=`) हमेशा पहले आता है।

## आपने क्या सीखा?
- अच्छा design सिर्फ़ रंग नहीं होता। सही **क्रम** भी उतना ही ज़रूरी है: नया user सीधे Create account पर जाए, पुराना सीधे Home पर।
- एक shared component बनाने से सब screens एक जैसी premium दिखती हैं, और बदलाव एक जगह करना पड़ता है।
