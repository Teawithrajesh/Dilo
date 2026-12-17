# Love Story Chat — सीखने का नोट (17 Dec 2026)

## 1. क्या बनाया?
शादी और सगाई का नया design **"Love Story Chat · प्यार भरी चैट"**।
- Cover: phone की lock screen, घड़ी में function का समय, और एक notification "You have a new invitation 💌"।
- "Open chat" दबाने पर couple की chat अपने-आप चलती है: "typing…" dots, फिर message।
- Chat में: उनकी कहानी, "We're getting married! 💍" (सगाई में "getting engaged"), date card, हर function का card, venue card (directions), message।
- आख़िर में "You were added to …" और reply card (RSVP)। सच में save होने पर ही "Can't wait to see you! ❤" दिखता है।
- "Show all ⏩" सब एक साथ दिखाता है; "Replay ↺" दोबारा चलाता है; chat पर tap करने से अगला message तुरंत आता है।

## 2. क्यों बनाया?
Founder ने plan (`docs/INVITE_CONCEPTS_PLAN.md`) का दूसरा concept चुना। हर मेहमान रोज़ chat पढ़ता है, इसलिए यह design तुरंत अपना लगता है और screenshot लेकर share करने लायक है।

## 3. कैसे काम करता है?
- `lib/invite/chat.ts`: वही data जो family पहले से भरती है (नाम, कहानी, functions, venue, message) उससे message की list बनाता है। कुछ नया type नहीं करना।
- `components/invite/chat/ChatRenderer.tsx`: एक counter (`shown`) हर कुछ सौ milliseconds में एक बढ़ता है; लंबे message का "typing" थोड़ा लंबा चलता है।
- Reduced motion (animation बंद) वाले phone पर सब एक साथ दिखता है।
- RSVP के लिए वही साझा `RsvpForm` (`components/invite/book/`) जो passport और train में है।
- किसी असली chat app का नाम, logo या हरा रंग नहीं — DILO navy & ivory रंग।

## 4. आपने क्या सीखा?
- **Sticky banner की ऊँचाई**: ऊपर "DEMO DATA" पट्टी 2rem की है। Chat की ऊँचाई पूरी screen (100dvh) रखी तो नीचे का हिस्सा screen से बाहर चला गया और "Studio" button music button पर चढ़ गया। ऊँचाई `100dvh - 2rem` करने से ठीक हुआ।
- एक ही data से बिल्कुल अलग अनुभव बन सकता है — design सिर्फ़ रंग नहीं, कहानी कहने का तरीका है।
