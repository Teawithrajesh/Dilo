# DreamLive step 7b — सीखने का नोट (22 Dec 2026)

## 1. क्या बनाया?
**Android app अब आपके DILO account से अपनी तस्वीरें खुद लाता है।** अब हर बार `.zip` pack बनाकर app में खोलना ज़रूरी नहीं।
- Website पर (sign in, ☁️ Backup & sync चालू): **"📱 Connect the app"** दबाएँ → **"Open in DreamLive app"** दबाएँ।
- App पूछता है "Connect to your DILO account?" → **Connect** दबाएँ। तस्वीरें आ जाती हैं।
- इसके बाद app नई तस्वीरें लाता है: (1) app खोलने पर, (2) "Sync now" दबाने पर, (3) दिन में एक बार, सिर्फ़ Wi-Fi पर।
- Website पर किसी wallpaper सपने को बदलें → वहाँ sync होते ही app के लिए नई तस्वीरें तैयार।
- ज़्यादा से ज़्यादा **5 सपने** app में जाते हैं (आपका फ़ैसला)। `.zip` pack वाला पुराना तरीका भी चलता रहेगा।

## 2. क्यों बनाया?
Pack वाला तरीका हर बदलाव पर हाथ से करना पड़ता था। अब सपना बदला, तो app में भी बदल जाता है।
आपके तीन फ़ैसले (22 Dec): link से जोड़ना (app में password नहीं), 5 सपने, खोलने पर + रोज़ एक बार Wi-Fi पर sync।

## 3. कैसे काम करता है?
- **Website तस्वीरें बनाती है**, बिल्कुल pack की तरह (countdown के बिना; "days to go" app खुद लिखता है)।
  Notes, amount, "why" और personal photo कभी तस्वीरों में नहीं जाते।
- तस्वीरें एक **नए private folder** (`dreamlive-wall`) में जाती हैं। हर तस्वीर का नाम उसकी सामग्री से बनता है
  (जैसे `dr_goa001_2a2e7650f6-lock.jpg`)। तस्वीर नहीं बदली, तो नाम भी वही → app उसे दोबारा download नहीं करता।
- **Link = चाबी:** app को एक "signed link" मिलता है, जो सिर्फ़ आपकी wallpaper तस्वीरों की list खोलता है।
  हर sync पर website नया link भी भेजती है, ताकि link पुराना न हो। **"Disconnect the app"** दबाने पर folder मिट जाता है →
  पुराना link किसी काम का नहीं।
- **App हर चीज़ जाँचता है:** link सिर्फ़ DILO के अपने storage का हो (https), तस्वीरें उसी folder की हों, असली JPEG हों,
  300 KB से छोटी हों। कुछ भी गड़बड़ → कुछ नहीं बदलता।
- **Last-known-good:** internet नहीं है या DILO ने जवाब नहीं दिया → app पुरानी सही तस्वीरें ही चलाता रहता है।
- **Database की सुरक्षा (migration 0019):** हर व्यक्ति सिर्फ़ अपना folder देख/बदल सकता है, सिर्फ़ तय नाम,
  हर file ≤ 300 KB, एक व्यक्ति की ज़्यादा से ज़्यादा 24 files (≈ 7 MB)। **अभी live database पर नहीं लगा, आपकी मंज़ूरी चाहिए।**
- App में पहली बार **Internet permission** है। App सिर्फ़ connect करने के बाद online जाता है, और कुछ भी भेजता नहीं।

## 4. आपने क्या सीखा?
- **Signed link:** एक ऐसा link जिसमें चाबी (token) होती है। Password के बिना एक तय file खुलती है। File मिटाओ → link बेकार।
- **Content hash:** file की सामग्री से बना छोटा नाम। सामग्री बदली → नाम बदला। इससे पता चलता है कि क्या download करना है।
- **Last-known-good:** नया data पूरा और सही होने पर ही पुराने की जगह लेता है। आधा-अधूरा data कभी नहीं।
- **Battery का ध्यान:** app बार-बार check नहीं करता (polling नहीं)। Android का JobScheduler दिन में एक बार, Wi-Fi पर।

## अभी बाकी (honest)
- Migration 0019 live database पर लगाना (आपकी मंज़ूरी के बाद)। उससे पहले live site पर "Connect the app" error देगा।
- असली phone पर अभी test नहीं हुआ: CI में emulator tests हैं, असली phone की report आप भेजेंगे।
