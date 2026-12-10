# Password से login (10 Dec 2026)

## क्या बनाया?
- **Account बनाना:** नाम + email + password। Email पर एक बार verify link (या code) आता है।
- **Login:** हर बार सिर्फ़ email + password। कोई OTP नहीं।
- **Password भूल गए:** "Forgot password?" → email पर link → नया password।

## क्यों बनाया?
हर बार email खोलकर code डालना झंझट था। Password वाला तरीका लोग पहले से जानते हैं।

## कैसे काम करता है?
- `lib/auth.ts`: `signUp`, `signInWithPassword`, `requestReset`, `updatePassword` — सब Supabase Auth को सीधे बुलाते हैं।
- Password सिर्फ़ Supabase के पास **hash** (बिगड़ा हुआ रूप) बनकर रहता है। DILO के code या tables में कभी नहीं।
- Email का link `/auth/confirm/` पर आता है। वहाँ "Continue" दबाने पर ही link इस्तेमाल होता है — ताकि email
  scanner अपने-आप link खोलकर उसे बर्बाद न कर दे।
- आसान passwords (जैसे `12345678`, या अपना email नाम) app ही मना कर देता है।

## आपने क्या सीखा?
- **Hash:** password को ऐसा बदल देना कि वापस न पढ़ा जा सके, पर जाँचा जा सके।
- **Error messages का क्रम:** "New password should be different" में "password should" भी है — गलत क्रम में
  जाँचने पर गलत संदेश दिखता था। Test ने यह पकड़ा।
