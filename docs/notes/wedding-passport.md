# शादी का पासपोर्ट (The Wedding Passport): सीखने का नोट · 17 Dec 2026

## 1. क्या बनाया?

Invitation Studio में एक नया wedding design बनाया, जो एक luxury passport जैसा खुलता है:

- **Cover:** burgundy leather, gold अक्षर, couple का monogram। Tap करो तो passport खुलता है।
- **Pages:** Welcome → पहचान page (दुल्हन-दूल्हा) → हर function का एक "visa" page, stamp के साथ → venue और directions →
  दो boarding passes → आख़िरी invitation → RSVP।
- **Tickets:** "Download tickets" से दोनों tickets एक PNG picture में आ जाते हैं। Publish के बाद tickets पर invitation
  का QR code आता है।
- **RSVP:** "ENTRY APPROVED" stamp सिर्फ़ तब दिखता है जब जवाब सच में save हो जाए।

## 2. क्यों बनाया?

Founder चाहते थे कि ऐसा invitation हो, जिसे देखकर मेहमान कहें "ऐसा कार्ड पहले कभी नहीं देखा!"। Passport और boarding
pass का idea शादी को "एक साथ सफ़र" की तरह दिखाता है।

## 3. कैसे काम करता है?

- **Design के लिए नया website या backend नहीं बनाया।**
  - Studio में पहले से editor, permanent link, RSVP, photos और music हैं।
  - Passport बस उसी data को नए तरीके से दिखाता है।
- **`InvitationRenderer` तय करता है कि कौन सा renderer चलेगा:**
  - अगर design का cover `passport` है, तो `PassportRenderer` चलता है।
  - बाकी सब designs पहले की तरह `ClassicRenderer` से चलते हैं।
- **Visa pages functions की list से अपने आप बनते हैं।** Customer function जोड़े या हटाए, तो pages भी बदल जाते हैं।
- **Page-turn CSS 3D animation से होता है,** कोई नई library नहीं जोड़ी। इससे सस्ते phone पर भी तेज़ चलता है। जो लोग
  "कम animation" setting रखते हैं, उन्हें सिर्फ़ हल्का fade दिखता है।
- **Tickets की PNG phone पर ही canvas से बनती है।** कोई server नहीं लगता।
- **Database में सिर्फ़ 1 row जुड़ेगी** (migration 0013)। Live पर यह founder के approval के बाद ही लगेगी।

## 4. आपने क्या सीखा?

- **पुराना code reuse करना:**
  - नया feature हमेशा नई चीज़ नहीं होता।
  - यहाँ 90% काम पहले से मौजूद था, नया सिर्फ़ "दिखावट" का हिस्सा था।
- **ईमानदारी:**
  - Ticket पर लिखा है "artistic ticket, not a travel document"।
  - किसी देश का असली emblem नहीं लगाया, क्योंकि वह कानूनी risk है।
  - Date of birth नहीं पूछी।
- **Test से bug पकड़ा:** cover हल्का-हल्का तैरता (float) था, इसलिए उस पर रखा button भी हिलता था और test उसे दबा नहीं पा
  रहा था। Button को cover के नीचे रखा, तो अब button स्थिर है और असली users के लिए भी आसान है।
