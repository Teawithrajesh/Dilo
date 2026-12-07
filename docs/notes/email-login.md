# Email से login (Step 2a) — सीखने का नोट

## 1. क्या बनाया?
- `/login/` page: email डालो → email पर code आता है → code डालो → पहली बार हो तो अपना नाम → अंदर।
- `/account/` page: "Namaste, आपका नाम", और Sign out।
- "मैं robot नहीं हूँ" (Cloudflare Turnstile) का इंतज़ाम — site key मिलते ही चालू।
- आपके लिए setup checklist: `docs/step2-setup-checklist.md`।

## 2. क्यों बनाया?
- हर व्यक्ति का अपना account हो, ताकि वो सिर्फ़ अपनी community देखे और demo वाले नामों में न उलझे।
- Email code मुफ़्त है (5 Dec का फ़ैसला: अभी email, बाद में phone OTP)। Password नहीं, तो password चोरी का डर भी नहीं।

## 3. कैसे काम करता है?
- App Supabase से कहता है "इस email पर code भेजो"। Supabase, Resend के ज़रिए email भेजता है।
- Code सही हो तो Supabase दो "चाबियाँ" देता है: एक घंटे वाली (access token) और लंबी वाली (refresh token)।
  ये सिर्फ़ उसी phone के browser में रहती हैं। घंटा पूरा होने पर app चुपचाप नई चाबी ले लेता है।
- Database हर बार चाबी देखकर पहचानता है कि आप कौन हैं — और RLS नियम सिर्फ़ आपका data दिखाते हैं।
- Tests असली Supabase को कभी नहीं छूते — Playwright नक़ली जवाब देता है।

## 4. आपने क्या सीखा?
- OTP (one-time password) = एक बार चलने वाला code।
- Public key (browser में रह सकती है) बनाम secret key (सिर्फ़ Supabase/Cloudflare के अंदर)।
- DNS records = domain की "पता-पुस्तिका"; Resend को इजाज़त देते हैं कि वो dilowish.com की तरफ़ से email भेजे।
