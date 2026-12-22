# Business Invitation Studio: सीखने का नोट (Step 1 और Step 2, 22 Dec 2026)

## 1. क्या बनाया?
- नया page **`/invitations/business/`**। यह Invitation Studio के अंदर है ("Business invitations · New" card से खुलता है)। अलग वेबसाइट नहीं है।
- **14 categories:** Network Marketing, Business Opportunity, Corporate, Seminar, Leadership, Training, Product Launch, Presentation, Networking, Hotel/Resort, Grand Opening, Private Gathering, Workshop/Conference, Custom।
  - Category चुनने पर sample शब्द बदलते हैं, और उस event के लिए सबसे अच्छे designs पहले दिखते हैं।
- **5 असली editable designs.** पाँचों का layout अलग है, सिर्फ़ रंग अलग नहीं:
  - **Signature Rose:** arch वाली venue photo, infinity watermark, बीच में सब।
  - **Infinity Night:** violet glass cards, ऊपर चौड़ी photo।
  - **Royal Black Edition:** काला + gold frame, सब कुछ बीच में, ऊँचे capital अक्षर।
  - **Himalayan Luxe:** पहाड़ों वाला नीचे का हिस्सा, बाईं तरफ़ label-value की list।
  - **Leadership Signature:** ऊपर गहरा band, speaker और chief guest के बड़े side cards।
- **पूरा editor** (`/invitations/business/edit/?id=…`):
  - Form के हिस्से: Guest, Event, Venue, Speaker & chief guest, Organizer, More details। हर field optional है।
  - **खाली field card से गायब हो जाता है**, और design अपने-आप जगह बाँट लेता है।
  - **Card पर कहीं भी tap करें:** वही field खुल जाता है। Pro mode में उसी text का style भी बदल सकते हैं।
  - **4 photo slots:** venue, speaker, chief guest, extra (और logo)। हर slot में add, replace, crop & position, remove।
  - **Simple / Pro mode.** Pro में background, decoration, spacing, labels की भाषा (English/हिंदी/दोनों), QR, और हर text का font, size, weight, alignment, colour।
  - Undo ↶, redo ↷, "Reset to the original design"।
  - Design बदलें, तो आपके शब्द और photos वैसे ही रहते हैं।
  - Portrait 4:5 (1080×1350) और landscape 5:4 (1350×1080)।
- **Preview:** portrait, landscape, "On a phone" (chat जैसा frame), और full size।
- **Download & share:**
  - PNG (2160×2700), JPG (1620×2025), और एक page का PDF (PDF में map QR पर tap करने से link खुलता है)।
  - "Share on WhatsApp" phone का share menu खोलता है।
  - DILO साफ़ लिखता है: **"DILO can't see whether the message was sent"**। हम कभी "delivered" नहीं कहते।
- **My business invitations:** list, छोटी picture, Edit, Duplicate, Delete (पहले पूछता है)।

## 2. क्यों बनाया?
- Founder का master prompt: सिर्फ़ 5 सुंदर तस्वीरें नहीं, **5 असली editable templates और पूरा working editor** चाहिए। मौजूदा DILO के अंदर, कुछ तोड़े बिना।
- Founder के जवाब:
  - 3 steps में बनाना।
  - Live site पर account ज़रूरी, phone build पर demo।
  - 4:5 size।
- यह **T26** में लिखा है (`DILO_decisions.md`)। Business invitations के लिए एक page वाले card ठीक हैं (T15 यहाँ लागू नहीं)।

## 3. कैसे काम करता है?
- **एक ही drawing engine** (`lib/biz/render.ts`, `paint.ts`, `blocks.ts`, `designs.ts`) से screen का preview भी बनता है और हर download भी। इसलिए जो दिखता है, वही download होता है। Test इसे pixel मिलाकर जाँचता है।
- **Auto-fit:**
  - पहले engine "नाप" लेता है (कुछ draw नहीं करता)।
  - सब न समाए, तो text और जगह थोड़ा-थोड़ा छोटा करता है (10 steps)।
  - फिर भी न समाए, तो पहले extra photo, फिर QR छुपाता है, और editor में बताता है।
- **Photos phone पर ही छोटी होती हैं** (`lib/biz/photo.ts`):
  - Slot के frame जितनी (venue 1200×675, speaker/chief 600×600, extra 1200×900)। कभी बड़ी नहीं की जाती।
  - WebP (नहीं चले तो JPEG), quality 75–82%, **200 KB से कम**।
  - Canvas से दोबारा बनती है, इसलिए EXIF (location वगैरह) हट जाती है।
  - Photo का fingerprint (SHA-256) उसकी id है। वही photo दो बार लगाओ, तो एक ही बार save होती है।
  - Editor में दिखता है: "4.2 MB → 168 KB · 96% smaller"।
