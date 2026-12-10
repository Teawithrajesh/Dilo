# Live Admin dashboard (10 Dec 2026)

## क्या बनाया?
dilowish.com पर `/admin/` अब असली admin account से चलता है। इसमें पाँच tabs हैं:
- **Overview:** कुल accounts, communities, invitations और replies। साथ में शहर के हिसाब से गिनती।
- **Invitations:** किसने बनाया, कौन-सा design है, published है या नहीं। यहीं से package (Basic / Premium / Luxury) बदल सकते हैं।
- **Feedback**
- **Early access**
- **Survey**

Home page पर admin को "Admin dashboard" card दिखता है।

## क्यों बनाया?
Founder admin बन गए थे, पर `/admin/` page सिर्फ़ demo वाले "DILO Admin" के लिए बना था। इसलिए live site पर "admin only" दिखता था।

## कैसे काम करता है?
- Migration 0009 नए database functions बनाती है, जैसे `admin_feedback()`।
- हर function पहले server पर check करता है कि पूछने वाला `platform_admins` में है या नहीं। नहीं है, तो "Not allowed." लौटाता है।
- Functions सिर्फ़ पढ़ते हैं। कुछ भी delete या edit नहीं करते।
- Tables (feedback, early access, survey) बाकी सबके लिए पहले की तरह बंद रहती हैं।
- Screen कभी tables को सीधे नहीं पढ़ती, हमेशा इन्हीं functions के रास्ते पढ़ती है। Test इस बात को भी check करता है।

## आपने क्या सीखा?
Admin होने का check **server पर** होना चाहिए, सिर्फ़ screen पर नहीं। Screen पर लगा ताला कोई भी हटा सकता है, लेकिन database का check नहीं हटा सकता।
