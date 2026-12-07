# Step 2b — app को असली database से जोड़ा (7 Dec 2026)

## 1. क्या बनाया?
- जब कोई **असली account** से login करता है (dilowish.com पर), तो app अब demo data नहीं, **Supabase database** का data दिखाता है।
- वो अपनी community बना सकता है, celebration, wishes, "I gave · मैंने दिया" — सब database में save होता है।
- Priya, Amit, Neha जैसे demo लोग उसे नहीं दिखते। ऊपर की पट्टी कहती है: **"EARLY VERSION · Your real account"**।
- Phone वाला `preview/` पहले जैसा है: सिर्फ़ demo।

## 2. क्यों बनाया?
- Founder का फ़ैसला: **app दोबारा नहीं लिखना**, सिर्फ़ data वाला हिस्सा बदलना। सारी screens वही रहीं।

## 3. कैसे काम करता है?
- `lib/real/load.ts`: database से मेरी communities, members, celebrations, wishes, "I gave" records, notifications लाता है
  और उन्हें demo जैसी shape में बदलता है। कौन क्या देख सकता है, ये database की RLS तय करती है।
- `lib/demo/store.tsx` में **live mode**: login हो तो हर action (जैसे community बनाना) database function (RPC) को बुलाता है,
  फिर ताज़ा data दोबारा लाता है। इसलिए buttons अब `await` करते हैं (जवाब का इंतज़ार)।
- Database मना करे (जैसे "Daily limit reached") तो वही आसान message screen पर दिखता है।
- अभी नहीं: invite link से जुड़ना, photo upload, moderation, admin → Step 3 और 4। ये "coming soon" कहते हैं।

## 4. आपने क्या सीखा?
- **Adapter**: पुराना code वही रखकर, बस data कहाँ से आता है वो बदलना।
- **Async**: database में समय लगता है, इसलिए `await`।
- Tests में Supabase **नकली** था — असली database में कुछ नहीं लिखा गया।