- **कहाँ save होता है:**
  - Draft इसी phone के localStorage में (`dilo-biz:<account>`, max 20)।
  - Photos IndexedDB में।
  - Live site पर हर account के drafts अलग key में रहते हैं।
  - Account में save (हर phone पर खुले) step 3 में आएगा (migration 0020, founder की अलग approval के बाद)।
- **पैसे की सुरक्षा:** किसी भी field में UPI ID, bank account या payment link हो, तो download और share बंद हो जाते हैं, और साफ़ message आता है।

## 4. आपने क्या सीखा?
- **"Template" का मतलब तस्वीर नहीं, नियम है:** कौन-सी चीज़ कहाँ जाएगी, खाली हो तो क्या होगा, ज़्यादा हो तो क्या होगा।
- **Measure, फिर draw:** पहले नापो, फिर बनाओ। इससे card कभी बाहर नहीं फैलता।
- **Hindi अक्षरों में letter-spacing नहीं लगाते।** मात्राएँ टूट जाती हैं, इसलिए engine Devanagari में spacing बंद कर देता है।
- **ईमानदार शब्द:** share menu खुलना और message पहुँचना अलग बातें हैं। हम वही कहते हैं जो सच में पता है।

## Tests (22 Dec 2026, सच में चलाए)
- `tests/biz-studio.spec.ts`: 27 passed (phone + desktop), 5 skipped (जो desktop पर same हैं)। इनमें शामिल हैं:
  - 5 designs × 2 sizes × बहुत लंबा text: कुछ बाहर नहीं।
  - 2 / 5 / 10 MB photos → 200 KB से कम।
  - Undo/redo, crop।
  - PNG/JPG/PDF का size।
  - Preview = download (pixel मिलान)।
  - Share का honest message।
  - Payment guard।
  - 360px phone।
  - Live site sign-in।
- असली Android phone पर नहीं चलाया (Playwright phone जैसा बनकर चलाता है)। WhatsApp में सच में भेजना test नहीं हो सकता।

---

# Step 2: क्रमांक, राशि, कई मेहमान, dashboard (22 Dec 2026)

## 1. क्या बनाया?
- **Invitation number (क्रमांक):** Editor में नया **Guests** tab। "Put a number on each invitation" चालू करें।
  - शब्द चुनें: `INVITE NO. 001`, `No. 001`, `VIP PASS 001`, `निमंत्रण क्रमांक 001`, या अपने शब्द (`{n}` = number)।
  - पहला number और कोना (ऊपर/नीचे, बाएँ/दाएँ) चुनें।
  - Number के पीछे हल्का background है, ताकि photo के ऊपर भी पढ़ा जाए।
  - नीचे के कोने में हो तो "Created with DILO" लाइन अपने-आप थोड़ा हट जाती है।
- **Amount · राशि (सिर्फ़ जानकारी):** Content में नया section।
  - सिर्फ़ अंक (जैसे 250000 → card पर ₹2,50,000)।
  - साफ़ लिखा है: DILO पैसे नहीं लेता, न लेता है, न जाँचता है।
  - Label में "paid", "received", "pay now" जैसे शब्द नहीं चलते।
- **कई मेहमान, एक design:** एक-एक नाम जोड़ें, या एक साथ कई (एक लाइन में एक नाम; `|` के बाद personal message)।
  - हर मेहमान को अपना copy मिलता है: नाम, greeting, message और number अलग। बाकी card same।
  - **View:** card पर उस मेहमान का copy दिखता है ("Copy for …")।
  - **Share:** उसी मेहमान की JPG share menu में जाती है। फिर निशान "Share opened · तारीख" लगता है।
  - **Download all (ZIP):** हर मेहमान की एक JPG (1080 × 1350), नाम जैसे `001-arjun-mehta.jpg`, `003-श्री-राजेश-शर्मा.jpg`।
  - ज़्यादा से ज़्यादा 300 मेहमान।
- **My business invitations (dashboard):** नया page `/invitations/business/mine/` (search engines के लिए नहीं)।
  - ऊपर गिनती: कितने invitations, कितने आने वाले events, कितने मेहमान, कितनों के लिए share खुला।
  - Search (title, host, venue या मेहमान का नाम), filter (आने वाले / बीते / बिना तारीख / ★), sort।
  - हर card पर: तारीख ("In 3 days"), मेहमान, number range, activity list।
  - Edit, Guests, Duplicate, ★ Star, Delete (पहले पूछता है)।

