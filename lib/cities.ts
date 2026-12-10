import { todayIso } from "@/lib/calendar";

// Where a community is (optional): first the State / Union Territory, then the city. A fixed list, so "Jaipur" and
// "jaipur" are never counted twice. Used only for the DILO admin's city-wise totals. Never used to search or list
// communities. The database stores only the city id (a–z, 2–30 letters); the state comes from this list.
// Every state has an "Other city in …" choice, so nobody is left out.
export type State = { id: string; en: string; hi: string };
export type City = { id: string; en: string; hi: string; state: string };

// Each city: "English|हिंदी", or "id=English|हिंदी" when the plain id would clash or differs from older data.
const RAW: [string, string, string, string[]][] = [
  ["ap", "Andhra Pradesh", "आंध्र प्रदेश", ["Visakhapatnam|विशाखापत्तनम", "Vijayawada|विजयवाड़ा", "Guntur|गुंटूर", "Nellore|नेल्लोर", "Kurnool|कुर्नूल", "Tirupati|तिरुपति", "Rajahmundry|राजमुंदरी", "Kakinada|काकीनाडा", "Kadapa|कडप्पा", "Anantapur|अनंतपुर", "Eluru|एलुरु", "Ongole|ओंगोल", "Amaravati|अमरावती (आंध्र)"]],
  ["ar", "Arunachal Pradesh", "अरुणाचल प्रदेश", ["Itanagar|ईटानगर", "Naharlagun|नाहरलागुन", "Pasighat|पासीघाट", "Tawang|तवांग", "Ziro|ज़ीरो"]],
  ["as", "Assam", "असम", ["Guwahati|गुवाहाटी", "Dibrugarh|डिब्रूगढ़", "Silchar|सिलचर", "Jorhat|जोरहाट", "Tezpur|तेज़पुर", "Nagaon|नगाँव", "Tinsukia|तिनसुकिया", "Bongaigaon|बोंगाईगाँव", "Dispur|दिसपुर"]],
  ["br", "Bihar", "बिहार", ["Patna|पटना", "Gaya|गया", "Bhagalpur|भागलपुर", "Muzaffarpur|मुज़फ़्फ़रपुर", "Darbhanga|दरभंगा", "Purnia|पूर्णिया", "Begusarai|बेगूसराय", "Arrah|आरा", "Katihar|कटिहार", "Munger|मुंगेर", "Chhapra|छपरा", "Sasaram|सासाराम", "Hajipur|हाजीपुर", "Bihar Sharif|बिहार शरीफ़", "Motihari|मोतिहारी", "Sitamarhi|सीतामढ़ी", "aurangabadbr=Aurangabad (Bihar)|औरंगाबाद (बिहार)"]],
  ["cg", "Chhattisgarh", "छत्तीसगढ़", ["Raipur|रायपुर", "Bhilai|भिलाई", "Bilaspur|बिलासपुर", "Durg|दुर्ग", "Korba|कोरबा", "Rajnandgaon|राजनांदगाँव", "Raigarh|रायगढ़", "Jagdalpur|जगदलपुर", "Ambikapur|अंबिकापुर"]],
  ["ga", "Goa", "गोवा", ["Panaji|पणजी", "Margao|मडगाँव", "Vasco da Gama|वास्को द गामा", "Mapusa|मापुसा", "Ponda|पोंडा"]],
  ["gj", "Gujarat", "गुजरात", ["Ahmedabad|अहमदाबाद", "Surat|सूरत", "Vadodara|वडोदरा", "Rajkot|राजकोट", "Bhavnagar|भावनगर", "Jamnagar|जामनगर", "Gandhinagar|गांधीनगर", "Junagadh|जूनागढ़", "Anand|आणंद", "Nadiad|नडियाद", "Morbi|मोरबी", "Mehsana|मेहसाणा", "Bharuch|भरूच", "Vapi|वापी", "Navsari|नवसारी", "Bhuj|भुज", "Porbandar|पोरबंदर", "Palanpur|पालनपुर", "Gandhidham|गांधीधाम"]],
  ["hr", "Haryana", "हरियाणा", ["Gurugram|गुरुग्राम", "Faridabad|फ़रीदाबाद", "Panipat|पानीपत", "Ambala|अंबाला", "Karnal|करनाल", "Rohtak|रोहतक", "Hisar|हिसार", "Sonipat|सोनीपत", "Yamunanagar|यमुनानगर", "Panchkula|पंचकूला", "Bhiwani|भिवानी", "Sirsa|सिरसा", "Kurukshetra|कुरुक्षेत्र", "Rewari|रेवाड़ी", "Jind|जींद", "Kaithal|कैथल"]],
  ["hp", "Himachal Pradesh", "हिमाचल प्रदेश", ["Shimla|शिमला", "Dharamshala|धर्मशाला", "Mandi|मंडी", "Solan|सोलन", "Kullu|कुल्लू", "Manali|मनाली", "Hamirpur|हमीरपुर", "Una|ऊना", "bilaspurhp=Bilaspur (Himachal)|बिलासपुर (हिमाचल)", "Chamba|चंबा", "Palampur|पालमपुर", "Nahan|नाहन"]],
  ["jh", "Jharkhand", "झारखंड", ["Ranchi|राँची", "Jamshedpur|जमशेदपुर", "Dhanbad|धनबाद", "Bokaro|बोकारो", "Deoghar|देवघर", "Hazaribagh|हज़ारीबाग", "Giridih|गिरिडीह", "Ramgarh|रामगढ़", "Dumka|दुमका", "Phusro|फुसरो"]],
  ["ka", "Karnataka", "कर्नाटक", ["Bengaluru|बेंगलुरु", "Mysuru|मैसूरु", "Mangaluru|मंगलुरु", "Hubballi|हुब्बल्ली", "Dharwad|धारवाड़", "Belagavi|बेलगावी", "Kalaburagi|कलबुर्गी", "Davanagere|दावणगेरे", "Ballari|बल्लारी", "Shivamogga|शिवमोग्गा", "Tumakuru|तुमकुरु", "Udupi|उडुपी", "Vijayapura|विजयपुरा", "Hassan|हासन", "Raichur|रायचूर", "Bidar|बीदर"]],
  ["kl", "Kerala", "केरल", ["Thiruvananthapuram|तिरुवनंतपुरम", "Kochi|कोच्चि", "Kozhikode|कोझिकोड", "Thrissur|त्रिशूर", "Kollam|कोल्लम", "Kannur|कन्नूर", "Kottayam|कोट्टयम", "Palakkad|पालक्काड", "Alappuzha|अलप्पुझा", "Malappuram|मलप्पुरम", "Kasaragod|कासरगोड", "Pathanamthitta|पत्तनमतिट्टा"]],
  ["mp", "Madhya Pradesh", "मध्य प्रदेश", ["Indore|इंदौर", "Bhopal|भोपाल", "Jabalpur|जबलपुर", "Gwalior|ग्वालियर", "Ujjain|उज्जैन", "Sagar|सागर", "Dewas|देवास", "Satna|सतना", "Ratlam|रतलाम", "Rewa|रीवा", "Katni|कटनी", "Singrauli|सिंगरौली", "Burhanpur|बुरहानपुर", "Khandwa|खंडवा", "Chhindwara|छिंदवाड़ा", "Morena|मुरैना", "Bhind|भिंड", "Vidisha|विदिशा", "Mandsaur|मंदसौर", "Neemuch|नीमच", "Shivpuri|शिवपुरी", "Guna|गुना"]],
  ["mh", "Maharashtra", "महाराष्ट्र", ["Mumbai|मुंबई", "Pune|पुणे", "Nagpur|नागपुर", "Thane|ठाणे", "Navi Mumbai|नवी मुंबई", "Nashik|नासिक", "Chhatrapati Sambhajinagar|छत्रपति संभाजीनगर", "Solapur|सोलापुर", "Kolhapur|कोल्हापुर", "amravatimh=Amravati|अमरावती", "Nanded|नांदेड़", "Sangli|सांगली", "Jalgaon|जलगाँव", "Akola|अकोला", "Latur|लातूर", "Ahilyanagar|अहिल्यानगर", "Dhule|धुले", "Chandrapur|चंद्रपुर", "Satara|सातारा", "Ratnagiri|रत्नागिरी", "Kalyan|कल्याण", "Vasai Virar|वसई-विरार", "Panvel|पनवेल", "Wardha|वर्धा", "Parbhani|परभणी"]],
  ["mn", "Manipur", "मणिपुर", ["Imphal|इंफाल", "Thoubal|थौबल", "Churachandpur|चुराचांदपुर", "Bishnupur|बिष्णुपुर"]],
  ["ml", "Meghalaya", "मेघालय", ["Shillong|शिलांग", "Tura|तुरा", "Jowai|जोवाई", "Nongpoh|नोंगपोह"]],
  ["mz", "Mizoram", "मिज़ोरम", ["Aizawl|आइज़ोल", "Lunglei|लुंगलेई", "Champhai|चम्फाई", "Kolasib|कोलासिब"]],
  ["nl", "Nagaland", "नागालैंड", ["Kohima|कोहिमा", "Dimapur|दीमापुर", "Mokokchung|मोकोकचुंग", "Tuensang|तुएनसांग", "Wokha|वोखा"]],
  ["od", "Odisha", "ओडिशा", ["Bhubaneswar|भुवनेश्वर", "Cuttack|कटक", "Rourkela|राउरकेला", "Berhampur|बरहमपुर", "Sambalpur|संबलपुर", "Puri|पुरी", "Balasore|बालासोर", "Bhadrak|भद्रक", "Baripada|बारीपदा", "Jharsuguda|झारसुगुड़ा", "Angul|अंगुल"]],
  ["pb", "Punjab", "पंजाब", ["Ludhiana|लुधियाना", "Amritsar|अमृतसर", "Jalandhar|जालंधर", "Patiala|पटियाला", "Bathinda|बठिंडा", "Mohali|मोहाली", "Pathankot|पठानकोट", "Hoshiarpur|होशियारपुर", "Moga|मोगा", "Firozpur|फ़िरोज़पुर", "Kapurthala|कपूरथला", "Sangrur|संगरूर", "Phagwara|फगवाड़ा", "Abohar|अबोहर", "Barnala|बरनाला"]],
  ["rj", "Rajasthan", "राजस्थान", ["Jaipur|जयपुर", "Jodhpur|जोधपुर", "Udaipur|उदयपुर", "Kota|कोटा", "Ajmer|अजमेर", "Bikaner|बीकानेर", "Bhilwara|भीलवाड़ा", "Alwar|अलवर", "Bharatpur|भरतपुर", "Sikar|सीकर", "Sri Ganganagar|श्रीगंगानगर", "Pali|पाली", "Tonk|टोंक", "Barmer|बाड़मेर", "Jaisalmer|जैसलमेर", "Chittorgarh|चित्तौड़गढ़", "Jhunjhunu|झुंझुनूं", "Churu|चूरू", "Nagaur|नागौर", "Hanumangarh|हनुमानगढ़", "Beawar|ब्यावर", "Kishangarh|किशनगढ़", "Bundi|बूंदी", "Sawai Madhopur|सवाई माधोपुर", "Banswara|बांसवाड़ा", "Dungarpur|डूंगरपुर", "Dausa|दौसा", "Baran|बारां", "Jhalawar|झालावाड़", "Sirohi|सिरोही", "Mount Abu|माउंट आबू", "Rajsamand|राजसमंद", "pratapgarhrj=Pratapgarh (Rajasthan)|प्रतापगढ़ (राजस्थान)", "Karauli|करौली", "Dholpur|धौलपुर", "Jalore|जालोर"]],
  ["sk", "Sikkim", "सिक्किम", ["Gangtok|गंगटोक", "Namchi|नामची", "Gyalshing|ग्यालशिंग", "Mangan|मंगन"]],
  ["tn", "Tamil Nadu", "तमिलनाडु", ["Chennai|चेन्नई", "Coimbatore|कोयंबटूर", "Madurai|मदुरै", "Tiruchirappalli|तिरुचिरापल्ली", "Salem|सेलम", "Tirunelveli|तिरुनेलवेली", "Tiruppur|तिरुप्पुर", "Erode|इरोड", "Vellore|वेल्लोर", "Thoothukudi|थूथुकुडी", "Thanjavur|तंजावुर", "Dindigul|डिंडीगुल", "Hosur|होसुर", "Nagercoil|नागरकोइल", "Kanchipuram|कांचीपुरम", "Karur|करूर", "Ooty|ऊटी"]],
  ["ts", "Telangana", "तेलंगाना", ["Hyderabad|हैदराबाद", "Warangal|वारंगल", "Nizamabad|निज़ामाबाद", "Karimnagar|करीमनगर", "Khammam|खम्मम", "Ramagundam|रामागुंडम", "Mahbubnagar|महबूबनगर", "Nalgonda|नलगोंडा", "Adilabad|आदिलाबाद", "Siddipet|सिद्दिपेट", "Secunderabad|सिकंदराबाद"]],
  ["tr", "Tripura", "त्रिपुरा", ["Agartala|अगरतला", "udaipurtr=Udaipur (Tripura)|उदयपुर (त्रिपुरा)", "Dharmanagar|धर्मनगर", "Kailashahar|कैलाशहर"]],
  ["up", "Uttar Pradesh", "उत्तर प्रदेश", ["Lucknow|लखनऊ", "Kanpur|कानपुर", "Agra|आगरा", "Varanasi|वाराणसी", "Prayagraj|प्रयागराज", "Ghaziabad|ग़ाज़ियाबाद", "Noida|नोएडा", "Meerut|मेरठ", "Bareilly|बरेली", "Aligarh|अलीगढ़", "Moradabad|मुरादाबाद", "Saharanpur|सहारनपुर", "Gorakhpur|गोरखपुर", "Jhansi|झाँसी", "Mathura|मथुरा", "Vrindavan|वृंदावन", "Ayodhya|अयोध्या", "Firozabad|फ़िरोज़ाबाद", "Muzaffarnagar|मुज़फ़्फ़रनगर", "Shahjahanpur|शाहजहाँपुर", "Rampur|रामपुर", "Etawah|इटावा", "Mirzapur|मिर्ज़ापुर", "Bulandshahr|बुलंदशहर", "Sitapur|सीतापुर", "Hapur|हापुड़", "Unnao|उन्नाव", "Rae Bareli|रायबरेली", "Sultanpur|सुल्तानपुर", "Azamgarh|आज़मगढ़", "Basti|बस्ती", "Gonda|गोंडा", "Bahraich|बहराइच", "Lakhimpur|लखीमपुर", "Banda|बांदा", "Ballia|बलिया", "Jaunpur|जौनपुर", "Deoria|देवरिया", "Fatehpur|फ़तेहपुर", "pratapgarhup=Pratapgarh (UP)|प्रतापगढ़ (उ.प्र.)", "Hardoi|हरदोई", "Etah|एटा", "Mainpuri|मैनपुरी", "Badaun|बदायूँ", "Pilibhit|पीलीभीत", "Lalitpur|ललितपुर", "Orai|उरई", "Bijnor|बिजनौर", "Amroha|अमरोहा", "Greater Noida|ग्रेटर नोएडा"]],
  ["uk", "Uttarakhand", "उत्तराखंड", ["Dehradun|देहरादून", "Haridwar|हरिद्वार", "Rishikesh|ऋषिकेश", "Haldwani|हल्द्वानी", "Roorkee|रुड़की", "Rudrapur|रुद्रपुर", "Kashipur|काशीपुर", "Nainital|नैनीताल", "Almora|अल्मोड़ा", "Mussoorie|मसूरी", "Pithoragarh|पिथौरागढ़", "Kotdwar|कोटद्वार"]],
  ["wb", "West Bengal", "पश्चिम बंगाल", ["Kolkata|कोलकाता", "Howrah|हावड़ा", "Durgapur|दुर्गापुर", "Asansol|आसनसोल", "Siliguri|सिलीगुड़ी", "Darjeeling|दार्जिलिंग", "Kharagpur|खड़गपुर", "Bardhaman|बर्धमान", "Malda|मालदा", "Haldia|हल्दिया", "Krishnanagar|कृष्णनगर", "Baharampur|बहरामपुर", "Jalpaiguri|जलपाईगुड़ी", "Cooch Behar|कूचबिहार", "Bankura|बांकुड़ा", "Medinipur|मेदिनीपुर", "Barasat|बारासात"]],
  ["an", "Andaman and Nicobar Islands", "अंडमान और निकोबार द्वीप समूह", ["Sri Vijaya Puram (Port Blair)|श्री विजयपुरम (पोर्ट ब्लेयर)"]],
  ["ch", "Chandigarh", "चंडीगढ़", ["Chandigarh|चंडीगढ़"]],
  ["dd", "Dadra and Nagar Haveli and Daman and Diu", "दादरा और नगर हवेली और दमन और दीव", ["Daman|दमन", "Diu|दीव", "Silvassa|सिलवासा"]],
  ["dl", "Delhi", "दिल्ली", ["delhi=Delhi NCR|दिल्ली NCR", "New Delhi|नई दिल्ली"]],
  ["jk", "Jammu and Kashmir", "जम्मू और कश्मीर", ["Srinagar|श्रीनगर", "Jammu|जम्मू", "Anantnag|अनंतनाग", "Baramulla|बारामूला", "Udhampur|उधमपुर", "Kathua|कठुआ", "Sopore|सोपोर", "Katra|कटरा"]],
  ["la", "Ladakh", "लद्दाख", ["Leh|लेह", "Kargil|कारगिल"]],
  ["ld", "Lakshadweep", "लक्षद्वीप", ["Kavaratti|कवरत्ती", "Agatti|अगत्ती"]],
  ["py", "Puducherry", "पुदुचेरी", ["Puducherry|पुदुचेरी", "Karaikal|कराईकल", "Mahe|माहे", "Yanam|यनम"]],
];

