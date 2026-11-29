# सपना सच होने का कार्ड + जन्मदिन की बधाई

## क्या बनाया?
1. **"Congratulations from DILO" कार्ड:** जब किसी celebration का goal पूरा होता है, celebration page पर confetti के साथ कार्ड खुलता है।
   - Celebration के हिसाब से अलग रंग और लाइनें (birthday, engagement, wedding, anniversary; हर एक की 4 लाइनें, हिंदी + English)।
   - "↻ एक और line" से अगली लाइन। "Share the joy" से WhatsApp वगैरह पर share।
   - ईमानदार भाषा: "आप सबने मिलकर इसे सच किया।" कहीं नहीं लिखा कि DILO ने पैसे दिए।
2. **पूरी community को संदेश:** goal पूरा होते ही हर member को notification, जो tap करने पर celebration खोलता है।
3. **जन्मदिन:**
   - Onboarding के आख़िरी card पर और Profile → Edit में जन्मदिन (सिर्फ़ दिन + महीना, साल नहीं)। Optional।
   - उस दिन Home पर DILO की ओर से जन्मदिन कार्ड (confetti के साथ)। "धन्यवाद!" दबाने पर उस दिन दोबारा नहीं आता।
   - "Tell my communities on my birthday" (default **off**) चालू हो, तो उस दिन community के बाकी लोगों को notification: "आज X का जन्मदिन है"।
   - Demo में Amit का जन्मदिन "आज" रखा है, ताकि feature दिख सके।

## क्यों बनाया?
- सपना पूरा होने की खुशी सब के साथ बाँटने के लिए, और लोगों को अगला सपना लिखने की प्रेरणा देने के लिए।
- जन्मदिन पर याद किया जाना हर किसी को अच्छा लगता है।

## कैसे काम करता है?
- `lib/dreamLines.ts`: हर तरह के celebration की लाइनें। `lineFor()` हर celebration के लिए एक तय पहली लाइन चुनता है (सबको एक जैसा कार्ड दिखे)।
- `components/app/DreamCard.tsx`, `components/app/Confetti.tsx`: कार्ड और confetti (reduced motion में confetti बंद)।
- `lib/birthday.ts`: date की जाँच (31 फ़रवरी नहीं चलेगा), 29 फ़रवरी वालों को आम साल में 28 को बधाई।
- `components/app/BirthdayCard.tsx`, `components/app/BirthdayFields.tsx`।
- `lib/demo/store.tsx`: profile में `birthday`, `shareBirthday`; birthday notifications; goal notification में celebration का link।
- Phase 1 में सब इसी phone पर (demo)। Phase 2 में असली accounts के साथ email/WhatsApp पर अपने-आप बधाई जा सकती है (server चाहिए)।

## आपने क्या सीखा?
- **Personalisation:** एक ही feature, अलग मौके पर अलग शब्द।
- **Privacy by default:** जन्मदिन बताना optional, साल नहीं माँगा, community को बताना default off।
- Tests: `tests/wishes.spec.ts` (6 tests × phone + desktop)।
