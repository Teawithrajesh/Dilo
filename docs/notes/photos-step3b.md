# Step 3b — Photos in private Supabase Storage (7 Dec 2026)

## 1. क्या बनाया?
Live app (असली account) पर अब photos Supabase Storage में save होती हैं:
- Profile photo, "I gave" वाली selfie (सिर्फ tick करने पर), community cover/photo, celebration photo/invitation card।
- Bucket `photos` **private** है। कोई भी photo बिना permission के नहीं खुलती।
- Thank-you card पर देने वालों की photos अब database से आती हैं।

## 2. क्यों बनाया?
अब तक photo सिर्फ उसी phone पर दिखती थी। Family के बाकी लोग उसे नहीं देख पाते थे।
Founder का नियम: photo ≤ 200 KB (7 Dec को 500 KB से घटाया), और privacy पहले।

## 3. कैसे काम करता है?
- Phone पर photo पहले छोटी होती है (≈ 150 KB, max 200 KB)। फिर upload होती है।
- Folder से permission तय होती है:
  - `<मेरा id>/…` → सिर्फ मैं डाल सकता हूँ। मेरी communities के लोग देख सकते हैं।
  - `c/<community id>/…` → owner/admin डाल सकते हैं। Members देख सकते हैं।
  - `e/<celebration id>/…` → organisers डाल सकते हैं। जो celebration देख सकता है, वही photo देख सकता है (surprise छुपा रहता है)।
- Database function `photo_access` यह सब check करता है। Storage के rules (RLS policies) इसी को बुलाते हैं।
- Photo खोलने के लिए **signed link** बनता है, जो 1 घंटे में expire हो जाता है।
- Photo बदलने पर पुरानी file delete होती है। Save fail हो तो नई file भी हटा दी जाती है।
- अगर save नहीं हुआ, तो app error दिखाता है। Photo सिर्फ अपने phone पर दिखे, ऐसा अब नहीं होता।

## 4. आपने क्या सीखा?
- **Private bucket + signed URL** = photo का link भी सिर्फ थोड़ी देर काम करता है।
- **Folder-based permission**: path का पहला हिस्सा बताता है कि photo किसकी है।
- **Check constraint**: database खुद रोकता है कि कोई दूसरे के folder का path अपने नाम पर save करे।
- Canvas (thank-you card image) के लिए दूसरी site की photo `crossOrigin = "anonymous"` से load करनी पड़ती है।

## बाकी काम
- Migration `0005_photos.sql` live पर लगाना (पहले नया backup, फिर founder का "हाँ")।
