# Invitation Studio (Phase 1, demo) — सीखने का नोट

## 1. क्या बनाया?
- `/studio/` — Invitation Studio का घर: hero, occasion चुनें (Wedding, Birthday; बाकी "जल्द"), design चुनें, अपने drafts।
- दो designs: **Royal Heritage** (शादी: envelope, मुहर, मौली धागा, शादी की धुन) और **Luxury Black & Gold** (birthday: पर्दा, medal, birthday धुन)।
- `/studio/edit/?id=…` — Builder: बाएँ form, दाएँ live preview (phone पर Edit / Live preview tabs)। Functions जोड़ना, नाम बदलना, ऊपर-नीचे करना, Undo।
- `/studio/view/?id=…` — पूरा invitation, जैसा मेहमान देखेगा।
- **Music**: मेहमान जब मुहर/medal दबाता है, तभी संगीत शुरू होता है। कोने में "Music on / Play music" बटन। Builder में organiser music बंद कर सकता है।

## 2. क्यों बनाया?
- शादी/birthday के निमंत्रण आज PDF या image में जाते हैं — DILO Wish इन्हें एक सुंदर, interactive अनुभव बनाता है।
- Founder का फ़ैसला: invitation **manual** हो (video की तरह अपने-आप नहीं चले) — मेहमान खुद खोले, धागा खींचे, scroll करे।
- Music occasion के हिसाब से: शादी = Pixabay की "Wedding Ceremony" (AtlasAudio) धुन, जो founder ने चुनी; birthday = Pixabay की "Birthday" (AtlasAudio) धुन।

## 3. कैसे काम करता है?
- **Template = configuration**, page नहीं (`lib/invite/templates.ts`): रंग, cover का प्रकार, music, sections। एक ही renderer (`components/invite/InvitationRenderer.tsx`) सब designs बनाता है। नया design = नई config, नया code नहीं।
- **Drafts** phone की localStorage में (`lib/invite/drafts.ts`)। हर बदलाव तुरंत save; reload के बाद भी रहता है।
- **Music** (`lib/invite/music.ts`): शादी के लिए असली recording (`public/music/wedding-ceremony.mp3`, 1.5 MB, loop में)। पहले computer से बनाई शहनाई लगाई थी, पर असली जैसी नहीं लगी, इसलिए founder ने Pixabay से धुन चुनी। License और source `public/music/CREDITS.md` में। Birthday के लिए भी Pixabay की धुन (`public/music/birthday.mp3`, 1 MB)।
- **Copyright**: "30 सेकंड तक copyright नहीं" एक ग़लतफ़हमी है। सिर्फ़ ऐसी धुन लें जिसका license business use की इजाज़त दे (जैसे Pixabay)। Browser tap से पहले आवाज़ नहीं चलाने देते, इसलिए music "खोलें" वाले tap से शुरू होता है। Tab छिपने पर रुक जाता है।
- **सुरक्षा**: Map link सिर्फ़ `http(s)` (javascript: वाले link रोके जाते हैं)। हम कभी location खुद नहीं बनाते — directions आपके link या लिखे पते से।
- RSVP अभी सिर्फ़ preview है ("replies are not sent yet")। Publish बटन बंद है।

## 4. आपने क्या सीखा?
- Configuration-driven design: 1 renderer, कई templates।
- Web Audio से live संगीत बनाना, और autoplay का नियम (पहले tap)।
- Scroll होने वाले हिस्से (functions cards) को keyboard से भी चलने लायक बनाना (`tabIndex=0`) — accessibility test ने पकड़ा।
- Debounce से save करने पर reload में आख़िरी बदलाव खो सकता है → तुरंत save किया।

## आगे (Phase 2, real accounts के बाद)
- Photos और "Our Story", 3–4 और designs।
- Publish link, असली RSVP (Supabase tables `invitations`, `invitation_events`, `rsvps` + login) — migration 0002 के बाद, आपकी approval से।
