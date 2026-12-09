# Templates — Step 2 + Invitations page (9 Dec 2026)

## 1. क्या बनाया?
- **`/invitations/`**: एक नया public page है, जिस पर sign-in की ज़रूरत नहीं। इसमें दो दरवाज़े हैं:
  - तैयार design (`/templates/`)
  - मुफ़्त Invitation Studio (`/studio/`)
- Welcome page पर बड़ा "Invitation cards · निमंत्रण कार्ड" button लगाया है।
- **Make it yours**: design खोलें और "अपना बनाएँ" दबाएँ। फिर नाम, तारीख़ और जगह भरें, कार्ड उसी समय बदलता है।

## 2. क्यों बनाया?
पहले Studio और Templates तक पहुँचने के लिए demo में sign-in करके App में जाना पड़ता था। आम लोग वहाँ तक पहुँच नहीं पाते थे।
अब welcome page से सीधे एक tap में पहुँचते हैं, और यह link WhatsApp पर भी भेजा जा सकता है।

## 3. कैसे काम करता है?
- `components/templates/TemplateEditor.tsx` में form का हर field `StaticCard` को नया text देता है (React state)।
- Draft इसी phone के **localStorage** में रहता है। हर भाषा का draft अलग होता है। Server पर कुछ नहीं जाता।
- Phone पर कार्ड **sticky** है, यानी नीचे scroll करके type करते समय भी ऊपर दिखता रहता है।
  - सीख: parent पर `overflow-hidden` हो तो sticky काम नहीं करता। इसलिए `overflow-clip` लगाया।
- "SAMPLE" watermark कार्ड ख़रीदने के बाद ही हटेगा। ख़रीदना अभी बंद है, क्योंकि payment का फ़ैसला (T7) बाकी है।

## 4. आपने क्या सीखा?
- **Sticky + overflow:** `overflow: hidden` sticky को तोड़ देता है, जबकि `clip` नहीं तोड़ता।
- **Accessibility:** button का `aria-label` उसके दिखने वाले text से मेल खाना चाहिए। axe test ने यह गलती पकड़ी।
- **maxLength:** नाम 40 अक्षर तक सीमित है, ताकि कार्ड का design न टूटे।
