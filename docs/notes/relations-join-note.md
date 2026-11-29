# रिश्ते का private label + Join करते समय "आप किसे जानते हैं?"

## क्या बनाया?
1. **"मेरे लिए ये कौन है" (private label):** Members page पर हर member के नाम के नीचे "✏️ रिश्ता जोड़ें"। चाचा, मामी, बुआ, भाभी, दोस्त… (24 quick chips) या ख़ुद लिखो (24 अक्षर तक)।
   - **सिर्फ़ आपको दिखता है**, जैसे phone में contact का नाम।
   - Birthday notice में: "🎂 आज Amit Sharma (चाचा) का जन्मदिन है!"
   - Celebration form के "Who is it for?" में भी: "Amit Sharma (चाचा)"।
2. **Join note:** invite link से join करते समय optional सवाल: "आप यहाँ किसे जानते हैं, और कैसे?" (120 अक्षर तक)।
   - सिर्फ़ approve करने वालों (owner/admin/moderator) को दिखता है: Members page की request पर और notification में।
   - Note नहीं लिखा, तो approver को पीली चेतावनी: "इन्होंने नहीं बताया कि ये किसे जानते हैं। Approve करने से पहले पक्का कर लें।"
   - दोनों जगह UPI/payment details पर रोक।

## क्यों बनाया?
- रिश्ते हर इंसान के लिए अलग होते हैं (Neha, Priya की भतीजी पर Amit की बेटी), इसलिए एक common label नहीं, हर किसी का अपना private label।
- Invite link WhatsApp पर आगे जा सकता है; join note से अनजान लोगों को पहचानना आसान।

## कैसे काम करता है?
- `lib/demo/store.tsx`: `labels[मैं][वो] = "चाचा"`; `relationOf`, `setRelation`; request में `note`; `joinNoteFor` (सिर्फ़ approvers)।
- `components/app/RelationEditor.tsx`; `app/join/page.tsx`; `app/community/members/page.tsx`।
- Delete account पर labels मिटते हैं; Export my data में शामिल।
- Tests: `tests/relations.spec.ts` (3 tests × phone + desktop)।
- Phase 2 में: `relation_labels` table (सिर्फ़ owner पढ़/लिख सके) और `join_requests.note` (approvers ही पढ़ें)।

## आपने क्या सीखा?
- **Per-user data:** एक ही इंसान के लिए हर देखने वाले का अपना नाम।
- **Accessibility:** button का बोला जाने वाला नाम उसके दिखने वाले text से शुरू होना चाहिए (axe test ने ये पकड़ा)।
