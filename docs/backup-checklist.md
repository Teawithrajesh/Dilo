# DILO backup checklist (Supabase Free plan) — आसान तरीका, phone से

Supabase Free plan में **download करने लायक automatic backup नहीं मिलता**। इसलिए हम खुद backup लेंगे
(फ़ैसला 11, `DILO_decisions.md`)। ये सब phone के GitHub app और browser से हो जाता है — laptop ज़रूरी नहीं।

## एक बार की तैयारी (लगभग 15 मिनट)

1. **Backup password बनाइए** — कम से कम 12 अक्षर, जैसे चार शब्द + अंक। इसे कागज़ पर लिखकर घर पर रखिए।
   - ⚠️ ये password खो गया तो backup कभी नहीं खुलेगा। इसे chat में किसी को न भेजें (Claude को भी नहीं)।
2. **Database का connection string लीजिए:** Supabase dashboard → project DILO → **Connect** →
   **Session pooler** वाला link copy करें। उसमें `[YOUR-PASSWORD]` की जगह database password डालें
   (अगर याद नहीं: Settings → Database → Reset database password)।
   - "Direct connection" वाला नहीं — वो GitHub से नहीं चलता।
3. **GitHub में दो secrets डालिए:** github.com पर Dilo repo → Settings → Secrets and variables → Actions →
   New repository secret:
   - `SUPABASE_DB_URL` = ऊपर वाला connection string
   - `BACKUP_PASSWORD` = पहले step वाला password
   - Secrets कोई पढ़ नहीं सकता — न GitHub पर दिखते हैं, न log में।
4. **दूसरी जगह तय कीजिए:** एक अलग Google account (सिर्फ़ DILO backups के लिए, 2-step ON) और एक pen drive / SD card।

## हर हफ़्ते (pilot में) — 5 मिनट

1. GitHub app → Dilo → **Actions** → **DB backup** → **Run workflow**।
2. 1–2 मिनट में ✅ आएगा। उसे खोलें → नीचे **Artifacts** → `dilo-backup-तारीख` download करें।
   (ये file 3 दिन बाद GitHub से अपने-आप मिट जाती है।)
3. Download हुई file **दो जगह** रखें: DILO वाला Google Drive + pen drive/SD card।
4. पुराने backups: आख़िरी 8 हफ़्ते रखें, बाक़ी मिटा दें।

**कब extra backup लेना है:** हर बड़े बदलाव (नई migration, बड़ा update) से **पहले**।
असली users आने के बाद: **रोज़** (या Supabase Pro, जिसमें daily backup है — ख़र्च से पहले आपकी approval)।

## हर महीने — restore test

Backup सही है या नहीं, ये तभी पता चलता है जब उसे खोलकर देखें।
- हर बार backup बनते ही workflow खुद जाँचता है कि file पढ़ी जा सकती है और उसमें DILO की tables हैं
  (log में "Tables with data in this backup: …")।
- महीने में एक बार: आप ZArchiver में file खोलकर देखें कि password से खुलती है और अंदर `dilo.dump` है।
- पूरा restore (एक अलग, खाली test database में) Claude करके दिखाएगा — असली database को छुए बिना।
  इसके लिए password chat में कभी नहीं चाहिए; तरीका उस समय अलग से बताया जाएगा।

## Phone पर .7z file कैसे खोलें

**ZArchiver** (Play Store, मुफ़्त) → file पर tap → password डालें → `dilo.dump` दिखेगा। बस इतना देखना काफ़ी है।

## सुरक्षा नियम

- Backup में असली लोगों का data है: किसी को forward न करें, WhatsApp पर न भेजें।
- Backup password और database password कभी chat या Git में नहीं।
- GitHub, Supabase, Google — तीनों पर 2-step verification ON।
