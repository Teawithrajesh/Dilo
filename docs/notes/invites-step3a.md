# Step 3a — invite link से असली community में जुड़ना (7 Dec 2026)

## 1. क्या बनाया?
- Owner/moderator **"Create new invite link"** दबाता है → link बनता है → **WhatsApp पर भेजो**।
- जिसे link मिला: वो community का **सिर्फ़ नाम** देखता है, login करता है, एक छोटा note लिखता है ("Priya की भाभी") और **Request to join** दबाता है।
- Owner को notification मिलता है, **नाम और note** दिखता है → Approve / Reject।
- Link कभी भी **"Switch off"** कर सकते हैं।

## 2. क्यों बनाया?
- बिना invite के community में अकेले रहते। अब परिवार को जोड़ सकते हैं, पर **हर व्यक्ति को owner खुद approve करता है**।

## 3. कैसे काम करता है?
- Database link का असली code नहीं रखता, सिर्फ़ उसका **hash** (fingerprint)। इसलिए code सिर्फ़ उसी phone पर दिखता है जिसने बनाया।
- नई migration `0004_invites.sql`: `invite_info` (link से सिर्फ़ नाम), `revoke_invite`, `pending_requests` (approve करने वालों को नाम + note), request के साथ note, रोज़ 20 requests की सीमा।
- Login के बाद व्यक्ति वापस उसी invite पर आता है (`?next=`), और सिर्फ़ DILO के अपने pages पर।

## 4. आपने क्या सीखा?
- **Hash**: एक तरफ़ा ताला — code से hash बनता है, hash से code वापस नहीं बनता।
- **Least privilege**: बाहर वाले को सिर्फ़ उतना ही दिखाओ जितना ज़रूरी है (यहाँ: community का नाम)।
