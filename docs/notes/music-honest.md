# Invitation music: बटन अब सच बोलता है (26 Dec 2026)

## क्या बनाया?
- Invitation का music बटन अब **"♫ Music on" तभी दिखाता है जब आवाज़ सच में बज रही हो।**
- आवाज़ load हो रही हो तो "♪ Music…" दिखता है।
- अगर browser आवाज़ रोक दे: "♪ Play music" के साथ छोटा संदेश "Browser ने आवाज़ रोक दी। ♪ दबाकर चलाएँ।"।
- अगर music की file न आए (internet नहीं): "Music नहीं चल सका (code)। Internet देखकर ♪ फिर से दबाएँ।"।
- एक बार और दबाने पर फिर से कोशिश होती है। यह सारे designs में है (classic designs और Passport, Express, Chat, Delivery)।

## क्यों बनाया?
- आपने बताया कि invitation में music नहीं आ रहा।
- जाँच में पता चला: पहले browser आवाज़ रोक देता था तब भी बटन "Music on" लिखता था। यह गलत संदेश था।
- आपके birthday invitation (velvet-gift) का असली कारण अलग निकला:
  - वह 10 दिसंबर को Basic package पर publish हुआ था। Basic में music नहीं होता, इसलिए server ने उसका music हटा दिया।
  - बाद में package Luxury हो गया, पर link अभी भी पुराने version पर है।
  - Builder में **"Publish changes"** दबाने से music वापस आ जाएगा।

## कैसे काम करता है?
- Music phone के browser का `Audio` चलाता है। `play()` का जवाब आने के बाद ही हम "Music on" लिखते हैं।
- अगर जवाब "NotAllowedError" आए, तो मतलब browser ने रोका। File की गड़बड़ हो तो "media-2" जैसा code दिखता है।
  यह code screenshot में दिख जाए तो कारण समझने में मदद मिलती है।
- Browser यह नहीं बता सकता कि phone silent पर है या volume कम है। वह आपको phone में खुद देखना होगा।

## आपने क्या सीखा?
- **"हो गया" तभी लिखो जब सच में हुआ हो।** यह नियम हर जगह लागू होता है: save, upload और music भी।
- Package के नियम publish के समय लगते हैं। Package बदलने पर पुराना link अपने-आप नहीं बदलता। उसके लिए दोबारा publish करना होता है,
  और यह फ़ैसला मालिक का होता है।
- Tests में "नकली रुकावट" डालकर (play को रोककर) हम जाँचते हैं कि संदेश सही आता है।
