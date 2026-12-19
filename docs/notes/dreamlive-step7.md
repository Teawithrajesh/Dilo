# DreamLive step 7a — सीखने का नोट (19 Dec 2026)

## 1. क्या बनाया?
**☁️ Backup & sync** — dilowish.com पर sign in करके "Turn on backup" दबाएँ, तो आपके सपने (photos के साथ) आपके
DILO account में private तरीके से save होते हैं। दूसरे phone पर sign in करके backup चालू करें → वही सपने वहाँ भी।

## 2. क्यों बनाया?
अभी सपने सिर्फ़ एक phone में थे। Phone खो जाए या बदल जाए तो सब चला जाता। Backup से सपने सुरक्षित रहते हैं।

## 3. कैसे काम करता है?
- **Opt-in**: आप ख़ुद चालू करें, तभी कुछ भेजा जाता है। बिना account वाला तरीका पहले जैसा चलता रहेगा।
- Database में हर सपने की एक private line (`dl_dreams`), photos एक private folder में (`dreamlive-media`)।
  सिर्फ़ आप पढ़ सकते हैं। सीधे लिखना मना; हर बदलाव एक जाँचने वाले function से होता है।
- **नया जीतता है**: हर सपने का version और आख़िरी बदलाव का समय। पुरानी copy नई को कभी नहीं मिटा सकती।
- **Delete**: एक phone पर delete → backup में "मिटा हुआ" निशान → दूसरे phone से भी हट जाता है।
- **Delete my backup**: account से सब हटाता है; phone के सपने बचे रहते हैं।

## 4. आपने क्या सीखा?
- **Sync** = दो जगह के data को मिलाना; झगड़ा हो तो साफ़ नियम ("नया जीतता है")।
- **Tombstone** = delete का निशान, ताकि बाकी devices को भी पता चले।
- **Migration** = database में नई table बनाना। Live database पर आपकी मंज़ूरी के बाद ही।
