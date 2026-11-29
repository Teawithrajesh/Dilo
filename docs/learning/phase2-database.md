# Phase 2, Step 2: असली database का design

## क्या बनाया?
- DILO के असली database का पूरा नक्शा: **15 tables** (communities, members, celebrations, wishes, contributions, notifications, birthdays वगैरह)।
- हर table पर **Row Level Security (RLS)** — यानी database खुद तय करता है कि कौन क्या देख सकता है।
- ज़रूरी काम (join करना, role बदलना, contribution confirm करना) **database functions** से, जो पहले जाँचते हैं कि आप ये कर सकते हो या नहीं।
- **68 security tests**, जो इसी container में एक नकली (throwaway) database पर चलते हैं।

## क्यों बनाया?
- Phase 1 में सब नकली था। असली परिवारों के लिए data सुरक्षित होना सबसे ज़रूरी है।
- अगर app में कोई bug भी हो, तब भी database गलत इंसान को data नहीं देगा।

## कैसे काम करता है?
- **Deny by default:** जब तक साफ़ इजाज़त न हो, सब मना।
- बाहर का कोई (sign-in नहीं) → कुछ नहीं दिखता।
- Community के बाहर का व्यक्ति → उस community की 0 चीज़ें दिखती हैं।
- Member खुद को owner नहीं बना सकता; आख़िरी owner छोड़ नहीं सकता।
- Anonymous contribution में नाम सिर्फ़ देने वाले और organiser को दिखता है।
- जन्मदिन सिर्फ़ अपने को दिखता है, community को तभी जब आप "share" चालू करो।
- DILO Admin सिर्फ़ कुल गिनती देख सकता है, किसी की private बातें नहीं।

## आपने क्या सीखा?
- **RLS** = हर row पर ताला। **Policy** = चाबी का नियम।
- **Migration** = database बदलने की numbered file, जो Git में रहती है।
- असली database में ये तभी लगेगा जब आप approve करोगे।
