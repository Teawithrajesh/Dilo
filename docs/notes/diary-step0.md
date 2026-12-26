# मेरी डायरी · My Diary, Step 0: सीखने का नोट (26 Dec 2026)

## 1. क्या बनाया?
- अभी कोई app code नहीं बना। सिर्फ़ **plan** बना: `docs/DIARY_PLAN.md`।
- Founder के फ़ैसले `DILO_decisions.md` में **T29** के नाम से लिखे।
- खर्च की list (`docs/COSTS.md`) में diary के खर्च जोड़े: AI speech, payment fee, वकील (lawyer), Kalam font।
- 8 अलग-अलग diary covers के sketches बनाए, ताकि founder उनमें से 6 चुन सकें।

## 2. क्यों बनाया?
- Diary एक बड़ा feature है। इसमें handwriting, आवाज़ से लिखना, photos, account और आगे payment, सब आते हैं।
- पहले पूरा plan बनाना ज़रूरी है। Plan से पता चलता है:
  - क्या मुश्किल है;
  - कितना खर्च आएगा;
  - कौन-से फ़ैसले founder को लेने हैं।
- Rule: founder plan approve करें, उसके बाद ही code लिखा जाएगा।

## 3. कैसे काम करेगा? (plan के हिसाब से)
- **Handwriting:**
  - व्यक्ति एक guided page पर अक्षर लिखता है और उसकी एक photo लेता है।
  - Phone खुद हर अक्षर को अलग-अलग काटता है। व्यक्ति हर अक्षर check करता है।
  - फिर बोले गए शब्द उन्हीं अक्षरों से लिखे जाते हैं।
  - Page की photo कभी upload नहीं होती।
- **Quick set:** 130 अक्षर, लगभग 7 मिनट (Hindi + English)। सिर्फ़ Hindi हो तो लगभग 4 मिनट।
  बाकी 114 अक्षर बाद में कभी भी जोड़ सकते हैं।
- **कोई अक्षर नहीं मिला?** तो DILO अंदाज़ा नहीं लगाता।
  - वह पूरा शब्द एक handwriting जैसे font (Kalam) में लिखता है।
  - साथ में बताता है: "3 letters missing"।
- **बोलना:**
  - Free में phone या browser की अपनी speech सुविधा इस्तेमाल होती है।
  - वह न चले, तो बड़ा text box मिलता है, जिसमें keyboard का mic भी चलता है।
- **10 photos का lock:** free account में पूरे DILO में 10 photos होंगी।
  - Database दोनों तरफ़ से गिनता है, और साथ-साथ हुए uploads भी सही गिनता है।
  - किसी की पुरानी photo कभी delete नहीं होगी।
- **Step 1 एक test है (go / no-go):**
  - Founder अपना page लिखकर देखेंगे।
  - अगर लिखावट उनकी जैसी न लगे, तो हम रुकेंगे और दूसरे रास्ते देखेंगे।

## 4. आपने क्या सीखा?
- बड़ा feature हमेशा plan से शुरू होता है। सबसे बड़ा risk (यहाँ handwriting) पहले छोटे test से जाँचते हैं।
- खर्च हमेशा उसी दिन के official दाम से निकालते हैं।
  - आज US$1 = ₹92.9 है, पुराना अंदाज़ा ₹88 था।
  - इसलिए Supabase Pro अब लगभग ₹2,323 महीने का है।
- **₹99 में से DILO के पास क्या बचता है?**
  - 18% GST और payment fee कटते हैं।
  - AI के पूरे 60 मिनट इस्तेमाल हों, तो उनका खर्च भी कटता है।
  - फिर भी लगभग ₹48 से ₹56 बचते हैं।
  - Supabase Pro का खर्च लगभग 41 से 48 monthly members से निकल जाता है।
- Diary बहुत निजी होती है। इसलिए plan में साफ़ लिखा है:
  - "Encrypted" जैसे झूठे वादे नहीं करेंगे;
  - error messages या logs में diary का text नहीं जाएगा;
  - shared phone पर sign out करते ही diary phone से हट जाएगी।
