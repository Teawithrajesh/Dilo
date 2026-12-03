# Admin: शहर के हिसाब से (By city)

**क्या बनाया?**
- Group बनाते समय एक optional सवाल जुड़ा: "शहर · City"। शहर एक तय list से चुना जाता है।
- Admin page पर "शहर के हिसाब से · By city" दिखता है। हर शहर के लिए ये गिनती दिखती है:
  - कितने groups और लोग
  - कितनी शादी, सगाई, जन्मदिन और सालगिरह
  - इनमें से कितनी अगले 90 दिन में हैं

**क्यों बनाया?**
- Founder को पता चले कि किस शहर में किस चीज़ की ज़रूरत है।
- इससे बाद में उसी शहर के सही vendors (photographer, decor, cake) लाए जा सकें।

**कैसे काम करता है?**
- शहर तय list (`lib/cities.ts`) से आता है, ताकि "Jaipur" और "jaipur" अलग न गिने जाएँ।
- `cityTotals()` सिर्फ़ गिनती बनाता है। उसमें कोई नाम, title, dream, रकम या photo नहीं होता।
- Live database में `communities.city` field है। `admin_city_demand()` function सिर्फ़ platform admin चला सकता है।
- Group किसी search में शहर से नहीं ढूँढा जा सकता। Families की safety के लिए ये जान-बूझकर किया गया है।

**आपने क्या सीखा?**
- "Aggregate data": सबका जोड़ दिखाना, किसी एक की private बात नहीं।
- इससे business के फ़ैसले भी हो जाते हैं और लोगों का भरोसा भी बना रहता है।

**बाकी (later)**
- पुराने groups का शहर बाद में बदलने का option।
- Vendors का onboarding।
- Migration 0002 को live database पर लगाना। इसके लिए आपकी approval चाहिए।
