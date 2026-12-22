# DILO को Google search में लाना (22 Dec 2026)

## 1. क्या बनाया?
- dilowish.com के 6 public pages अब Google को "मुझे search में दिखाओ" (index) बोलते हैं:
  `/welcome/`, `/invitations/`, `/studio/`, `/nimantran/`, `/early-access/`, `/privacy/`।
- `robots.txt` और `sitemap.xml` बनाई: Google को पता चलेगा कौन से pages पढ़ने हैं।
- हर public page का अच्छा title, description और "canonical" address (असली पता) है।
- `/welcome/` पर Google के लिए छोटी जानकारी (structured data): नाम DILO Wish, logo, slogan।

## 2. क्यों बनाया?
पहले पूरी site पर "noindex" लगा था (prototype के समय जानबूझकर)। अब founder चाहते हैं कि लोग Google पर "DILO Wish"
या "digital invitation card" ढूँढें तो DILO मिले।

## 3. कैसे काम करता है?
- `lib/seo.ts` में public pages की list है। `publicPage()` हर page का title/description/canonical बनाता है।
- सिर्फ़ live build (`site/`) में `NEXT_PUBLIC_SITE_INDEX=1` होता है (`scripts/build-all.mjs`)। Phone वाला
  `preview/` build Google से पूरी तरह छुपा रहता है (`Disallow: /`)।
- बाकी सारे pages (app, admin, private invitation `/i/`, Studio के drafts, DreamLive) पर "noindex" रहता है,
  ताकि किसी परिवार की निजी जानकारी Google में न आए।
- `tests/seo.spec.ts` build की files पढ़कर यह सब check करता है।

## 4. आपने क्या सीखा?
- **index / noindex:** page के अंदर एक tag, जो Google को बताता है कि इस page को search में दिखाना है या नहीं।
- **robots.txt:** site की पहली file जो Google पढ़ता है। **sitemap.xml:** pages की list।
- **canonical:** एक ही content के कई पते हों तो Google को असली पता बताना।
- Google में आने में समय लगता है (कुछ दिन से कुछ हफ़्ते)। Google Search Console में site जोड़कर sitemap भेजने से
  जल्दी होता है। यह founder को अपने Google account से करना होता है।

## बाद में जोड़ा: लोकप्रिय search शब्द (viral words)
- Google Trends (India, पिछले 12 महीने) से देखा कि लोग सबसे ज़्यादा क्या ढूँढते हैं: "invitation card", "wedding card",
  "invitation card maker"। तेज़ी से बढ़ रहे शब्द: "wedding invitation website" (+250%), "grah pravesh invitation card" (+160%)।
- ये शब्द pages के title और description में डाले। सिर्फ़ वही शब्द जो DILO सच में करता है ("video" और "AI" नहीं)।
- **सीखा:** Google "keywords" tag को नहीं पढ़ता। असली असर title, description और page के शब्दों का होता है।
- Facebook/Instagram के hashtags की list: `docs/SEO_KEYWORDS.md`।

## बाद में जोड़ा: DILO की images Google Images में
- **क्या बनाया?** नया page `/designs/`: सभी 27 invitation designs की असली तस्वीरें, नाम, Hindi नाम और "Preview" button।
- **क्यों?** लोग "wedding card design" जैसी चीज़ें Google Images में ढूँढते हैं। पहले DILO के designs सिर्फ़ code (CSS)
  से बनते थे, कोई image file नहीं थी, इसलिए Google उन्हें दिखा नहीं सकता था।
- **कैसे?** `scripts/design-images.mjs` हर design को browser में खोलकर उसकी तस्वीर (screenshot) लेता है। App के बटन और
  ऊपर का banner छुपा देता है, design नहीं बदलता। हर तस्वीर का "alt text" (जैसे "Royal Heritage: Hindu wedding invitation
  card design by DILO Wish") Google को बताता है कि तस्वीर में क्या है। Sitemap में भी सारी तस्वीरें लिखी हैं।
- **सीखा:** Google तस्वीर देख नहीं सकता, उसका alt text और आसपास के शब्द पढ़ता है। तस्वीरें छोटी रखीं (हर एक 19–53 KB),
  ताकि page जल्दी खुले। किसी ग्राहक की photo या invitation कभी search में नहीं जाती।

## बाद में जोड़ा: Google में logo और index presence
- **Logo (favicon):** Google search result में site के पास जो छोटा logo दिखता है, वह favicon है। अब 48, 96 और 192 px
  के favicon और `/favicon.ico` हैं (Google 48 के गुणज (multiple) वाले square icon चाहता है)।
- **Site का नाम और logo (structured data):** home page (`/` और `/welcome/`) पर Google के लिए लिखा है: नाम "DILO Wish",
  दूसरे नाम "DILO" और "dilowish.com", logo = square app icon (Google ऐसा logo चाहता है जो सफ़ेद background पर भी दिखे;
  हमारे चौड़े logo के अक्षर सफ़ेद हैं, इसलिए square icon लिया)।
- **एक page, एक पता:** `/studio/` और `/invitations/` पर एक ही page है। Google दो copies देखकर दोनों को कमज़ोर कर देता है,
  इसलिए `/studio/` अब Google को बताता है "मेरा असली पता `/invitations/` है" (canonical), और sitemap से हटा।
- **सीखा:** Google में आने का आख़िरी कदम founder के हाथ में है: Google Search Console (`docs/GOOGLE_SEARCH_CONSOLE.md`)।
