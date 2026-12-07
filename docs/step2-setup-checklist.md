# Step 2: email login की तैयारी (founder के काम) — phone से

इसमें लगभग 30–40 मिनट लगेंगे। ये सब मुफ़्त है। **कोई भी key या password chat में न भेजें।**
हर हिस्सा पूरा होने पर Claude को सिर्फ़ "हिस्सा 1 हो गया" जैसा लिख दें।

---

## हिस्सा 1 — Resend (login code वाली email भेजने के लिए)

Supabase का अपना email सिर्फ़ project के team members को भेजता है, आम लोगों को नहीं। इसलिए Resend चाहिए।
Free plan: रोज़ 100, महीने में 3,000 emails।

1. **resend.com** पर Sign up करें (DILO वाली email से)। Settings → **2-step verification ON** करें।
2. **Domains → Add domain** → `dilowish.com` लिखें। Region: जो सबसे पास हो (जैसे Tokyo/Singapore)।
3. Resend कुछ **DNS records** दिखाएगा (आम तौर पर 1 MX, 2 TXT)। इन्हें अगले step में Cloudflare में डालना है।
   - Resend में "Sign in with Cloudflare / Auto configure" का बटन दिखे तो वही दबाएँ — records अपने-आप जुड़ जाएँगे।
4. अगर अपने-आप नहीं जुड़ा: **Cloudflare → dilowish.com → DNS → Records → Add record** — हर record का
   Type, Name, Value हूबहू copy करें। **Proxy status: DNS only (ग्रे बादल)** रखें।
5. Resend में **Verify** दबाएँ। हरा ✅ आने में कुछ मिनट से कुछ घंटे लग सकते हैं।
6. Resend → **API Keys → Create API key** → नाम `supabase-login`, Permission **Sending access**, Domain `dilowish.com`।
   Key सिर्फ़ एक बार दिखती है — इसे **सीधे अगले हिस्से में Supabase में paste करें**। कहीं और न रखें।

## हिस्सा 2 — Supabase में email सेटिंग

Supabase dashboard → project DILO:

1. **Authentication → Emails → SMTP Settings → Enable custom SMTP**:
   - Sender email: `login@dilowish.com` · Sender name: `DILO`
   - Host: `smtp.resend.com` · Port: `465` · Username: `resend` · Password: हिस्सा 1 वाली API key
   - Save करें।
2. **Authentication → Emails → Templates** में **दो** templates बदलने हैं — **"Confirm signup"** (पहली बार login)
   और **"Magic link"** (बाद के login)। दोनों में यही लिखें:
   - Subject: `आपका DILO login code`
   - Body में ये लिखें (`{{ .Token }}` ज़रूर रहे — यही code है):
     ```
     <h2>आपका DILO login code</h2>
     <p>Your DILO sign-in code is:</p>
     <p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p>
     <p>यह code कुछ मिनट में खत्म हो जाएगा। अगर आपने login नहीं किया, तो इस email को अनदेखा करें।</p>
     ```
3. **Authentication → URL Configuration**:
   - Site URL: `https://dilowish.com`
   - Redirect URLs: `https://dilowish.com/**`
4. **Authentication → Sign In / Providers → Email**: Email ON। "Confirm email" ON रहे।

## हिस्सा 3 — "मैं robot नहीं हूँ" (Cloudflare Turnstile)

1. **Cloudflare dashboard → Turnstile → Add widget**:
   - Name: `DILO login` · Hostnames: `dilowish.com` (और अगर है तो `www.dilowish.com`)
   - Widget mode: **Managed** · Create।
2. दो keys मिलेंगी:
   - **Site key** (`0x…` से शुरू) — ये public है। इसे Claude को भेज सकते हैं, ये code में जाएगी।
   - **Secret key** — ये **सिर्फ़ Supabase** में: **Authentication → Attack Protection → Enable Captcha protection →
     Provider: Cloudflare Turnstile → Secret key paste** → Save।
3. ⚠️ Captcha ON करने के बाद, जब तक नई app (site key वाली) live न हो, login नहीं चलेगा। इसलिए:
   पहले Site key Claude को दें → Claude PR बनाएगा → आप merge करें → **फिर** Supabase में Captcha ON करें।

## हिस्सा 4 — सुरक्षा की सेटिंग (Supabase)

**Authentication → Rate Limits** (अगर दिखे): email भेजने की limit कम रखें, जैसे **30 प्रति घंटा** — spam से बचाव।

---

### पूरा होने के बाद

dilowish.com/login/ पर अपनी email से login करके देखें। Code आए, नाम डालें, "Namaste…" दिखे — तो तैयार! ✅
कुछ अटके तो screenshot भेजें (keys वाला हिस्सा छिपाकर)।
