# Shaadi Express — सीखने का नोट (17 Dec 2026)

## 1. क्या बनाया?
शादी का नया design **"Shaadi Express"**: invitation एक train यात्रा की तरह खुलता है।
- Cover: station board पर अक्षर एक-एक करके पलटते हैं (RIYA & ARJUN), नीचे लंबा ticket।
- "Board the train" दबाने पर ticket में छेद (punch) होता है और ticket आगे निकल जाता है।
- Pages: ticket (PNR, Coach LOVE, Berth SOULMATE) → हर function एक station (हल्दी जंक्शन, मेहंदी नगर … रिसेप्शन टर्मिनल) → पूरा route → venue → परिवार → "Confirm your berth" (RSVP)।
- RSVP सच में save होने पर ही **CNF** stamp लगता है।

## 2. क्यों बनाया?
Founder के कहने पर plan (`docs/INVITE_CONCEPTS_PLAN.md`) का पहला concept। Train हर भारतीय से जुड़ी है, इसलिए यह passport से भी ज़्यादा "अपना" लगता है।

## 3. कैसे काम करता है?
- **Step 0 — साझा हिस्सा (`components/invite/book/`)**: पन्ने पलटना (swipe, तीर, dots), music, RSVP form और footer अब एक जगह हैं। Passport और Express दोनों इन्हें इस्तेमाल करते हैं। आगे कोई सुधार एक जगह होगा।
- `lib/invite/express.ts`: पन्नों की list, station के नाम (हिंदी सिर्फ़ उन शब्दों के लिए जिनकी spelling पक्की है), PNR, ticket का PNG।
- `components/invite/express/`: design और CSS। सारी art CSS/SVG है, कोई image file नहीं।
- `InvitationRenderer` template के `cover` से तय करता है कौन सा renderer चलेगा (passport / train / classic)।

## 4. आपने क्या सीखा?
- **Refactor (साझा code निकालना)** से पहले और बाद में वही tests चलाकर पक्का करते हैं कि पुराना design नहीं बदला (passport 18/18)।
- **Word wrap**: board पर अक्षर अलग-अलग थे, इसलिए "JUNCTION" बीच से टूट रहा था। हर शब्द को एक `nowrap` डिब्बे में रखने से ठीक हुआ।
- **ईमानदारी**: ticket पर साफ़ लिखा है "not a railway ticket", और किसी असली railway का नाम/logo नहीं।
