# Splash "Minimal Luxe" + Power-ON पल

**क्या बनाया?**
- तीर, "TAP", mascot और दो extra lines splash से हटा दिए।
- ⏻ के चारों ओर दो rings हैं, जो धीरे-धीरे साँस लेती हैं।
- एक ही line है: *Connecting Hearts, Creating Happiness*, सुनहरे serif italic font में।
- नीचे "⏻ दबाएँ · Tap to begin" और "dilowish.com" लिखा है। पीछे सुनहरे कण धीरे तैरते हैं।
- ⏻ दबाने पर DILO "ON" होता है: ring सुनहरी जलती है, ∞ में रोशनी की लकीर दौड़ती है, हल्की चमक आती है, फिर app खुलता है (लगभग 0.8 सेकंड)।

**क्यों बनाया?**
- Premium का मतलब है कम शब्द, खाली जगह और एक यादगार पल।

**कैसे काम करता है?**
- दबाने पर `<html data-power="on">` लगता है, और CSS animations (sweep, flash, ring) उसी से चलते हैं।
- जिनके phone में "कम animation" setting चालू है, उनके लिए कोई effect नहीं चलता और app तुरंत खुलता है।

**आपने क्या सीखा?**
- एक attribute बदलकर पूरे page की animation चलाई जा सकती है, बिना भारी code के।
- Accessibility (reduced motion, contrast) premium design का हिस्सा है, उसका दुश्मन नहीं।
