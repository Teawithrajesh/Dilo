# Royal Heritage + customer dashboard (9 Dec 2026)

## 1. क्या बनाया?
- **Royal Heritage का नया opening:**
  - महल का दरवाज़ा, उस पर सुनहरा monogram (RK) जो अपने-आप बनता है, और हल्की सुनहरी धूल।
  - "Open Invitation" दबाने पर संगमरमर के दरवाज़े खुलते हैं, रोशनी आती है, फिर निमंत्रण दिखता है।
  - **Skip** button से सीधे निमंत्रण पर जा सकते हैं। Reduced-motion वाले phones पर कोई animation नहीं चलता।
  - Music सिर्फ़ tap के बाद बजता है।
- **नए sections:**
  - वर-वधू: दोनों की photo और "Daughter of / Son of"।
  - Countdown।
  - Photo gallery।
  - हर function में end time, description और photo।
- **Customer dashboard:**
  - **Packages:** Basic, Premium, Luxury। जो package में नहीं है, वह 🔒 दिखता है।
  - **Autosave:** typing रुकने के 0.8 second बाद save होता है। Manual "Save" button भी है। Page छोड़ते समय बचा हुआ change save हो जाता है।
  - **Publish:**
    - Link एक बार बनता है (जैसे `/i/?s=riya-kabir-7k2f`) और कभी नहीं बदलता।
    - Draft में किया गया change तब तक public नहीं होता, जब तक Publish न करें।
    - "● Changes not published" दिखाता है कि publish करना बाकी है।
  - **Versions:** पुराना version एक tap में वापस live हो जाता है (Restore)।
  - **Share:** WhatsApp, Copy link, phone का Share और **QR code** (download भी)।
  - **RSVP:** मेहमान नाम और message के साथ जवाब भेजता है। Host को list दिखती है। एक phone से दोबारा भेजने पर पुराना जवाब update होता है, duplicate नहीं बनता।
  - **Preview:** Phone, Tablet और Desktop size में।
  - **भाषा:** हिन्दी, English या दोनों।
  - **रंग:** 3 approved palettes।
- **Database (Phase B):**
  - `0007_invitations.sql` लिखा है। अभी **live database पर नहीं चलाया**, उसके लिए आपकी approval चाहिए।
  - इसके 52 security tests local database पर pass हुए।

## 2. क्यों बनाया?
आपने एक luxury invitation और उसका editing dashboard माँगा, जिसे customer खुद चला सके और जिसका link कभी न बदले।

## 3. कैसे काम करता है?
- **Template और customer का data अलग हैं।** Design सिर्फ़ configuration है (`lib/invite/templates.ts`)। Customer का data एक JSON है। एक ही renderer सबको बनाता है। इसलिए नया design जोड़ने के लिए पूरा app दोबारा नहीं बनाना पड़ता।
- **Draft और published अलग हैं।**
  - Draft private है।
  - Publish करने पर उसकी एक **frozen copy (version)** बनती है।
  - Public link सिर्फ़ current version दिखाता है।
- **Package की असली जाँच server पर होती है।**
  - Database function `invitation_apply_package` publish के समय वह सब हटा देता है जो package में नहीं है।
  - Browser में दिखने वाला 🔒 सिर्फ़ जानकारी के लिए है।
- **Security:**
  - Owner हमेशा `auth.uid()` से पहचाना जाता है। Browser से आया id कभी नहीं माना जाता।
  - एक customer दूसरे का invitation न देख सकता है, न बदल सकता है, न publish कर सकता है।
  - Photos private bucket में रहती हैं। जब तक कोई photo live version में न हो, वह किसी visitor को नहीं दिखती।

## 4. आपने क्या सीखा?
- **Debounce:** हर अक्षर पर save करने के बजाय typing रुकने का इंतज़ार किया जाता है।
- **Versioning:** हर publish की copy रखने से restore आसान हो जाता है और इतिहास साफ़ रहता है।
- **Server पर जाँच:** paid features की जाँच सिर्फ़ browser में करना काफ़ी नहीं है, क्योंकि browser बदला जा सकता है।
