# असली accounts — Step 1: database की तैयारी और backup — सीखने का नोट

## 1. क्या बनाया?
- Database का नक्शा (`supabase/migrations/0002_core_schema.sql`) 5 Dec के फ़ैसलों के हिसाब से ठीक किया:
  "मैंने दिया" में **कोई amount नहीं**; thank-you card के लिए photo सिर्फ़ tick करने पर; card सिर्फ़ wish वाले व्यक्ति को;
  surprise उस व्यक्ति से छिपा रहता है; UPI ID / account number वाले messages रुकते हैं; रोज़ की limits (spam से बचाव)।
- Backup का तरीका: GitHub में एक बटन ("DB backup" → Run workflow) जो password वाली .7z file बनाता है।
- `docs/backup-checklist.md` — एक बार की तैयारी, हर हफ़्ते का काम, phone पर file कैसे खोलें।

## 2. क्यों बनाया?
- असली लोगों का data आने से पहले नियम database में ही पक्के होने चाहिए — app में कोई चालाकी करे तब भी नियम न टूटें।
- Supabase Free plan में download करने वाला backup नहीं मिलता, इसलिए अपना backup ज़रूरी है।

## 3. कैसे काम करता है?
- **RLS (Row Level Security):** हर table पर ताला। Database खुद देखता है कि पूछने वाला कौन है — आप सिर्फ़ अपनी community देख सकते हैं।
- ज़रूरी काम (wish पूरा करना, "मैंने दिया", surprise खोलना) **functions** से होते हैं, जो पहले जाँचते हैं कि आपको इजाज़त है या नहीं।
- **Tests:** एक नक़ली (local) database पर 112 जाँचें चलती हैं — जैसे "बाहर का आदमी कुछ नहीं देख सकता",
  "surprise वाले को कुछ पता नहीं चलता", "UPI ID रुकती है"। असली database को tests कभी नहीं छूते।
- **Backup:** GitHub का computer database की copy (pg_dump) बनाता है, आपके password से lock करता है, 3 दिन download के लिए रखता है।

## 4. आपने क्या सीखा?
- Migration = database में बदलाव की लिखी हुई recipe। पहले local पर test, फिर आपकी "हाँ", तब असली पर।
- Secrets (passwords) GitHub Secrets में रहते हैं — code या chat में कभी नहीं।
- Backup तभी काम का है जब वो दो जगह हो और कभी-कभी खोलकर जाँचा जाए।
