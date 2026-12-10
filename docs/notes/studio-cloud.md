# Phase C भाग 1 — Invitation अब account में save होता है (10 Dec 2026)

## क्या बनाया?
- dilowish.com पर invitation बनाने के लिए sign-in (email code) ज़रूरी है। Designs देखना free है।
- Invitation अपने-आप **database** में save होता है (पहले सिर्फ़ फ़ोन के browser में था)।
- Publish करने पर एक पक्का link `/i/?s=<slug>` मिलता है जो **हर फ़ोन** पर खुलता है।
- Guests बिना account के RSVP भेज सकते हैं; जवाब database में जाता है और host को Share panel में दिखता है।
- Photos private storage (`invite-media`) में जाती हैं; invitation में सिर्फ़ उसका path रहता है।

## क्यों बनाया?
पहले link सिर्फ़ उसी फ़ोन पर खुलता था जिस पर invitation बना था। बेचने से पहले यह सबसे बड़ी रुकावट थी।

## कैसे काम करता है?
- `lib/invite/cloud.ts` Supabase के 0007 वाले functions बुलाता है: `create_invitation`, `save_invitation_draft`,
  `publish_invitation`, `get_published_invitation`, `submit_invitation_rsvp`।
- हर save पिछला "seen" time भेजता है। अगर दूसरे फ़ोन ने बीच में बदला, तो database मना करता है और
  "Reload" button दिखता है — कोई बदलाव चुपचाप overwrite नहीं होता।
- Package (Basic/Premium/Luxury) server तय करता है। Customer ख़ुद नहीं बदल सकता; अभी सिर्फ़ admin।
- Tests असली database को नहीं छूते — `page.route` से नकली Supabase बनाया है।

## आपने क्या सीखा?
- **Optimistic concurrency:** "मैंने आख़िरी बार कौन-सा version देखा" भेजकर दो फ़ोन की टक्कर रोकना।
- **Signed URL:** private photo को थोड़ी देर के लिए खोलने वाला link।
- **Server पर भरोसा, browser पर नहीं:** package और ownership की जाँच database करता है।
