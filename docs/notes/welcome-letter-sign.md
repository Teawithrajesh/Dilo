# Welcome letter: नाम Rajesh Kumar और sign (26 Dec 2026)

## क्या बनाया?
- Welcome letter में अब "राज" की जगह **Rajesh Kumar / राजेश कुमार** लिखा है।
  - "I'm Rajesh Kumar, and I started DILO…" और "मैं राजेश कुमार हूँ…"।
  - यही नाम Alerts वाले संदेश में और welcome email में भी है।
- आख़िर में **professional sign-off**:
  1. "With warmth," / "ढेर सारी शुभकामनाओं के साथ,"
  2. **Rajesh Kumar**, हाथ की लिखावट जैसे font (Great Vibes) में, नीली स्याही के रंग में।
  3. नीचे छपा हुआ नाम: Rajesh Kumar / राजेश कुमार
  4. "Founder, DILO · dilowish.com"

## क्यों बनाया?
- आपने कहा था कि नाम बदलो और sign लगाओ, या बताओ कि professional welcome letter कैसा होता है।

## दूसरा बदलाव (उसी दिन): letter और professional
- आपने कहा: letter professional बनाओ, अब तक का सारा काम short में बताओ, और sign छोटा करो।
- अब letter में दो नए हिस्से हैं:
  - **"DILO पर आप क्या कर सकते हैं":** परिवार और जश्न, निमंत्रण कार्ड, Business निमंत्रण, सपनों का Wallpaper,
    मेरी डायरी और रोज़ के लिए। हर एक पर एक लाइन।
  - **"हमारे वादे":** private groups, पैसे को हाथ नहीं लगाते, और आपकी जानकारी न बेचते हैं, न ads के लिए
    इस्तेमाल करते हैं। (यह वही बात है जो privacy page पर लिखी है।)
- फिर आपने कहा "short में लिखो, एक page में आना चाहिए"। अब पूरा letter लगभग 150 शब्दों का है और एक page में आता है।
  हर काम पर बस एक लाइन। Sign अब छोटा है (पहले से लगभग आधा)।
- Test यह भी जाँचता है कि letter 170 शब्दों से लंबा न हो।
- **नियम:** letter में सिर्फ़ वही काम लिखा है जो बन चुका है। नया काम बने, तो `lib/welcomeLetter.ts` में एक लाइन जोड़ें।

## एक professional welcome letter में क्या होता है?
1. **Letterhead:** logo और tagline। हमारे letter में DILO logo और "Together, We Make Dreams Come True" है।
2. **Subject:** "Welcome to DILO, Neha"।
3. **नाम लेकर greeting:** "Hi Neha," / "नमस्ते Neha जी,"।
4. **धन्यवाद और आप कौन हैं:** एक लाइन में।
5. **क्यों बनाया:** एक छोटी सच्ची कहानी (अलमारी में पड़े तोहफ़े)।
6. **3 ज़रूरी बातें:** privacy, पैसे को हाथ नहीं लगाते, चुपचाप देने की सुविधा।
7. **आज का एक काम:** एक साफ़ अगला कदम।
8. **संपर्क:** feedback कहाँ भेजें।
9. **Sign-off:** विदाई के शब्द, sign, छपा नाम, पद और website।
हमारा letter अब इन सब बातों पर पूरा उतरता है।

## असली sign क्यों नहीं लगाया?
- dilowish.com और GitHub repo दोनों **public** हैं। वहाँ लगी तस्वीर कोई भी download कर सकता है।
- आपका असली sign (जो bank, cheque या कागज़ों पर करते हैं) internet पर हो, तो कोई उसकी नकल कर सकता है।
- बड़ी companies के founders भी website पर अक्सर font वाला sign या अलग "autograph" लगाते हैं।

## अगर फिर भी हाथ का sign चाहिए
- **Bank वाला sign नहीं**, उससे अलग एक "public autograph" बनाइए, जैसे सिर्फ़ "Rajesh Kumar" थोड़ा अलग अंदाज़ में।
- सफ़ेद कागज़ पर काले या नीले pen से, बड़ा करके sign करें।
- अच्छी रोशनी में, सीधे ऊपर से photo लें। छाया न आए।
- Photo chat में भेजें और साफ़ लिखें कि यह public autograph है। मैं उसे साफ़ background वाली तस्वीर बनाकर letter में लगा दूँगा।

## आपने क्या सीखा?
- Website पर जो भी डालें, वह सबके लिए खुला है। इसलिए निजी चीज़ें (असली sign, पहचान पत्र, bank details) वहाँ नहीं डालते।
- एक ही जगह (`lib/welcomeLetter.ts`) बदलने से app का letter और email दोनों एक साथ बदल जाते हैं।
