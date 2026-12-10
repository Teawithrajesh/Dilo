# Password login — Supabase settings (founder checklist, 10 Dec 2026)

PR `password-login` बदलता है: **account बनाते समय एक बार email verify**, फिर हर बार **email + password**।
Password भूलने पर **reset link** email पर आता है।

अच्छी ख़बर: नीचे की settings बदले बिना भी नया login चल जाएगा। अभी "Confirm signup" वाले email में code जाता है,
और नए page पर वह code डालने की जगह है। फिर भी step 1–3 कर लें, ताकि email में साफ़ link आए।

Supabase dashboard → project DILO:

1. **Authentication → Sign In / Providers → Email**
   - Email: **ON**। "Confirm email": **ON** (यही एक बार वाला verification है)।
   - Minimum password length: **8**। Password requirements: **Letters and digits** (special character की जाँच app
     ख़ुद करता है; Supabase में "symbols" वाला option uppercase + lowercase भी माँगता है, इसलिए वह न चुनें)।
   - Save करें।
2. **Authentication → Emails → Templates → "Confirm signup"**
   - Subject: `DILO: अपना email verify करें`
   - Body:
     ```
     <h2>DILO में आपका स्वागत है 💛</h2>
     <p>अपना email verify करने के लिए यह link खोलें (सिर्फ़ एक बार):</p>
     <p><a href="{{ .SiteURL }}/auth/confirm/?token_hash={{ .TokenHash }}&type=email">Verify my email · email verify करें</a></p>
     <p>या यह code डालें: <b>{{ .Token }}</b></p>
     <p>अगर आपने DILO पर account नहीं बनाया, तो इस email को अनदेखा करें।</p>
     ```
3. **Authentication → Emails → Templates → "Reset password"**
   - Subject: `DILO: नया password बनाएँ`
   - Body:
     ```
     <h2>नया password बनाएँ</h2>
     <p>अपना DILO password बदलने के लिए यह link खोलें:</p>
     <p><a href="{{ .SiteURL }}/auth/confirm/?token_hash={{ .TokenHash }}&type=recovery">Choose a new password · नया password</a></p>
     <p>या यह code डालें: <b>{{ .Token }}</b></p>
     <p>अगर आपने यह नहीं माँगा, तो इस email को अनदेखा करें। आपका पुराना password वैसा ही रहेगा।</p>
     ```
4. **Authentication → URL Configuration**: Site URL `https://dilowish.com`; Redirect URLs में `https://dilowish.com/**`
   पहले से है (अगर `www` भी चलता है तो `https://www.dilowish.com/**` भी जोड़ें)।
5. "Magic link" template अब इस्तेमाल नहीं होता — उसे छेड़ने की ज़रूरत नहीं।
6. (Optional, paid) **Attack Protection → Leaked password protection** — Supabase के Pro plan में मिलता है।
   Free plan पर app ख़ुद आसान passwords (जैसे `12345678`) मना करता है।

**आपका अपना account:** उसमें अभी कोई password नहीं है। Login page पर **"Forgot password?"** दबाएँ, email पर
आए link से password बना लें। बस।

Password कभी chat में या Claude को न भेजें। वह सिर्फ़ आप जानें।
