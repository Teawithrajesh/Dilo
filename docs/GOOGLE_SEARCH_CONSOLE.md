# DILO को Google में लाना: Google Search Console (founder के लिए)

> **Done 22 Dec 2026:** dilowish.com verified (Domain property, Cloudflare ने TXT record खुद लगाया) और sitemap
> "Success" (6 pages)। Cloudflare DNS का `google-site-verification` TXT record कभी न हटाएँ।

Google Search Console Google का free tool है। इसमें अपनी site जोड़ने से Google जल्दी पढ़ता है, और दिखता है कि कौन से pages
Google में आ गए। यह **आपके अपने Google account** से होता है; Claude इसे आपकी जगह नहीं कर सकता।

## 1. Site जोड़ें (एक बार)
1. Phone के browser (Chrome) में खोलें: `search.google.com/search-console` और अपने Google account से sign in करें।
2. "Add property" → **Domain** चुनें → लिखें `dilowish.com` → Continue।
3. Google एक **TXT record** देगा (`google-site-verification=...` जैसा)।
   - अगर "Cloudflare" वाला button दिखे, उसे दबाएँ: Cloudflare खुद record लगा देगा।
   - नहीं तो: Cloudflare dashboard → dilowish.com → **DNS** → **Add record** → Type `TXT`, Name `@`,
     Content = Google वाला पूरा text → Save।
4. Search Console में वापस आकर **Verify** दबाएँ। (कभी-कभी 5–30 मिनट लगते हैं, फिर से Verify दबाएँ।)

> दूसरा तरीका: "URL prefix" + "HTML tag"। Google एक छोटा code देगा (`content="..."`); वह code Claude को भेजें, Claude उसे
> site में जोड़ देगा। यह code secret नहीं है (page में सबको दिखता है)।

## 2. Sitemap भेजें
Search Console → बाएँ menu → **Sitemaps** → पूरा पता लिखें `https://dilowish.com/sitemap.xml` (Domain property में
सिर्फ़ `sitemap.xml` काफ़ी नहीं) → **Submit**। Status "Success" आना चाहिए।

## 3. ज़रूरी pages के लिए "Request indexing"
ऊपर search box (URL inspection) में एक-एक करके डालें और **Request indexing** दबाएँ:
- `https://dilowish.com/welcome/`
- `https://dilowish.com/invitations/`
- `https://dilowish.com/designs/`
- `https://dilowish.com/nimantran/`

## 4. फिर क्या होगा
- कुछ दिन से कुछ हफ़्ते में pages Google में आने लगेंगे। Check: Google में `site:dilowish.com` लिखकर search करें।
- Logo (favicon) search result में दिखने में और समय लगता है; Google खुद तय करता है।
- Search Console → **Pages** में दिखेगा कितने pages "Indexed" हैं। App और private pages "Excluded by noindex" दिखेंगे:
  यह सही है, वो जानबूझकर छुपाए गए हैं।

## Bing (optional)
`bing.com/webmasters` → "Import from Google Search Console" दबाने से Bing में भी site जुड़ जाती है।
