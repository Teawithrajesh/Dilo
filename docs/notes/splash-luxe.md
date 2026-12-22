# Splash "Minimal Luxe" + Power-ON पल

**क्या बनाया?**
- तीर, "TAP", mascot और दो extra lines splash से हटा दिए।
- ⏻ के चारों ओर दो rings हैं, जो धीरे-धीरे साँस लेती हैं।
- एक ही line है: *Connecting Hearts, Creating Happiness*, सुनहरे serif italic font में।
- नीचे सिर्फ़ "dilowish.com" लिखा है ("⏻ दबाएँ · Tap to begin" वाली line founder के कहने पर 22 Dec 2026 को हटाई गई)। पीछे सुनहरे कण धीरे तैरते हैं।
- ⏻ दबाने पर DILO "ON" होता है: ring सुनहरी जलती है, ∞ में रोशनी की लकीर दौड़ती है, हल्की चमक आती है, फिर app खुलता है (लगभग 0.8 सेकंड)।

**क्यों बनाया?**
- Premium का मतलब है कम शब्द, खाली जगह और एक यादगार पल।

**कैसे काम करता है?**
- दबाने पर `<html data-power="on">` लगता है, और CSS animations (sweep, flash, ring) उसी से चलते हैं।
- जिनके phone में "कम animation" setting चालू है, उनके लिए कोई effect नहीं चलता और app तुरंत खुलता है।

**आपने क्या सीखा?**
- एक attribute बदलकर पूरे page की animation चलाई जा सकती है, बिना भारी code के।
- Accessibility (reduced motion, contrast) premium design का हिस्सा है, उसका दुश्मन नहीं।

## Update: धीमा Power-ON + DILO की धुन ("DILO ON")
- Effect अब धीमा है, लगभग 2.1 सेकंड:
  1. 0–0.45s: ring सुनहरी जलती है।
  2. 0.35–1.3s: रोशनी सिर्फ़ logo पर बाएँ से दाएँ धीरे चलती है।
  3. 1.15–1.95s: screen पर हल्की चमक।
  4. फिर app खुलता है।
- **धुन (sonic logo):**
  - पहले एक गर्म "power-up" आवाज़ उठती है।
  - फिर चार घंटियाँ बजती हैं: "Di-lo, Di-LO" (C5 E5 G5 → C6)।
  - आख़िर में सुनहरी चमक के साथ हल्की झिलमिल।
  - ये DILO के लिए लिखी गई original धुन है। ये browser में ही बनती है (Web Audio), इसलिए कोई sound file नहीं लगती।
- Phone तीन हल्के vibrate देता है।
- "कम animation" setting वालों के लिए: छोटी chime बजती है और app तुरंत खुलता है।
