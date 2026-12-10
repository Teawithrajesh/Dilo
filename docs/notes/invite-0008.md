# Migration 0008 — Delete, link बंद करना, और Guest Pass database में (10 Dec 2026)

## क्या बनाया?
- **Take the link down:** Share panel में एक button। Link (और हर family का link) कुछ नहीं दिखाता।
  Invitation, versions और replies account में रहते हैं। दोबारा publish करने पर **वही link** वापस आ जाता है।
- **Delete:** My invitations में। पहले पूछता है। फिर photos, versions, RSVP replies और guest list सब हट जाते हैं।
- **Guest Pass · मेहमान पास** अब account में: हर family का अपना link, उनका नाम, सिर्फ़ उनके functions, उनकी seats।
  अब यह हर फ़ोन पर खुलता है (पहले सिर्फ़ demo फ़ोन पर)।

## क्यों बनाया?
- बिना delete के customer अपनी गलती या पुराना invitation हटा नहीं सकता था। Privacy के लिए भी ज़रूरी है।
- Guest Pass Premium का बड़ा feature है; database के बिना यह असली guests तक नहीं पहुँचता था।

## कैसे काम करता है?
- Migration `0008_invitation_delete_passes.sql` में नए functions हैं: `unpublish_invitation`, `delete_invitation`,
  `add_guest_passes`, `set_guest_pass_off`, `remove_guest_pass`, `open_guest_pass`, `submit_guest_pass_rsvp`।
- हर function अंदर `auth.uid()` से owner check करता है। Browser से आया id भरोसे लायक नहीं माना जाता।
- Family का code **server** बनाता है (नाम + 8 random अक्षर), इसलिए कोई अंदाज़े से link नहीं खोल सकता।
- Guest को सिर्फ़ उसके functions भेजे जाते हैं — बाकी server पर ही हटा दिए जाते हैं, सिर्फ़ छुपाए नहीं जाते।
- Basic package में Guest Pass नहीं है; package घटने पर family links अपने-आप बंद।

## आपने क्या सीखा?
- **Migration** = database के ढाँचे में बदलाव की file। पहले local पर test, फिर आपकी मंज़ूरी से live पर।
- **Cascade delete:** मुख्य row हटते ही उससे जुड़ी rows अपने-आप हट जाती हैं।
- **क्रम ज़रूरी है:** पहले migration live, फिर website का PR merge — नहीं तो नए buttons को database function नहीं मिलेगा।