export const STATES: State[] = [
  ...RAW.map(([id, en, hi]) => ({ id, en, hi })),
  { id: "abroad", en: "Outside India", hi: "विदेश" },
];

const cityId = (en: string) => en.toLowerCase().replace(/[^a-z]/g, "").slice(0, 30);

export const CITIES: City[] = [
  ...RAW.flatMap(([state, sen, shi, list]) => [
    ...list.map((c) => {
      const [left, hi] = c.split("|");
      const [id, en] = left.includes("=") ? left.split("=") : [cityId(left), left];
      return { id, en, hi, state };
    }).sort((a, b) => a.en.localeCompare(b.en)),
    { id: `other${state}`, en: `Other city in ${sen}`, hi: `${shi} का दूसरा शहर`, state },
  ]),
  { id: "abroad", en: "Outside India", hi: "विदेश", state: "abroad" },
  { id: "other", en: "Other city", hi: "दूसरा शहर", state: "" }, // older choice, kept so saved groups still show
];

export const citiesOf = (state: string) => CITIES.filter((c) => c.state === state);
export const stateOfCity = (id?: string) => CITIES.find((c) => c.id === id)?.state ?? "";
export const cityById = (id?: string) => CITIES.find((c) => c.id === id);
export const validCity = (id?: string) => !id || CITIES.some((c) => c.id === id);

