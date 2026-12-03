import { todayIso } from "@/lib/calendar";

// Cities a community can pick (optional). A fixed list, so "Jaipur" and "jaipur" are never counted twice.
// Used only for the DILO admin's city-wise totals. Never used to search or list communities.
export type City = { id: string; en: string; hi: string };

export const CITIES: City[] = [
  { id: "agra", en: "Agra", hi: "आगरा" },
  { id: "ahmedabad", en: "Ahmedabad", hi: "अहमदाबाद" },
  { id: "ajmer", en: "Ajmer", hi: "अजमेर" },
  { id: "amritsar", en: "Amritsar", hi: "अमृतसर" },
  { id: "bengaluru", en: "Bengaluru", hi: "बेंगलुरु" },
  { id: "bhopal", en: "Bhopal", hi: "भोपाल" },
  { id: "bikaner", en: "Bikaner", hi: "बीकानेर" },
  { id: "chandigarh", en: "Chandigarh", hi: "चंडीगढ़" },
  { id: "chennai", en: "Chennai", hi: "चेन्नई" },
  { id: "dehradun", en: "Dehradun", hi: "देहरादून" },
  { id: "delhi", en: "Delhi NCR", hi: "दिल्ली NCR" },
  { id: "hyderabad", en: "Hyderabad", hi: "हैदराबाद" },
  { id: "indore", en: "Indore", hi: "इंदौर" },
  { id: "jaipur", en: "Jaipur", hi: "जयपुर" },
  { id: "jodhpur", en: "Jodhpur", hi: "जोधपुर" },
  { id: "kanpur", en: "Kanpur", hi: "कानपुर" },
  { id: "kolkata", en: "Kolkata", hi: "कोलकाता" },
  { id: "kota", en: "Kota", hi: "कोटा" },
  { id: "lucknow", en: "Lucknow", hi: "लखनऊ" },
  { id: "ludhiana", en: "Ludhiana", hi: "लुधियाना" },
  { id: "mumbai", en: "Mumbai", hi: "मुंबई" },
  { id: "nagpur", en: "Nagpur", hi: "नागपुर" },
  { id: "patna", en: "Patna", hi: "पटना" },
  { id: "pune", en: "Pune", hi: "पुणे" },
  { id: "surat", en: "Surat", hi: "सूरत" },
  { id: "udaipur", en: "Udaipur", hi: "उदयपुर" },
  { id: "vadodara", en: "Vadodara", hi: "वडोदरा" },
  { id: "varanasi", en: "Varanasi", hi: "वाराणसी" },
  { id: "abroad", en: "Outside India", hi: "विदेश" },
  { id: "other", en: "Other city", hi: "दूसरा शहर" },
];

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
