# Survey (/survey/): 11 सवाल + 1000 Sparkles gift

## क्या बनाया?
- `dilowish.com/survey/` पर 2 मिनट का survey है। एक screen पर एक सवाल आता है, ज़्यादातर सवालों में बस tap करना है।
- 11 सवाल हैं, जो `lib/survey.ts` में लिखे हैं। सवाल 10 मुश्किल वक़्त की मदद के बारे में है ("DILO साथ" idea जाँचने के लिए, roadmap section 8 देखें)।
- अगर किसी ने "पिछले साल group gift नहीं दिया" चुना, तो उस मौके वाले सवाल (2–6) अपने-आप छूट जाते हैं।
- आख़िर में नाम और शहर (optional) पूछे जाते हैं, और gift का tick है। Phone/email का खाना tick करने पर ही दिखता है।
- Gift: पहले 100 लोगों को **1000 Sparkles**, जो DILO खुलने पर account में जुड़ेंगे। साथ में सबको Founding Family badge और early access मिलेगा।
- Page पर live गिनती दिखती है: "🎁 बचे gift: 63 / 100"।
- इस page पर "DEMO DATA" banner नहीं है, क्योंकि यहाँ असली जवाब आते हैं (founder का फ़ैसला)।

## क्यों बनाया?
- यह जानने के लिए कि परिवारों को group gift में सच में दिक्कत होती है या नहीं, और कितनी।
- WhatsApp पर link भेजकर 50–100 लोगों से जवाब लेने के लिए।

## कैसे काम करता है?
- **Phone preview (`preview/`):** जवाब उसी phone पर (localStorage `dilo-survey`) save होते हैं।
- **Live site (`site/`):** जवाब Supabase की `survey_responses` table में जाते हैं।
  - यह table **insert-only** है: कोई जवाब पढ़, बदल या मिटा नहीं सकता। Founder Supabase dashboard में पढ़ते हैं।
  - Gift की गिनती `survey_gifts_left()` function से आती है। यह सिर्फ़ एक संख्या लौटाता है।
  - एक phone/email से एक ही entry हो सकती है। दूसरी बार भेजने पर database 409 लौटाता है, और page दिखाता है "पहले से दर्ज है"।
  - पहले 100 कौन हैं, यह `created_at` के क्रम से तय होगा।
- Migration: `supabase/migrations/0003_survey.sql`। यह **अभी apply नहीं हुई है**। Founder की "Haan" के बाद ही apply होगी।
  - जब तक apply नहीं होती, live site पर survey भेजने पर "save नहीं हो पाया" दिखेगा और गिनती नहीं दिखेगी।
  - इसलिए: पहले migration apply करें, फिर link share करें।
- Privacy notice v3 में survey का हिस्सा जोड़ा गया है।

## आपने क्या सीखा?
- **Insert-only table + security definer function:** लोग जवाब डाल सकते हैं, पर पढ़ नहीं सकते। फिर भी एक safe संख्या ("बचे gift") सबको दिख सकती है।
- **Skip logic:** जो सवाल लागू नहीं होते, वे पूछे ही नहीं जाते, इसलिए form छोटा लगता है।
- **Consent:** phone/email सिर्फ़ tick करने पर माँगा जाता है, और साफ़ लिखा है कि वह किस काम आएगा।