export type DemandKind = "birthday" | "engagement" | "wedding" | "anniversary";
export const DEMAND_KINDS: { id: DemandKind; emoji: string; en: string; hi: string }[] = [
  { id: "wedding", emoji: "💍", en: "Weddings", hi: "शादी" },
  { id: "engagement", emoji: "💫", en: "Engagements", hi: "सगाई" },
  { id: "birthday", emoji: "🎂", en: "Birthdays", hi: "जन्मदिन" },
  { id: "anniversary", emoji: "💐", en: "Anniversaries", hi: "सालगिरह" },
];

export type CityTotal = {
  id: string;
  label: string;
  communities: number;
  members: number;
  /** Celebrations in this city's groups, by kind. Counts only. */
  kinds: Record<DemandKind, number>;
  /** Celebrations in the next 90 days: what vendors could help with soon. */
  soon: number;
};

const DAY = 86_400_000;

/**
 * Totals per city, biggest first; groups without a city are "Not set" (last).
 * Numbers only: no names, titles, dreams, amounts or photos.
 */
export function cityTotals(
  list: { id: string; city?: string; members: number }[],
  celebrations: { communityId: string; kind: DemandKind; date: string }[] = [],
  today = todayIso(),
): CityTotal[] {
  const map = new Map<string, CityTotal>();
  const cityOfGroup = new Map<string, string>();
  for (const c of list) {
    const city = cityById(c.city);
    const id = city?.id ?? "unset";
    cityOfGroup.set(c.id, id);
    const t = map.get(id) ?? { id, label: city ? `${city.en} · ${city.hi}` : "Not set · शहर नहीं चुना", communities: 0, members: 0, kinds: { wedding: 0, engagement: 0, birthday: 0, anniversary: 0 }, soon: 0 };
    t.communities += 1;
    t.members += c.members;
    map.set(id, t);
  }
  const t0 = Date.parse(today);
  for (const e of celebrations) {
    const t = map.get(cityOfGroup.get(e.communityId) ?? "");
    if (!t) continue;
    t.kinds[e.kind] += 1;
    const d = Date.parse(e.date) - t0;
    if (d >= 0 && d <= 90 * DAY) t.soon += 1;
  }
  return [...map.values()].sort((a, b) => (a.id === "unset" ? 1 : b.id === "unset" ? -1 : b.communities - a.communities || b.members - a.members || a.label.localeCompare(b.label)));
}
