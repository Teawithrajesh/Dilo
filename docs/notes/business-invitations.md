# Business Invitation Studio, step 1: सीखने का नोट (22 Dec 2026)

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

## आगे (founder की approval के बाद)
- **Step 2:** invitation number, amount (सिर्फ़ जानकारी, कभी "Paid" नहीं), एक design से कई नाम (auto-numbered), dashboard।
- **Step 3:** account में save (migration 0020), धीमे net के tests।