## 2. क्यों बनाया?
- Business events में entry pass और seating के लिए number चाहिए होता है।
- 100 लोगों के लिए 100 बार card बनाना नहीं पड़ना चाहिए: एक design, सबके नाम।
- Amount (जैसे contribution) बताना ज़रूरी हो सकता है, पर DILO पैसे नहीं संभालता (founder rule)। इसलिए सिर्फ़ जानकारी।
- Dashboard से पता चलता है: कौन-सा event कब है, किसे भेजना बाकी है।

## 3. कैसे काम करता है?
- **Number कभी नहीं बदलता:** हर मेहमान को जुड़ते समय एक पक्का क्रम (`seq`) मिलता है।
  - किसी को हटाने पर बाकी के number वही रहते हैं (1, 3, 4)। जो card भेज दिया, उसका number सच रहता है।
  - नया मेहमान अगला number लेता है, खाली जगह नहीं।
  - "Number guests 1 to N again" बटन पहले चेतावनी देता है, फिर बदलता है। Undo भी काम करता है।
- **ZIP फ़ाइल phone पर ही बनती है** (`lib/biz/zip.ts`, कोई library नहीं):
  - हर JPG पहले से compressed है, इसलिए ZIP में "store" (बिना दोबारा दबाए) रखते हैं।
  - हर फ़ाइल का CRC32 checksum, UTF-8 नाम (Hindi नाम भी ठीक)।
  - एक-एक करके बनती है, progress दिखता है, "Stop" दबा सकते हैं। हर card के बाद memory खाली होती है।
- **"Share opened" ईमानदार शब्द है:** DILO सिर्फ़ इतना जानता है कि share menu खुला। भेजा या पढ़ा गया, यह नहीं पता।
  - Cancel किया तो कोई निशान नहीं लगता।
- **Star करना edit नहीं गिना जाता:** "Last edited" नहीं बदलता।
- Data अभी भी इसी phone पर है (localStorage)। Account में save Step 3 में।

## 4. आपने क्या सीखा?
- **Stable ID बनाम list में जगह:** list में position बदलती रहती है, पर पक्का `seq` नहीं। भेजी गई चीज़ों के लिए पक्का नंबर चाहिए।
- **ZIP असल में सरल है:** हर फ़ाइल के आगे header, आखिर में एक "सूची" (central directory)।
- **Hindi file names:** मात्राएँ (ी, ्) Unicode में "mark" होती हैं, letter नहीं। उन्हें हटाया तो नाम टूट जाता है।
  इसलिए `\p{M}` भी रखते हैं; सिर्फ़ English के accent (é → e) हटाते हैं।
- **Test में timing:** click के तुरंत बाद saved data पढ़ा तो कभी पुराना मिला। `expect.poll` से तब तक जाँचो जब तक save न हो जाए।

## Tests (22 Dec 2026, सच में चलाए)
- `tests/biz-studio-2.spec.ts`: 25 passed, 3 skipped (desktop पर same), `--repeat-each=2` के साथ भी 50/50 पास।
  - Number: चालू, शब्द, पहला number, Hindi शब्द, चारों कोने; पाँचों designs में कुछ बाहर नहीं।
  - Amount: अंक, "2,50,000" जैसा गलत input, "paid" वाला label रुकता है; card पर tap से section खुलता है।
  - मेहमान: एक-एक और कई एक साथ; हर copy का नाम और number; अपना greeting/number।
  - हटाने पर numbers नहीं बदलते; renumber पहले पूछता है; undo।
  - Share: उसी मेहमान की फ़ाइल, "Share opened" निशान, कभी "delivered" नहीं।
  - ZIP: 4 फ़ाइलें, सही नाम (Hindi भी), हर एक असली JPEG 1080×1350, CRC सही, चारों अलग।
  - Guest के नाम/message में UPI → share और ZIP बंद।
  - 300 की सीमा; खराब stored data साफ़ होता है।
  - Dashboard: गिनती, search, filters, sort, star, duplicate, delete, Guests बटन।
  - 360px phone: कोई sideways scroll नहीं, buttons ≥ 44px।
  - Live build: signed out → sign in, "noindex"।
- असली phone पर ZIP नहीं खोली गई (test ने फ़ाइल को byte-byte जाँचा)। WhatsApp में भेजना test नहीं हो सकता।

## आगे (founder की approval के बाद)
- **Step 3:** account में save (migration 0020, अलग approval), दूसरे phone पर खोलना, धीमे net के tests।
