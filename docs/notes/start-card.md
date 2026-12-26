# Welcome page पर sign-up / sign-in card (26 Dec 2026)

## 1. क्या बनाया?
dilowish.com खोलते ही, बड़े heading के ठीक नीचे, एक सुनहरा **"शुरू करें · Get started"** card है:
- दो tab हैं: **"नया account · Sign up"** (यह पहले से चुना रहता है) और **"Sign in · अंदर आएँ"**।
- Form यहीं भरते हैं: नाम, email, password। अलग page पर जाने की ज़रूरत नहीं।
- नया account: email पर code आता है, वो भी इसी card में डालते हैं। फिर छोटा tour, फिर Home।
- ऊपर header वाला **"Sign in"** बटन सीधे इसी card के Sign in tab पर ले आता है।
- जो पहले से अंदर है, उसे form की जगह **"मेरा DILO खोलें"** बटन दिखता है।
- Card के नीचे link है: "बिना account पहले देखना है? निमंत्रण कार्ड देखें →"।
- नया section **"DILO में आप क्या कर सकते हैं?"**: वही 4 बड़ी चीज़ें जो login के बाद Home पर मिलती हैं।

Phone वाली copy (preview) में असली account नहीं बनते। वहाँ card साफ़ लिखता है कि यह demo है, और "Demo देखें" बटन देता है।
कोई नकली form नहीं है।

## 2. क्यों बनाया?
Founder: "साइन अप का भी बहुत साइड में है… ताकि बंदा जैसे ही डिलोविश डॉट कॉम खोले उसको क्या करना।"
पहले sign-up और sign-in अलग pages पर थे, और header में एक छोटा सा बटन था। अब दोनों एक ही जगह हैं, जहाँ नज़र सबसे पहले जाती है।

## 3. कैसे काम करता है?
- Login का सारा code अब एक component में है: `components/auth/LoginFlow.tsx`।
  - `/login/` page वही component पूरे page की तरह दिखाता है। Email वाले links अब भी वहीं जाते हैं।
  - Welcome page वही component **card** की तरह दिखाता है (`embedded`)।
  - Code एक ही है, इसलिए दोनों जगह एक जैसी जाँच है: password के नियम, robot check, email verify।
- **Robot check (Cloudflare Turnstile)** card में तभी load होता है जब कोई form भरना शुरू करे।
  ज़्यादातर लोग page सिर्फ़ पढ़ते हैं, तो उनके लिए Cloudflare से कुछ load नहीं होता। Page जल्दी खुलता है और privacy भी बेहतर रहती है।
- Header का "Sign in" `#signin` पर जाता है, और card उसी से Sign in tab चुन लेता है।

## 4. आपने क्या सीखा?
- **एक code, दो रूप**: login का code copy नहीं किया। एक component के दो रूप बनाए, तो गलती ठीक करनी हो तो एक ही जगह करनी पड़ेगी।
- **जो काम नहीं कर सकता, वो दिखाओ मत**: phone वाली copy में form दिखाते तो वो काम नहीं करता। वहाँ साफ़ "demo" लिखा है।
- **चीज़ें ज़रूरत पर load करो**: robot check तभी load होता है जब उसकी ज़रूरत हो।
- Password वाला "Show" बटन 40 px का था, अब 44 px का है, ताकि उँगली से आसानी से दबे।
