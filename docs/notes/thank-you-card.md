# "मैंने दिया" + धन्यवाद card + यादों की दीवार: सीखने का नोट (5 Dec 2026)

## 1. क्या बनाया?
- **"💛 I gave · मैंने दिया"** बटन, जो पुराने "Record a contribution" की जगह आया।
  - अब **रकम (₹) नहीं पूछी जाती**। Founder ने Option A चुना था।
  - देने वाला चुन सकता है कि किस wish के लिए दिया, छोटा message लिख सकता है, और चाहे तो selfie या photo भी लगा सकता है।
- Photo तभी card पर आती है जब देने वाला **"Yes, show my photo on the thank-you card"** पर tick करे (consent)। Tick नहीं, तो card पर नाम का पहला अक्षर आता है। Anonymous देने वाले "A well-wisher" दिखते हैं, बिना photo के।
- **धन्यवाद card** (`/thanks/?wish=…`) अपने-आप बनता है, जब organiser किसी wish को "covered" करता है।
  - बीच में wish वाला व्यक्ति, चारों तरफ़ सिर्फ़ वो लोग जिन्होंने "मैंने दिया" दबाया।
  - साथ में line: "2 अपनों के प्यार से 'Reading glasses' का सपना सच हुआ"।
  - नीचे "Made with DILO"।
- **Privacy:**
  - Card पहले सिर्फ़ wish वाले व्यक्ति को जाता है। उन्होंने celebration नहीं बनाई हो, तो organiser को, उनकी तरफ़ से।
  - बाकी लोग link खोलें तो "This card is private" दिखता है।
- **"सबको धन्यवाद भेजो"** बटन phone के share sheet से card की image WhatsApp पर भेजता है। साथ में "Save card" और "WhatsApp message" भी हैं।
- **हर देने वाले को अलग धन्यवाद:** WhatsApp पर छोटा message जाता है, जिसमें किसी और का नाम या photo नहीं होता।
- **यादों की दीवार** (Profile पर) में हर मिला हुआ card हमेशा रहता है।
- Celebration की progress अब **"X of Y wishes came true · N people gave"** दिखती है। पहले "₹ recorded of goal" दिखता था।
- **Photos छोटी होती हैं:** हर photo phone पर ही 500 KB से कम (करीब 200 KB) कर दी जाती है। अब 25 MB तक की camera photo भी चलती है।

## 2. क्यों बनाया?
- 5 Dec के फ़ैसले (`DILO_decisions.md`): DILO पैसे को नहीं छूता और रकम भी नहीं पूछता।
- लोग "मैंने दिया" क्यों दबाएँगे? ताकि वो **धन्यवाद card पर आएँ**। यही इस feature की असली वजह है।
- Card परिवार की याद बनता है, और WhatsApp पर share होकर DILO को नए लोगों तक पहुँचाता है।

## 3. कैसे काम करता है?
- Card **सहेजा नहीं जाता, हर बार बनता है** (`lib/demo/store.tsx` → `cardFor`): wish covered है, तो उस wish के लिए "I gave" records से देने वालों की list बनती है।
- Image phone पर ही **canvas** से बनती है (`lib/thankCard.ts`, 1080×1350)। कोई server नहीं, कोई upload नहीं।
- Share के लिए `navigator.share({ files })` इस्तेमाल होता है। जिस phone में ये नहीं चलता, वहाँ "Save card" और WhatsApp message का रास्ता है।
- Photo छोटी करना (`lib/image.ts`): photo को canvas पर 1280px तक छोटा करके JPEG quality घटाते जाते हैं, जब तक file 200 KB तक न आ जाए (ज़्यादा से ज़्यादा 500 KB)।
- UPI ID और payment link का block "मैंने दिया" के message पर भी लागू है।

## 4. आपने क्या सीखा?
- Consent को बटन से नहीं, **साफ़ tick** से लेना चाहिए, और बिना tick के भी काम चलना चाहिए (initial वाला रास्ता)।
- "Derived data": card अलग से save करने की जगह records से हर बार बनाओ। इससे data हमेशा सही रहता है।
- Test में `count()` इंतज़ार नहीं करता। पहले page लोड होने का इंतज़ार करो (एक test इसी वजह से fail हुआ था)।

## अभी demo है (असली कब?)
- सारा data phone की memory में है, refresh करने पर reset हो जाता है।
- असली card, बिना profile वाले मेहमान का "मैंने दिया" और public wish link **Phase 2** में आएँगे, असली login और database के बाद।
