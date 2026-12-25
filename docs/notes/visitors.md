# Admin में Visitors: सीखने का नोट (25 Dec 2026)

## 1. क्या बनाया?
- Admin page (Overview) में सबसे ऊपर नया हिस्सा **"Visitors · आने वाले"** जोड़ा। उसमें तीन cards हैं:
  **आज**, **7 दिन** और **30 दिन**।
- हर card में दो बातें दिखती हैं:
  - **Visitors:** कितने अलग phone या computer आए।
  - **Pages opened:** कुल कितने pages खुले।
- नई migration **0021**: दो छोटी tables (`site_views`, `site_visitors`) और दो functions (`record_visit`, `admin_visitors`)।
  Founder की approval के बाद 25 Dec को live Supabase में लगी।

## 2. क्यों बनाया?
- Founder जानना चाहते थे कि dilowish.com कितने लोग खोल रहे हैं (फ़ैसला T28)।
- Cloudflare पहले से गिनता है, पर उसके numbers DILO admin में लाने के लिए secret API key और server code चाहिए।
  इसलिए DILO का अपना counter बनाया, खर्च ₹0।

## 3. कैसे काम करता है?
- **हर page खुलने पर:** website database को एक छोटा संदेश भेजती है: "एक page खुला"। इससे page views गिने जाते हैं।
- **दिन का पहला page:** browser अपने अंदर सिर्फ़ एक तारीख रखता है: "आखिरी बार कब आया"।
  - अगर आज पहली बार आया, तो संदेश के साथ बस इतना जाता है: "पिछली बार N दिन पहले आया था"।
  - Database को कभी नाम, IP, cookie या phone की पहचान नहीं मिलती।
- **एक व्यक्ति, एक गिनती:** "N दिन पहले" वाली जानकारी से database हिसाब लगाता है कि हफ़्ते या महीने में कोई पहली बार आया या नहीं।
  इसलिए जो व्यक्ति हफ़्ते में 3 दिन आया, वह उस हफ़्ते **1 visitor** गिना जाता है, 3 नहीं।
- **Admin की visits नहीं गिनतीं:**
  - Sign in करके आएँ, तो database खुद जाँचता है कि आप admin हैं, और गिनती नहीं करता।
  - Admin page एक बार खोलने के बाद आपका phone हमेशा के लिए गिनती से बाहर हो जाता है, sign out होने पर भी।
- **Robots नहीं गिने जाते:** Google जैसे bots और automated browsers को website खुद छोड़ देती है।
- **गड़बड़ी से सुरक्षा:**
  - कोई गलत तरीके से गिनती बढ़ाए, तो table फिर भी नहीं बढ़ती (दिन में ज़्यादा से ज़्यादा 32 rows)।
  - एक दिन की गिनती 10 लाख पर रुक जाती है।
- सिर्फ़ live site गिनती करती है। Phone build (demo) कुछ नहीं भेजता।

## 4. आपने क्या सीखा?
- **Analytics बिना पहचान के:** पूरी पहचान रखे बिना भी "अलग लोग" गिने जा सकते हैं।
  यहाँ एक ही छोटी बात काफ़ी है: "पिछली visit कितने दिन पहले थी"।
- **Visitors बनाम page views:** एक व्यक्ति 10 pages खोले, तो 1 visitor और 10 page views।
- **Security server पर:** "admin को मत गिनो" वाली असली जाँच database में है। Browser वाली जाँच सिर्फ़ अतिरिक्त है।
- **Test में robot:** Playwright का browser खुद को automated बताता है (`navigator.webdriver`)।
  इसलिए tests में उसे "इंसान" बनाकर जाँचा, और एक अलग test में देखा कि robot सच में नहीं गिना जाता।

## Tests (25 Dec 2026, सच में चलाए)
- `npm run test:db` (local Postgres, असली database नहीं): 0021 के 17 tests pass, और पुराने सब भी।
- `tests/visitors.spec.ts`: 6 tests, phone और desktop दोनों पर pass, दो बार चलाकर भी।
  - पहली visit, उसी दिन के बाकी pages, site के अंदर एक page से दूसरे पर जाना, 3 दिन बाद लौटना, बहुत पुरानी visit।
  - Robot नहीं गिना जाता।
  - Sign in होने पर sign-in साथ जाता है, ताकि database admin को छोड़ सके।
  - Admin को तीनों cards दिखते हैं (1,234 जैसे numbers)। 360px पर कुछ बाहर नहीं जाता।
    उसके बाद उस phone की गिनती बंद रहती है, sign out के बाद भी।
  - Migration लगने से पहले admin page साफ़ बताता है "not set up yet", बाकी सब चलता है।
  - Phone build कुछ नहीं भेजता।

## आगे
- ✅ Migration 0021 live में लगी। अब: PR #120 merge → live check।
