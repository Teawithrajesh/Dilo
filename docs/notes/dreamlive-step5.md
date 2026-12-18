# DreamLive step 5 — सीखने का नोट (18 Dec 2026)

## 1. क्या बनाया?
- Website पर **📱 Android app pack** — आपके सपनों की wallpaper pictures एक `.zip` में।
- नया **Android app "DreamLive"** (Kotlin): live wallpaper जो lock screen पर lock picture, unlock के बाद home
  picture दिखाता है, और हर दिन "N DAYS TO GO" ख़ुद लिखता है।
- Screen on होने पर अगला सपना — interval (हर बार / 5 / 10 / 15 / 30 / 60 मिनट / सिर्फ़ tap पर), क्रम या random।
- GitHub Actions हर बार **test APK** बनाता है — मुफ़्त।

## 2. क्यों बनाया?
Website ख़ुद wallpaper नहीं लगा सकती। Android में live wallpaper app ही यह कर सकता है। Plan का step 5।

## 3. कैसे काम करता है?
- Website picture बनाती है पर **countdown नहीं लिखती**; `manifest.json` में लिखती है कि countdown कहाँ,
  किस font और रंग में लिखना है। App रोज़ आज की गिनती उसी जगह लिखता है — इसलिए pack रोज़ बनाना नहीं पड़ता।
- App में **कोई permission नहीं, internet नहीं**। सिर्फ़ आप जो zip चुनें वही पढ़ता है।
- Zip की जाँच: सिर्फ़ `manifest.json` और `img/…jpg` नाम, size सीमा, असली JPEG, "../" जैसे ख़तरनाक path मना।
  गलत zip पर पुराना pack बना रहता है।
- `android/core` = साधा Kotlin (phone के बिना test होता है)। `android/app` = Android वाला हिस्सा।
- एक test website का बनाया **असली pack** Kotlin से पढ़ता है — दोनों हमेशा मेल में रहें।

## 4. आपने क्या सीखा?
- **Live wallpaper** = एक service जो screen पर ख़ुद drawing करती है।
- **CI build**: phone compile नहीं करता; GitHub का computer APK बनाता है, आप Artifacts से download करते हैं।
- **Manifest**: data के साथ "कैसे दिखाना है" की छोटी सी पर्ची।
- Test APK ≠ Play Store app। Play Store (US$25 एक बार) बाद में, आपकी मंज़ूरी से।
