// The 14 invitation categories. A category sets the sample wording and which designs suit it best (shown first).
// Every design can be used for every category.

export type BizCategory = {
  id: string;
  en: string;
  hi: string;
  icon: string;
  /** Small line above the title on the invitation. */
  eyebrow: string;
  sample: { title: string; purpose: string; line: string };
  /** Design ids, best first. */
  best: string[];
};

const ROSE = "biz-signature-rose", NIGHT = "biz-infinity-night", ROYAL = "biz-royal-black", LUXE = "biz-himalayan-luxe", LEAD = "biz-leadership";

const C = (id: string, en: string, hi: string, icon: string, eyebrow: string, title: string, purpose: string, best: string[], line = "You are cordially invited to"): BizCategory =>
  ({ id, en, hi, icon, eyebrow, sample: { title, purpose, line }, best });

export const CATEGORIES: BizCategory[] = [
  C("network", "Network Marketing Meetings", "नेटवर्क मार्केटिंग मीटिंग", "🤝", "Business Meeting", "Success Meet 2027", "An evening of growth, learning and recognition", [NIGHT, ROSE, LEAD]),
  C("opportunity", "Business Opportunity Meetings", "बिज़नेस अवसर मीटिंग", "💼", "Business Opportunity Meeting", "Build Your Future", "Discover a new business opportunity with us", [ROSE, NIGHT, ROYAL]),
  C("corporate", "Corporate Meetings", "कॉर्पोरेट मीटिंग", "🏢", "Corporate Meeting", "Annual Partners Meet", "Reviewing the year and planning what comes next", [ROYAL, LEAD, LUXE]),
  C("seminar", "Business Seminars", "बिज़नेस सेमिनार", "🎤", "Business Seminar", "The Growth Mindset Seminar", "Practical ideas for growing a modern business", [LEAD, ROYAL, NIGHT]),
  C("leadership", "Leadership Meetings", "लीडरशिप मीटिंग", "⭐", "Leadership Meeting", "Leaders' Summit", "A closed-door meeting of our leadership team", [LEAD, NIGHT, ROYAL]),
  C("training", "Training Programs", "ट्रेनिंग प्रोग्राम", "📘", "Training Program", "Sales Excellence Training", "A full-day, hands-on training program", [LEAD, LUXE, ROSE]),
  C("launch", "Product Launches", "प्रोडक्ट लॉन्च", "🚀", "Product Launch", "The Launch Evening", "Be the first to see what we have been building", [NIGHT, ROYAL, ROSE]),
  C("presentation", "Business Presentations", "बिज़नेस प्रेज़ेंटेशन", "📊", "Business Presentation", "Business Plan Presentation", "A clear look at the plan, the numbers and the road ahead", [LEAD, ROSE, LUXE]),
  C("networking", "Networking Events", "नेटवर्किंग इवेंट", "🥂", "Networking Event", "Founders' Networking Evening", "Meet entrepreneurs, partners and friends", [NIGHT, ROSE, LUXE]),
  C("resort", "Hotel and Resort Meetings", "होटल और रिज़ॉर्ट मीटिंग", "🏨", "Resort Meeting", "Leadership Retreat", "Two days of strategy, rest and reconnection", [LUXE, ROYAL, ROSE]),
  C("opening", "Grand Openings", "भव्य उद्घाटन", "🎀", "Grand Opening", "Grand Opening Ceremony", "Join us as we open our doors", [ROYAL, ROSE, LUXE], "You are warmly invited to the"),
  C("private", "Private Gatherings", "निजी आयोजन", "🕯️", "Private Gathering", "An Evening Together", "A private gathering of close friends and partners", [ROSE, LUXE, NIGHT], "You are warmly invited to"),
  C("workshop", "Workshops and Conferences", "वर्कशॉप और कॉन्फ़्रेंस", "🧭", "Workshop · Conference", "Future of Work Conference", "Talks, workshops and conversations with experts", [LEAD, LUXE, NIGHT]),
  C("custom", "Custom Invitations", "अपनी invitation", "✨", "Invitation", "Your Event Title", "A line about your event", [ROSE, NIGHT, ROYAL, LUXE, LEAD], "You are cordially invited to"),
];

export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id);
