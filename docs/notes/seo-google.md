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
