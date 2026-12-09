# Interactive invitations: अब यही हमारा product है (9 Dec 2026)

## 1. क्या बनाया?
- एक page वाले Static कार्ड (₹299) हटा दिए।
- `/invitations/` पर अब interactive निमंत्रण मिलते हैं। हर निमंत्रण में यह सब है:
  - लिफ़ाफ़ा या पर्दा खोलना
  - मौली खींचकर तारीख़ देखना
  - countdown
  - हर रस्म का कार्ड
  - जगह और रास्ता
  - RSVP
  - music
- 4 नए original design बनाए:
  - Chandni Nikah (मुस्लिम)
  - Phulkari Karaj (सिख)
  - Ivory Vows (ईसाई)
  - Confetti Party (बच्चों का जन्मदिन)
- शादी के designs में समुदाय का filter लगाया।

## 2. क्यों बनाया?
Founder का फ़ैसला (T15): एक page तो कोई भी AI से मुफ़्त बना लेगा, उसके पैसे कोई नहीं देगा। चलने वाला, खुलने वाला निमंत्रण premium है, और वही बिकेगा।

## 3. कैसे काम करता है?
- हर design सिर्फ़ एक **configuration** है (`lib/invite/templates.ts`): रंग, cover का तरीका, धागे के रंग, चिह्न और sample text।
- एक ही renderer (`InvitationRenderer`) सारे design बनाता है। नया design जोड़ना = एक नई entry जोड़ना।
- पुराना `/templates/` link अपने-आप `/invitations/` पर भेज देता है।

## 4. आपने क्या सीखा?
- **Configuration vs code:** design को data बनाकर रखने से नए design जल्दी बनते हैं।
- **Letter-spacing से Hindi/Punjabi टूटती है:** अंग्रेज़ी के लिए दूर-दूर अक्षर अच्छे लगते हैं, पर निकाह जैसे शब्दों में मात्राएँ अलग हो जाती हैं। इसलिए वहाँ spacing हटाई।
