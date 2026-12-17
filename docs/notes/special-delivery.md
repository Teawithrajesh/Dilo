# Special Delivery — सीखने का नोट (17 Dec 2026)

## 1. क्या बनाया?
गोद भराई (baby shower) का नया design **"Special Delivery · ख़ास पार्सल"**।
- Cover: एक भूरा parcel box। ऊपर tape "FRAGILE · Handle with love", और label पर "To: Our Family & Friends · From: Neha & Vikram"।
- "Open the parcel" दबाने पर tape उतरती है, ढक्कन खुलता है और गुब्बारे ऊपर उड़ते हैं।
- Pages: tracking (Order ID + timeline: Love confirmed ✓ → Packed with love ✓ → **Godh bharai** → Out for delivery → Arriving soon 👶) → हर function का checkpoint → address (directions) → parents का note → RSVP।
- जवाब सच में save होने पर ही **"DELIVERED ✓"** stamp लगता है।
- नया optional field **"Due month"** (जैसे "June 2027"), जो सिर्फ़ इसी design के editor में दिखता है।

## 2. क्यों बनाया?
Founder के plan (`docs/INVITE_CONCEPTS_PLAN.md`) का तीसरा concept। Online parcel track करना हर किसी को पता है, इसलिए यह मज़ेदार और समझने में आसान है।

## 3. कैसे काम करता है?
- `lib/invite/delivery.ts`: pages की list और Order ID (एक ही invitation का Order ID हमेशा वही रहता है)।
- `components/invite/delivery/`: design और CSS। सारी art CSS है, कोई image file नहीं।
- Passport, train और chat की तरह साझा `components/invite/book/` (पन्ने पलटना, music, RSVP form) इस्तेमाल होता है।

## 4. आपने क्या सीखा?
- **कानून design का हिस्सा है:** भारत का PCPNDT कानून लिंग-जाँच मना करता है। इसलिए design में न "boy or girl", न गुलाबी-नीला। एक test पूरे design में ऐसे शब्द ढूँढता है।
- **नया field जोड़ना:** type (`dueMonth`), editor, sample, और limit (20 अक्षर)। Database में invitation JSON की तरह save होता है, इसलिए table नहीं बदलनी पड़ी।
