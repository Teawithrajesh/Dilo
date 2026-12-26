"use client";

// In-browser demo state. Nothing is sent anywhere. A page refresh resets everything
// except which demo person you picked (kept for this browser tab only).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as seed from "./data";
import { isBirthdayToday, todayKey, validBirthday, type Birthday } from "@/lib/birthday";
import { PAYMENT_BLOCKED, findPaymentDetails } from "@/lib/paymentGuard";
import type { Activity, Community, CommunityType, Contribution, DemoEvent, InviteLink, Membership, ModerationAction, Notice, Person, PersonId, Priority, Report, ReportReason, ReportTarget, Role, Wish, WishBoxItem, WishBoxOccasion, Circle } from "./data";
import type { CelebrationSlug } from "@/lib/celebrations";
import { can } from "@/lib/permissions";
import { validCity } from "@/lib/cities";
import { authEnabled, demoAllowed, getSession, rpc, db, signOut as authSignOut, type AuthResult } from "@/lib/auth";
import { loadAll, rememberToken, type Snapshot } from "@/lib/real/load";
import { removePhoto, uploadPhoto } from "@/lib/real/photos";

const SESSION_KEY = "dilo-demo-person";
const INVITE_DAYS = 7;

type JoinRequest = { communityId: string; personId: PersonId; note?: string; requestId?: string };

/** A group thank-you card, made automatically when a wish comes true. Only people who tapped "I gave" are on it. */
export type ThankCard = {
  wishId: string;
  eventId: string;
  eventTitle: string;
  eventKind: DemoEvent["kind"];
  wishTitle: string;
  /** Who receives the card first: the person the celebration is for, or the organiser on their behalf. */
  recipient: PersonId;
  /** Centre of the card: the wish person's name and photo (their profile photo, or the celebration photo). */
  centerName: string;
  centerPhoto?: string;
  /** Photos only for givers who agreed; anonymous givers appear as "A well-wisher" with no photo. */
  givers: { key: string; name: string; initial: string; photo?: string; personId?: PersonId }[];
  at: number;
};

export type DreamCameTrue = { id: string; kind: "wish" | "goal"; title: string; eventId: string; eventTitle: string; eventKind: DemoEvent["kind"]; communityName: string; at: number };

export type InviteCheck =
  | { ok: true; link: InviteLink; community: Community }
  | { ok: false; reason: "not-found" | "expired" | "revoked" | "used-up"; community?: Community };

export type Result = { ok: true } | { ok: false; error: string };
/** On the live site an action waits for the database, so callers always `await` the answer. */
type Res<T> = T | Promise<T>;
const SOON: Result = { ok: false, error: "This part is coming soon in the real app. 🙏" };

type DemoState = {
  ready: boolean;
  /** True when a real account is signed in on the live site: data comes from the database, not the demo. */
  live: boolean;
  me: Person | null;
  signIn: (id: PersonId) => void;
  signOut: () => void;
  // reading
  community: (id: string) => Community | undefined;
  roleIn: (communityId: string) => Role | null;
  roleOf: (communityId: string, personId: PersonId) => Role | null;
  members: (communityId: string) => (Membership & { person: Person })[];
  myCommunities: Community[];
  memberCount: (communityId: string) => number;
  event: (id: string) => DemoEvent | undefined;
  eventsIn: (communityId: string) => DemoEvent[];
  myUpcoming: DemoEvent[];
  /** Send a quick "Happy birthday" to someone whose birthday is today (once a day). */
  wishBirthday: (personId: PersonId) => Result;
  wishedBirthday: (personId: PersonId) => boolean;
  /** Birthdays for my calendar: my own, plus people in my communities who chose to share theirs. */
  calendarBirthdays: { personId: PersonId; name: string; d: number; m: number; mine: boolean }[];
  myInvites: { community: Community; from: Person; requested: boolean }[];
  requestsFor: (communityId: string) => Person[];
  /** What the person wrote when asking to join ("Priya's sister-in-law"). Shown to approvers only. */
  joinNoteFor: (communityId: string, personId: PersonId) => string | undefined;
  /** My private label for someone ("Chachi"). Only I see it. */
  relationOf: (personId: PersonId) => string | undefined;
  setRelation: (personId: PersonId, label: string) => Result;
  hasRequested: (communityId: string) => boolean;
  linksFor: (communityId: string) => InviteLink[];
  checkInvite: (code: string) => InviteCheck;
  myNotices: Notice[];
  unread: number;
  // actions
  createCommunity: (input: { name: string; type: CommunityType; description: string; gradient: string; coverImage?: string; photo?: string; circle?: Circle; city?: string }) => Res<string | { error: string }>;
  /** My own column for a community on Home (mother's side / father's side / friends / other). Only I see it. */
  circleOf: (communityId: string) => Circle;
  setCircle: (communityId: string, circle: Circle) => void;
  setCommunityImages: (communityId: string, images: { coverImage?: string; photo?: string }) => Res<Result>;
  createEvent: (input: { communityId: string; kind: CelebrationSlug; title: string; date: string; goal: number; dream: string; photo?: string; invitation?: string; forPerson?: PersonId; surprise?: boolean }) => Res<{ ok: true; id: string } | { ok: false; error: string }>;
  revealSurprise: (eventId: string) => Res<Result>;
  /** Is this celebration a surprise that is still hidden from its person? */
  isHiddenSurprise: (e: DemoEvent) => boolean;
  wishBoxOf: (personId: PersonId) => WishBoxItem[];
  addToWishBox: (w: { title: string; occasion: WishBoxOccasion }) => Result;
  removeFromWishBox: (id: string) => void;
  setEventImages: (eventId: string, images: { photo?: string; invitation?: string }) => Res<Result>;
  createInvite: (communityId: string) => Res<InviteLink | null>;
  revokeInvite: (code: string) => void;
  requestToJoin: (communityId: string, viaCode?: string, note?: string) => Res<Result>;
  decide: (communityId: string, personId: PersonId, approve: boolean) => Res<Result>;
  setRole: (communityId: string, personId: PersonId, role: Role) => Res<Result>;
  removeMember: (communityId: string, personId: PersonId) => Res<Result>;
  leave: (communityId: string) => Res<Result>;
  markAllRead: () => void;
  // Step 6: wishlist, contributions, feed
  isOrganiser: (eventId: string) => boolean;
  wishesFor: (eventId: string) => Wish[];
  addWish: (eventId: string, w: { title: string; cost: number; priority: Priority; link?: string }) => Res<Result>;
  updateWish: (wishId: string, patch: Partial<Pick<Wish, "title" | "cost" | "priority" | "link">>) => Res<Result>;
  moveWish: (wishId: string, dir: -1 | 1) => void;
  toggleFulfilled: (wishId: string) => void;
  contributionsFor: (eventId: string) => (Contribution & { shownName: string; isMine: boolean })[];
  /** "I gave · मैंने दिया": record that I gave. No amount. Optional message, photo and consent to show it on the thank-you card. */
  recordContribution: (eventId: string, c: { wishId?: string; message?: string; anonymous: boolean; photo?: string; showPhoto?: boolean }) => Res<Result>;
  /** The thank-you card for a wish that came true. Only its recipient can open it. */
  thankCard: (wishId: string) => ThankCard | null;
  /** My memory wall (यादों की दीवार): every thank-you card I received, newest first. */
  myThankCards: ThankCard[];
  confirmContribution: (contributionId: string) => Res<Result>;
  removeContribution: (contributionId: string) => Res<Result>;
  feed: (communityId: string) => Activity[];
  /** Wishes and goals that came true, in my communities only, newest first. */
  dreamsCameTrue: DreamCameTrue[];
  // Step 7: profile, privacy, safety, admin
  person: (id: PersonId) => Person;
  updateProfile: (p: { name?: string; bio?: string; photo?: string; birthday?: Birthday | null; shareBirthday?: boolean }) => Res<Result>;
  anonymousByDefault: boolean;
  setAnonymousByDefault: (on: boolean) => void;
  exportMyData: () => object;
  deleteAccount: () => Res<Result>;
  blocked: PersonId[];
  block: (id: PersonId) => void;
  unblock: (id: PersonId) => void;
  report: (r: { communityId: string; target: ReportTarget; summary: string; reason: ReportReason; note?: string }) => Res<Result>;
  reportsFor: (communityId: string) => Report[];
  moderatedCommunities: Community[];
  moderate: (reportId: string, action: "remove" | "dismiss") => Res<Result>;
  isSuspended: (communityId: string) => boolean;
  // platform admin only
  isPlatformAdmin: boolean;
  adminStats: { people: number; communities: number; celebrations: number; records: number; openReports: number };
  allReports: (Report & { communityName: string })[];
  allCommunities: (Community & { members: number; suspended: boolean })[];
  /** Admin only: kind + date of every celebration, for city-wise demand. No titles, names, dreams or amounts. */
  adminCelebrations: { communityId: string; kind: CelebrationSlug; date: string }[];
  setSuspended: (communityId: string, on: boolean) => Res<Result>;
  actions: ModerationAction[];
};

const Ctx = createContext<DemoState | null>(null);

function randomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I to avoid mix-ups
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

function slugify(name: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 30) || "community";
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}

// Live site (dilowish.com): no demo people or sample groups at all; only a real signed-in account has data.
const START = demoAllowed() ? seed : {
  ...seed, people: [], communities: [], memberships: [], inviteLinks: [], notices: [], events: [], wishes: [], contributions: [],
  activity: [], wishBox: [], reports: [],
} as typeof seed;

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [live, setLive] = useState(false);
  const [meId, setMeId] = useState<PersonId | null>(null);
  const [people, setPeople] = useState<Person[]>(START.people);
  const [cards, setCards] = useState<Snapshot["cards"]>({});
  const [communities, setCommunities] = useState<Community[]>(START.communities);
  const [memberships, setMemberships] = useState<Membership[]>(START.memberships);
  const [links, setLinks] = useState<InviteLink[]>(START.inviteLinks);
  const [requests, setRequests] = useState<JoinRequest[]>([]);
  const [notices, setNotices] = useState<Notice[]>(START.notices);
  const [events, setEvents] = useState<DemoEvent[]>(START.events);
  const [wishes, setWishes] = useState<Wish[]>(START.wishes);
  const [contribs, setContribs] = useState<Contribution[]>(START.contributions);
  const [activity, setActivity] = useState<Activity[]>(START.activity);
  type ProfileEdit = { name?: string; bio?: string; photo?: string; birthday?: Birthday; shareBirthday?: boolean };
  // Demo: Amit's birthday is "today" (and shared), so the birthday wishes can be seen in the prototype.
  const [profiles, setProfiles] = useState<Partial<Record<PersonId, ProfileEdit>>>(() => {
    const now = new Date();
    return { amit: { birthday: { d: now.getDate(), m: now.getMonth() + 1 }, shareBirthday: true } };
  });
  const [readBirthdays, setReadBirthdays] = useState<string[]>([]);
  const [bdayWishes, setBdayWishes] = useState<string[]>([]);
  const [wishBox, setWishBox] = useState<WishBoxItem[]>(START.wishBox);
  const [circles, setCircles] = useState<Partial<Record<PersonId, Record<string, Circle>>>>({});
  const [labels, setLabels] = useState<Partial<Record<PersonId, Partial<Record<PersonId, string>>>>>({});
  const [anonDefault, setAnonDefault] = useState<Partial<Record<PersonId, boolean>>>({});
  const [blocks, setBlocks] = useState<{ by: PersonId; who: PersonId }[]>([]);
  const [reports, setReports] = useState<Report[]>(START.reports);
  const [suspended, setSuspendedList] = useState<string[]>([]);
  const [actions, setActions] = useState<ModerationAction[]>([]);

  // A double-tap on a phone fires the same action twice before the screen updates.
  // The same action with the same details within 1 second runs once and returns the first result.
  const recent = useRef(new Map<string, { t: number; r: unknown }>());
  const once = useCallback(<T,>(key: string, fn: () => T): T => {
    const now = Date.now();
    const prev = recent.current.get(key);
    if (prev && now - prev.t < 1000) return prev.r as T;
    const r = fn();
    // Remember only actions that worked, so a corrected retry is never blocked.
    const failed = !!r && typeof r === "object" && (r as unknown as { ok?: boolean }).ok === false;
    if (!failed) recent.current.set(key, { t: now, r });
    return r;
  }, []);

  // Live site, real account: photos picked on this phone stay on this phone until Step 3 (uploads).
  // They are kept here so a reload from the database doesn't drop them.
  const extras = useRef<Record<string, { photo?: string; invitation?: string; coverImage?: string; gradient?: string }>>({});
  const keep = (id: string, e: { photo?: string; invitation?: string; coverImage?: string; gradient?: string }) => {
    const clean = Object.fromEntries(Object.entries(e).filter(([, v]) => v));
    extras.current[id] = { ...extras.current[id], ...clean };
  };

  const apply = useCallback((uid: string, v: Snapshot) => {
    const imgs = extras.current;
    const merge = <T extends { id: string }>(list: T[]) => list.map((x) => ({ ...x, ...imgs[x.id] }));
    setPeople(merge(v.people));
    setCommunities(merge(v.communities));
    setMemberships(v.memberships);
    setEvents(merge(v.events));
    setWishes(v.wishes);
    setContribs(v.contribs);
    setNotices(v.notices);
    setActivity(v.activity);
    setBlocks(v.blocked.map((who) => ({ by: uid, who })));
    setLinks(v.links);
    setCards(v.cards);
    setRequests(v.requests);
    setProfiles({ [uid]: { birthday: v.mine.birthday, shareBirthday: v.mine.shareBirthday } });
    setAnonDefault({ [uid]: v.mine.anonymousDefault });
  }, []);

  /** Live site: fetch everything I may see again. Returns an error message, or null when it worked. */
  const reload = useCallback(async (uid: string) => {
    const r = await loadAll(uid);
    if (r.ok) apply(uid, r.value);
    return r.ok ? null : r.error;
  }, [apply]);

  const toDemo = useCallback(() => {
    setLive(false);
    setMeId(null);
    setPeople(START.people);
    setCommunities(START.communities);
    setMemberships(START.memberships);
    setEvents(START.events);
    setWishes(START.wishes);
    setContribs(START.contributions);
    setNotices(START.notices);
    setActivity(START.activity);
    setBlocks([]);
    setLinks(START.inviteLinks);
    setCards({});
    setRequests([]);
    setProfiles({});
    extras.current = {};
  }, []);

  const wasLive = useRef(false);
  useEffect(() => {
    let alive = true;
    // A real login (live site only) wins over the demo people. Otherwise: the demo person picked in this tab.
    const sync = async () => {
      const s = authEnabled() ? await getSession() : null;
      if (!alive) return;
      if (s) {
        wasLive.current = true;
        setLive(true);
        setMeId(s.user.id);
        await reload(s.user.id);
      } else {
        if (wasLive.current) { wasLive.current = false; toDemo(); }
        try {
          const saved = sessionStorage.getItem(SESSION_KEY) as PersonId | null;
          if (saved && START.people.some((p) => p.id === saved)) setMeId(saved);
        } catch {
          /* storage blocked: stay signed out */
        }
      }
      if (alive) setReady(true);
    };
    sync();
    // Signing in or out on /login/ (or in another tab) switches between the real app and the demo.
    const onAuth = () => { setReady(false); sync(); };
    // Coming back to the app: fetch what others changed meanwhile.
    const onShow = async () => {
      if (document.visibilityState !== "visible") return;
      const s = authEnabled() ? await getSession() : null;
      if (s && alive) reload(s.user.id);
    };
    window.addEventListener("dilo-auth", onAuth);
    window.addEventListener("storage", onAuth);
    document.addEventListener("visibilitychange", onShow);
    return () => {
      alive = false;
      window.removeEventListener("dilo-auth", onAuth);
      window.removeEventListener("storage", onAuth);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [reload, toDemo]);

  const signIn = useCallback((id: PersonId) => {
    if (live || !demoAllowed()) return; // a real account is signed in, or the live site (no demo people)
    setMeId(id);
    try { sessionStorage.setItem(SESSION_KEY, id); } catch { /* ignore */ }
    // A new member gets the founder's welcome letter (by email from Phase 2; in the app for now).
    let welcomed = false;
    try { welcomed = sessionStorage.getItem(`dilo-welcomed-${id}`) === "1"; sessionStorage.setItem(`dilo-welcomed-${id}`, "1"); } catch { /* ignore */ }
    if (!welcomed) {
      setNotices((n) =>
        n.some((x) => x.personId === id && x.href === "/letter/")
          ? n
          : [{ id: `welcome-${id}`, personId: id, text: "📩 A welcome letter from Rajesh Kumar, founder of DILO Wish. Tap to read.", when: "Just now", read: false, href: "/letter/" }, ...n],
      );
    }
  }, []);

  const signOut = useCallback(() => {
    if (live) { toDemo(); void authSignOut(); return; }
    setMeId(null);
    try { sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
  }, [live, toDemo]);

  const value = useMemo<DemoState>(() => {
    const person = (id: PersonId): Person => {
      const base = people.find((p) => p.id === id) ?? { id, name: "A member", short: "Member", label: "Member", blurb: "", gradient: "from-violet to-pink" };
      const o = profiles[id] ?? {};
      const name = o.name?.trim() || base.name;
      return { ...base, ...o, name, short: o.name?.trim() ? name.split(" ")[0] : base.short };
    };
    const me = meId ? person(meId) : null;
    const community = (id: string) => communities.find((c) => c.id === id);
    const roleOf = (cid: string, pid: PersonId) => memberships.find((m) => m.communityId === cid && m.personId === pid)?.role ?? null;
    const roleIn = (cid: string) => (meId ? roleOf(cid, meId) : null);
    const myCommunities = communities.filter((c) => roleIn(c.id) !== null);
    const today = new Date().toISOString().slice(0, 10);
    // Birthday wishes for people who share a community with me and chose to share their birthday.
    const day = todayKey();
    const birthdayNotices: Notice[] = !meId ? [] : people
      .filter((p) => p.id !== meId && !p.platformAdmin)
      .filter((p) => { const o = profiles[p.id]; return !!o?.shareBirthday && isBirthdayToday(o.birthday); })
      .filter((p) => memberships.some((m) => m.personId === p.id && memberships.some((x) => x.personId === meId && x.communityId === m.communityId)))
      .map((p) => {
        const id = `bday-${p.id}-${day}`;
        const rel = labels[meId]?.[p.id];
        return { id, personId: meId, text: `🎂 आज ${person(p.id).name}${rel ? ` (${rel})` : ""} का जन्मदिन है! उन्हें बधाई दें।`, when: "Today", read: readBirthdays.includes(id) };
      });
    const myNotices = [...birthdayNotices, ...notices.filter((n) => n.personId === meId)];
    // Progress = wishes that came true. DILO records who gave, never how much.
    const progressFor = (eid: string) => {
      const ws = wishes.filter((w) => w.eventId === eid);
      const givers = new Set(contribs.filter((c) => c.eventId === eid).map((c) => (c.personId === "sample" ? `s:${c.sampleName}` : c.personId))).size;
      return { wishesTotal: ws.length, wishesDone: ws.filter((w) => w.fulfilled).length, givers };
    };
    // A surprise stays hidden from the person it is for until the organiser reveals it.
    const hiddenFromMe = (e: DemoEvent) => !!e.surprise && !e.revealedAt && !!meId && e.forPerson === meId;
    const hiddenEventIds = new Set(events.filter(hiddenFromMe).map((e) => e.id));
    const liveEvents = events.filter((e) => !e.removed && !hiddenFromMe(e)).map((e) => ({ ...e, ...progressFor(e.id) }));
    const findEvent = (eid: string) => liveEvents.find((e) => e.id === eid);
    const isOrganiser = (eid: string) => {
      const e = findEvent(eid);
      if (!e || !meId) return false;
      const r = roleOf(e.communityId, meId);
      return r !== null && e.forPerson !== meId && (e.createdBy === meId || r === "owner" || r === "admin");
    };
    const organisersOf = (e: DemoEvent) =>
      memberships
        .filter((m) => m.communityId === e.communityId && (m.personId === e.createdBy || m.role === "owner" || m.role === "admin"))
        .map((m) => m.personId);
    const log = (communityId: string, text: string, eventId?: string) =>
      setActivity((a) => [{ id: `a-${Date.now()}-${a.length}`, communityId, text, when: "Just now", eventId }, ...a]);
    const recipientOf = (e: DemoEvent): PersonId | undefined => e.forPerson ?? e.createdBy;
    const allDone = (eid: string, ws: Wish[]) => { const list = ws.filter((w) => w.eventId === eid); return list.length > 0 && list.every((w) => w.fulfilled); };
    const cardFor = (w: Wish): ThankCard | null => {
      const e = findEvent(w.eventId);
      const to = e && recipientOf(e);
      if (!e || !w.fulfilled || !to) return null;
      // Givers for this wish; if nobody chose this wish, the people who gave for the celebration in general.
      const fromDb = live ? cards[w.id] : undefined;
      if (fromDb) {
        const fp0 = e.forPerson ? person(e.forPerson) : undefined;
        return { wishId: w.id, eventId: e.id, eventTitle: e.title, eventKind: e.kind, wishTitle: w.title, recipient: to, centerName: fp0?.short ?? e.title, centerPhoto: fp0?.photo ?? e.photo, givers: fromDb, at: w.fulfilledAt ?? 0 };
      }
      let recs = contribs.filter((c) => c.eventId === e.id && c.wishId === w.id);
      if (!recs.length) recs = contribs.filter((c) => c.eventId === e.id && !c.wishId);
      const seen = new Set<string>();
      const givers = recs.flatMap((c) => {
        const key = c.personId === "sample" ? `s:${c.sampleName}` : c.personId;
        if (seen.has(key)) return [];
        seen.add(key);
        if (c.anonymous) return [{ key: `${key}:${c.id}`, name: "A well-wisher", initial: "♥" }];
        const name = c.personId === "sample" ? c.sampleName ?? "Guest" : person(c.personId).short;
        const photo = c.showPhoto ? c.photo ?? (c.personId !== "sample" ? person(c.personId).photo : undefined) : undefined;
        return [{ key, name, initial: name.trim()[0]?.toUpperCase() ?? "♥", photo, ...(c.personId !== "sample" ? { personId: c.personId } : {}) }];
      });
      const fp = e.forPerson ? person(e.forPerson) : undefined;
      return { wishId: w.id, eventId: e.id, eventTitle: e.title, eventKind: e.kind, wishTitle: w.title, recipient: to, centerName: fp?.short ?? e.title, centerPhoto: fp?.photo ?? e.photo, givers, at: w.fulfilledAt ?? 0 };
    };

    const ownersOf = (cid: string) => memberships.filter((m) => m.communityId === cid && m.role === "owner");
    const shares = (pid: PersonId) => !!meId && memberships.some((m) => m.personId === pid && memberships.some((x) => x.personId === meId && x.communityId === m.communityId));

    const notify = (personIds: PersonId[], text: string, href?: string) =>
      setNotices((n) => [
        ...personIds.map((pid, i) => ({ id: `n-${Date.now()}-${i}-${pid}`, personId: pid, text, when: "Just now", read: false, ...(href ? { href } : {}) })),
        ...n,
      ]);
    const approversOf = (cid: string) =>
      memberships.filter((m) => m.communityId === cid && can.approveMembers(m.role)).map((m) => m.personId);

    const checkInvite = (code: string): InviteCheck => {
      const link = links.find((l) => l.code === code.trim().toUpperCase());
      if (!link) return { ok: false, reason: "not-found" };
      const c = community(link.communityId);
      if (!c) return { ok: false, reason: "not-found" };
      if (link.revoked) return { ok: false, reason: "revoked", community: c };
      if (link.expiresAt < Date.now()) return { ok: false, reason: "expired", community: c };
      if (link.uses >= link.maxUses) return { ok: false, reason: "used-up", community: c };
      return { ok: true, link, community: c };
    };

    const lastOwnerRule = (cid: string, pid: PersonId, self: boolean): string | null => {
      const target = roleOf(cid, pid);
      if (!target) return self ? "You aren't a member." : "That person isn't a member.";
      if (target === "owner" && ownersOf(cid).length <= 1)
        return self ? "You're the last owner, so you can't leave yet." : "The last owner can't be removed.";
      return null;
    };

    // Live site: run the database call, then fetch fresh data so every screen shows the truth.
    const run = async (call: Promise<AuthResult<unknown>>): Promise<Result> => {
      const r = await call;
      if (meId) await reload(meId);
      return r.ok ? { ok: true } : { ok: false, error: r.error };
    };

    // Live site: a newly picked photo (data:/blob: link) goes to Storage; its path is saved on the row; the old file is removed.
    const isNew = (src?: string) => !!src && /^(data|blob):/.test(src);
    const savePhotos = async (folder: string, table: string, id: string, items: { kind: string; src?: string; column: string; old?: string }[]): Promise<Result> => {
      const body: Record<string, string> = {};
      let error: string | null = null;
      for (const it of items) {
        if (!isNew(it.src)) continue;
        const u = await uploadPhoto(folder, it.kind, it.src!);
        if (u.ok) body[it.column] = u.path; else error = u.error;
      }
      if (Object.keys(body).length) {
        const r = await db<unknown[]>(`${table}?id=eq.${id}`, { method: "PATCH", body, prefer: "return=representation" });
        if (!r.ok || !r.value?.length) {
          Object.values(body).forEach(removePhoto);
          return { ok: false, error: r.ok ? "You can't change this photo." : r.error };
        }
        for (const it of items) if (body[it.column]) removePhoto(it.old);
      }
      return error ? { ok: false, error } : { ok: true };
    };

    return {
      ready,
      live,
      me,
      signIn,
      signOut,
      community,
      roleIn,
      roleOf,
      members: (cid) =>
        memberships.filter((m) => m.communityId === cid).map((m) => ({ ...m, person: person(m.personId) })),
      myCommunities,
      memberCount: (cid) => memberships.filter((m) => m.communityId === cid).length + (seed.extraMemberCounts[cid] ?? 0),
      event: (id) => findEvent(id),
      eventsIn: (cid) => liveEvents.filter((e) => e.communityId === cid),
      calendarBirthdays: !meId ? [] : people
        .filter((p) => !p.platformAdmin)
        .map((p) => ({ p, o: profiles[p.id] }))
        .filter(({ p, o }) => !!o?.birthday && (p.id === meId || (!!o.shareBirthday && shares(p.id))))
        .map(({ p, o }) => ({ personId: p.id, name: person(p.id).name, d: o!.birthday!.d, m: o!.birthday!.m, mine: p.id === meId })),
      wishedBirthday: (pid) => !!meId && bdayWishes.includes(`${meId}>${pid}@${today}`),
      wishBirthday: (pid) => {
        if (!meId || pid === meId || !shares(pid)) return { ok: false, error: "You can only wish people in your communities." };
        const key = `${meId}>${pid}@${today}`;
        if (bdayWishes.includes(key)) return { ok: true };
        setBdayWishes((w) => [...w, key]);
        if (live) return { ok: true }; // live: saved on this phone only for now
        notify([pid], `🎂 ${person(meId).name} wished you a happy birthday! · जन्मदिन मुबारक!`);
        return { ok: true };
      },
      myUpcoming: liveEvents
        .filter((e) => roleIn(e.communityId) !== null && e.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date)),
      myInvites: seed.invites
        .filter((i) => i.personId === meId && roleIn(i.communityId) === null)
        .map((i) => ({
          community: community(i.communityId)!,
          from: person(i.from),
          requested: requests.some((r) => r.communityId === i.communityId && r.personId === meId),
        })),
      requestsFor: (cid) => requests.filter((r) => r.communityId === cid).map((r) => person(r.personId)),
      joinNoteFor: (cid, pid) => (can.approveMembers(roleIn(cid)) ? requests.find((r) => r.communityId === cid && r.personId === pid)?.note : undefined),
      relationOf: (pid) => (meId ? labels[meId]?.[pid] : undefined),
      setRelation: (pid, label) => {
        if (!meId) return { ok: false, error: "Not signed in." };
        if (pid === meId) return { ok: false, error: "That's you. 🙂" };
        const t = label.trim();
        if (t.length > 24) return { ok: false, error: "Please keep it short (up to 24 characters)." };
        if (findPaymentDetails(t)) return { ok: false, error: PAYMENT_BLOCKED };
        setLabels((all) => {
          const mine = { ...(all[meId] ?? {}) };
          if (t) mine[pid] = t; else delete mine[pid];
          return { ...all, [meId]: mine };
        });
        return { ok: true };
      },
      hasRequested: (cid) => requests.some((r) => r.communityId === cid && r.personId === meId),
      linksFor: (cid) => links.filter((l) => l.communityId === cid),
      checkInvite,
      myNotices,
      unread: myNotices.filter((n) => !n.read).length,

      createCommunity: ({ name, type, description, gradient, coverImage, photo, circle, city }) => once(`createCommunity:${meId}:${name.trim()}`, () => {
        if (findPaymentDetails(name, description)) return { error: PAYMENT_BLOCKED };
        if (!validCity(city)) return { error: "Please pick a city from the list." };
        if (live) return (async () => {
          const r = await rpc<string>("create_community", { p_name: name.trim(), p_type: type, p_description: description.trim() || null, p_city: city || null });
          if (!r.ok) return { error: r.error };
          keep(r.value, { gradient });
          const saved = await savePhotos(`c/${r.value}`, "communities", r.value, [{ kind: "cover", src: coverImage, column: "cover_path" }, { kind: "photo", src: photo, column: "photo_path" }]);
          if (!saved.ok) keep(r.value, { coverImage, photo }); // still shown on this phone; can be added again later
          if (meId && circle) setCircles((all) => ({ ...all, [meId]: { ...(all[meId] ?? {}), [r.value]: circle } }));
          if (meId) await reload(meId);
          return r.value;
        })();
        const id = slugify(name);
        if (meId && circle) setCircles((all) => ({ ...all, [meId]: { ...(all[meId] ?? {}), [id]: circle } }));
        setCommunities((c) => [...c, { id, name: name.trim(), type, description: description.trim(), gradient, coverImage, photo, ...(city ? { city } : {}) }]);
        if (meId) setMemberships((m) => [...m, { communityId: id, personId: meId, role: "owner" }]);
        return id;
      }),

      circleOf: (cid) => {
        const mine = meId ? circles[meId]?.[cid] : undefined;
        if (mine) return mine;
        const t = community(cid)?.type;
        return t === "Friends" ? "friends" : t === "Family" ? "paternal" : "other";
      },
      setCircle: (cid, circle) => { if (meId && roleIn(cid) !== null) setCircles((all) => ({ ...all, [meId]: { ...(all[meId] ?? {}), [cid]: circle } })); },

      setCommunityImages: (cid, images) => {
        if (!can.editCommunity(roleIn(cid))) return { ok: false, error: "Only owners and admins can change the photos." };
        // Live: the photo shows only once it is really saved (no local copy that other members can't see).
        if (live) return (async () => {
          const c = community(cid);
          const r = await savePhotos(`c/${cid}`, "communities", cid, [
            { kind: "cover", src: images.coverImage, column: "cover_path", old: c?.coverPath },
            { kind: "photo", src: images.photo, column: "photo_path", old: c?.photoPath },
          ]);
          if (meId) await reload(meId);
          return r;
        })();
        setCommunities((c) => c.map((x) => (x.id === cid ? { ...x, ...images } : x)));
        return { ok: true };
      },

      createEvent: ({ communityId, kind, title, date, goal, dream, photo, invitation, forPerson, surprise }) => once(`createEvent:${meId}:${communityId}:${title.trim()}:${date}`, () => {
        if (!meId || !can.createEvent(roleIn(communityId))) return { ok: false, error: "Join this community before adding a celebration." };
        if (findPaymentDetails(title, dream)) return { ok: false, error: PAYMENT_BLOCKED };
        if (forPerson && roleOf(communityId, forPerson) === null) return { ok: false, error: "Please choose someone from this community." };
        if (surprise && !forPerson) return { ok: false, error: "Choose who the surprise is for." };
        if (surprise && forPerson === meId) return { ok: false, error: "You can't plan a surprise for yourself. 🙂" };
        if (live) return (async () => {
          const r = await rpc<string>("create_event", { p_community: communityId, p_kind: kind, p_title: title.trim(), p_date: date, p_dream: dream.trim(), p_goal: goal, p_for: forPerson ?? null, p_surprise: !!surprise });
          if (!r.ok) return { ok: false as const, error: r.error };
          const saved = await savePhotos(`e/${r.value}`, "events", r.value, [{ kind: "photo", src: photo, column: "photo_path" }, { kind: "card", src: invitation, column: "invitation_path" }]);
          if (!saved.ok) keep(r.value, { photo, invitation });
          await reload(meId);
          return { ok: true as const, id: r.value };
        })();
        const id = slugify(title);
        setEvents((e) => [...e, { id, communityId, kind, title: title.trim(), date, goal, recorded: 0, wishes: 0, dream: dream.trim(), createdBy: meId, photo, invitation, forPerson, surprise: !!surprise }]);
        // Every member of the community hears about it (except the person who added it, and the surprise person).
        const others = memberships.filter((m) => m.communityId === communityId && m.personId !== meId && !(surprise && m.personId === forPerson)).map((m) => m.personId);
        const when = new Date(date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
        notify(
          others,
          surprise
            ? `🤫 Surprise for ${person(forPerson!).short}! ${person(meId).short} added ${title.trim()} on ${when}. Please don't tell them.`
            : `${person(meId).short} added a new celebration in ${community(communityId)?.name}: ${title.trim()} on ${when}.`,
          `/event/?id=${id}`,
        );
        log(communityId, `${person(meId).short} created ${title.trim()}.`, id);
        return { ok: true, id };
      }),

      revealSurprise: (eid) => once(`reveal:${eid}`, () => {
        const e = events.find((x) => x.id === eid);
        if (!e || !e.surprise || e.revealedAt) return { ok: false, error: "This isn't a hidden surprise." };
        if (!isOrganiser(eid)) return { ok: false, error: "Only the organiser can reveal the surprise." };
        if (live) return run(rpc("reveal_surprise", { p_event: eid }));
        setEvents((list) => list.map((x) => (x.id === eid ? { ...x, revealedAt: Date.now() } : x)));
        if (e.forPerson) notify([e.forPerson], `🎁 Surprise! Your family planned ${e.title} for you. Tap to see it. ❤️`, `/event/?id=${eid}`);
        const ready = wishes.filter((w) => w.eventId === eid && w.fulfilled);
        if (e.forPerson && ready.length) notify([e.forPerson], `💌 ${ready.length === 1 ? "A thank-you card is" : `${ready.length} thank-you cards are`} waiting for you on your memory wall.`, "/profile/#memories");
        log(e.communityId, `🎁 The surprise ${e.title} was revealed!`, eid);
        return { ok: true };
      }),
      isHiddenSurprise: (e) => !!e.surprise && !e.revealedAt,

      wishBoxOf: (pid) => (pid === meId || shares(pid) ? wishBox.filter((w) => w.personId === pid) : []),
      addToWishBox: ({ title, occasion }) => {
        if (!meId) return { ok: false, error: "Not signed in." };
        const t = title.trim();
        if (!t) return { ok: false, error: "Please write your dream." };
        if (t.length > 80) return { ok: false, error: "Please keep it under 80 characters." };
        if (findPaymentDetails(t)) return { ok: false, error: PAYMENT_BLOCKED };
        if (wishBox.filter((w) => w.personId === meId).length >= 8) return { ok: false, error: "Your Wish Box can hold 8 dreams. Remove one first." };
        setWishBox((list) => [...list, { id: `wb-${Date.now()}`, personId: meId, title: t, occasion }]);
        return { ok: true };
      },
      removeFromWishBox: (id) => setWishBox((list) => list.filter((w) => !(w.id === id && w.personId === meId))),

      setEventImages: (eventId, images) => {
        if (live) return (async () => {
          const e = events.find((x) => x.id === eventId);
          if (!e || !isOrganiser(eventId)) return { ok: false as const, error: "Only the organisers of this celebration can change its photos." };
          const r = await savePhotos(`e/${eventId}`, "events", eventId, [
            { kind: "photo", src: images.photo, column: "photo_path", old: e.photoPath },
            { kind: "card", src: images.invitation, column: "invitation_path", old: e.invitationPath },
          ]);
          if (meId) await reload(meId);
          return r;
        })();
        setEvents((e) => e.map((x) => (x.id === eventId && roleIn(x.communityId) !== null ? { ...x, ...images } : x)));
        return { ok: true };
      },

      createInvite: (cid) => once(`createInvite:${meId}:${cid}`, () => {
        if (!meId || !can.invite(roleIn(cid))) return null;
        if (live) return (async () => {
          const r = await rpc<string>("create_invite", { p_community: cid, p_days: INVITE_DAYS });
          if (!r.ok) return null;
          await rememberToken(r.value);
          await reload(meId);
          return null;
        })();
        const link: InviteLink = { code: randomCode(), communityId: cid, createdBy: meId, expiresAt: Date.now() + INVITE_DAYS * 86_400_000, revoked: false, maxUses: 20, uses: 0 };
        setLinks((l) => [link, ...l]);
        return link;
      }),

      revokeInvite: (code) => {
        if (live) {
          const l = links.find((x) => x.code === code && can.invite(roleIn(x.communityId)));
          if (l?.id) void run(rpc("revoke_invite", { p_link: l.id }));
          return;
        }
        setLinks((l) => l.map((x) => (x.code === code && can.invite(roleIn(x.communityId)) ? { ...x, revoked: true } : x)));
      },

      requestToJoin: (cid, viaCode, note) => once(`requestToJoin:${meId}:${cid}`, () => {
        if (!meId) return { ok: false, error: "Please sign in first." };
        if (live) {
          if (!viaCode) return { ok: false, error: "Please open the invite link you were sent." };
          return run(rpc("request_to_join", { p_token: viaCode.trim(), p_note: note?.trim() || null }));
        }
        if (roleIn(cid) !== null) return { ok: false, error: "You're already a member." };
        if (requests.some((r) => r.communityId === cid && r.personId === meId)) return { ok: false, error: "Your request is already waiting." };
        const n = note?.trim() || undefined;
        if (n && n.length > 120) return { ok: false, error: "Please keep it under 120 characters." };
        if (findPaymentDetails(n)) return { ok: false, error: PAYMENT_BLOCKED };
        if (viaCode) {
          const check = checkInvite(viaCode);
          if (!check.ok || check.community.id !== cid) return { ok: false, error: "This invite link isn't valid any more." };
          setLinks((l) => l.map((x) => (x.code === check.link.code ? { ...x, uses: x.uses + 1 } : x)));
        }
        setRequests((r) => [...r, { communityId: cid, personId: meId, note: n }]);
        const name = community(cid)?.name ?? "the community";
        notify([meId], `Your request to join ${name} was sent. An admin will review it.`);
        notify(approversOf(cid), n ? `${person(meId).name} asked to join ${name}: "${n}"` : `${person(meId).name} asked to join ${name}.`);
        return { ok: true };
      }),

      decide: (cid, pid, approve) => once(`decide:${cid}:${pid}`, () => {
        if (!can.approveMembers(roleIn(cid))) return { ok: false, error: "Only owners, admins and moderators can do this." };
        if (live) {
          const q = requests.find((x) => x.communityId === cid && x.personId === pid);
          if (!q?.requestId) return { ok: false, error: "That request is no longer waiting." };
          return run(rpc("decide_request", { p_request: q.requestId, p_approve: approve }));
        }
        if (!requests.some((r) => r.communityId === cid && r.personId === pid)) return { ok: false, error: "That request is no longer waiting." };
        setRequests((r) => r.filter((x) => !(x.communityId === cid && x.personId === pid)));
        const name = community(cid)?.name ?? "the community";
        if (approve) {
          const existing = memberships.filter((m) => m.communityId === cid && m.personId !== meId).map((m) => m.personId);
          setMemberships((m) => (m.some((x) => x.communityId === cid && x.personId === pid) ? m : [...m, { communityId: cid, personId: pid, role: "member" }]));
          notify([pid], `Welcome! You are now a member of ${name}.`);
          notify(existing, `${person(pid).name} joined ${name}.`);
          log(cid, `${person(pid).name} joined the community.`);
        } else {
          notify([pid], `Your request to join ${name} was not approved.`);
        }
        return { ok: true };
      }),

      setRole: (cid, pid, role) => once(`setRole:${cid}:${pid}:${role}`, () => {
        const target = roleOf(cid, pid);
        if (!target || !can.changeRole(roleIn(cid), target) || role === "owner") return { ok: false, error: "You can't change this person's role." };
        if (live) return run(rpc("set_role", { p_community: cid, p_user: pid, p_role: role }));
        setMemberships((m) => m.map((x) => (x.communityId === cid && x.personId === pid ? { ...x, role } : x)));
        notify([pid], `You are now a ${role} in ${community(cid)?.name}.`);
        return { ok: true };
      }),

      removeMember: (cid, pid) => once(`removeMember:${cid}:${pid}`, () => {
        const target = roleOf(cid, pid);
        const rule = lastOwnerRule(cid, pid, false);
        if (rule) return { ok: false, error: rule };
        if (!can.remove(roleIn(cid), target!)) return { ok: false, error: "You can't remove this person." };
        if (live) return run(rpc("remove_member", { p_community: cid, p_user: pid }));
        setMemberships((m) => m.filter((x) => !(x.communityId === cid && x.personId === pid)));
        notify([pid], `You were removed from ${community(cid)?.name}.`);
        return { ok: true };
      }),

      leave: (cid) => {
        if (!meId) return { ok: false, error: "Not signed in." };
        const rule = lastOwnerRule(cid, meId, true);
        if (rule) return { ok: false, error: rule };
        if (live) return run(rpc("leave_community", { p_community: cid }));
        setMemberships((m) => m.filter((x) => !(x.communityId === cid && x.personId === meId)));
        return { ok: true };
      },

      markAllRead: () => {
        if (live) void db("notifications?read=eq.false", { method: "PATCH", body: { read: true }, prefer: "return=minimal" });
        setNotices((n) => n.map((x) => (x.personId === meId ? { ...x, read: true } : x)));
        setReadBirthdays((r) => Array.from(new Set([...r, ...birthdayNotices.map((b) => b.id)])));
      },

      isOrganiser,
      wishesFor: (eid) => wishes.filter((w) => w.eventId === eid).sort((a, b) => a.position - b.position),

      addWish: (eid, w) => once(`addWish:${eid}:${w.title.trim()}:${w.cost}`, () => {
        if (!isOrganiser(eid)) return { ok: false, error: "Only the organiser can add wishes." };
        if (!w.title.trim()) return { ok: false, error: "Please name the wish." };
        if (!Number.isInteger(w.cost) || w.cost <= 0) return { ok: false, error: "Please enter the cost in whole rupees." };
        if (findPaymentDetails(w.title, w.link)) return { ok: false, error: PAYMENT_BLOCKED };
        const pos = Math.max(0, ...wishes.filter((x) => x.eventId === eid).map((x) => x.position)) + 1;
        if (live) return run(db("wishes", { method: "POST", body: { event_id: eid, title: w.title.trim(), cost: w.cost, priority: w.priority, link: w.link?.trim() || null, position: pos }, prefer: "return=minimal" }));
        setWishes((list) => [...list, { id: `w-${Date.now()}`, eventId: eid, title: w.title.trim(), cost: w.cost, priority: w.priority, link: w.link?.trim() || undefined, fulfilled: false, position: pos }]);
        const e = findEvent(eid)!;
        log(e.communityId, `${person(meId!).short} added a wish to ${e.title}: ${w.title.trim()}.`, eid);
        return { ok: true };
      }),

      updateWish: (wid, patch) => {
        const w = wishes.find((x) => x.id === wid);
        if (!w || !isOrganiser(w.eventId)) return { ok: false, error: "Only the organiser can edit wishes." };
        if (patch.title !== undefined && !patch.title.trim()) return { ok: false, error: "Please name the wish." };
        if (patch.cost !== undefined && (!Number.isInteger(patch.cost) || patch.cost <= 0)) return { ok: false, error: "Please enter the cost in whole rupees." };
        if (findPaymentDetails(patch.title, patch.link)) return { ok: false, error: PAYMENT_BLOCKED };
        if (live) {
          const body: Record<string, unknown> = {};
          if (patch.title !== undefined) body.title = patch.title.trim();
          if (patch.cost !== undefined) body.cost = patch.cost;
          if (patch.priority !== undefined) body.priority = patch.priority;
          if (patch.link !== undefined) body.link = patch.link.trim() || null;
          return run(db(`wishes?id=eq.${wid}`, { method: "PATCH", body, prefer: "return=minimal" }));
        }
        setWishes((list) => list.map((x) => (x.id === wid ? { ...x, ...patch, title: (patch.title ?? x.title).trim() } : x)));
        return { ok: true };
      },

      moveWish: (wid, dir) => {
        const w = wishes.find((x) => x.id === wid);
        if (!w || !isOrganiser(w.eventId)) return;
        const sorted = wishes.filter((x) => x.eventId === w.eventId).sort((a, b) => a.position - b.position);
        const i = sorted.findIndex((x) => x.id === wid);
        const j = i + dir;
        if (j < 0 || j >= sorted.length) return;
        const a = sorted[i], b = sorted[j];
        if (live) {
          // Swap the two positions in the database, then refresh.
          void Promise.all([
            db(`wishes?id=eq.${a.id}`, { method: "PATCH", body: { position: b.position }, prefer: "return=minimal" }),
            db(`wishes?id=eq.${b.id}`, { method: "PATCH", body: { position: a.position }, prefer: "return=minimal" }),
          ]).then(() => meId && reload(meId));
          setWishes((list) => list.map((x) => (x.id === a.id ? { ...x, position: b.position } : x.id === b.id ? { ...x, position: a.position } : x)));
          return;
        }
        setWishes((list) => list.map((x) => (x.id === a.id ? { ...x, position: b.position } : x.id === b.id ? { ...x, position: a.position } : x)));
      },

      toggleFulfilled: (wid) => once(`toggleFulfilled:${wid}`, () => {
        const w = wishes.find((x) => x.id === wid);
        if (!w || !isOrganiser(w.eventId)) return;
        if (live) { void run(rpc("set_wish_fulfilled", { p_wish: wid, p_on: !w.fulfilled })); return; }
        const next = wishes.map((x) => (x.id === wid ? { ...x, fulfilled: !x.fulfilled, fulfilledAt: x.fulfilled ? undefined : Date.now() } : x));
        setWishes(next);
        if (!w.fulfilled) {
          const e = findEvent(w.eventId)!;
          log(e.communityId, `${w.title} is now covered for ${e.title}. 🎉`, e.id);
          // The thank-you card goes to the wish person first (not to a surprise person before the reveal).
          const to = recipientOf(e);
          const hidden = !!e.surprise && !e.revealedAt && to === e.forPerson;
          if (to && !hidden) notify([to], `💌 "${w.title}" came true! Your thank-you card for everyone who gave is ready.`, `/thanks/?wish=${wid}`);
          if (to && to !== meId && !hidden) notify([meId!], `The thank-you card for "${w.title}" was sent to ${person(to).short}.`);
          if (allDone(e.id, next) && !e.celebrated) {
            setEvents((list) => list.map((x) => (x.id === e.id ? { ...x, celebrated: true, celebratedAt: Date.now() } : x)));
            const all = memberships.filter((m) => m.communityId === e.communityId && !(e.surprise && !e.revealedAt && m.personId === e.forPerson)).map((m) => m.personId);
            notify(all, `🎉 Every wish for ${e.title} came true! DILO की ओर से बधाई — आप सबने मिलकर सपना सच किया।`, `/event/?id=${e.id}`);
            log(e.communityId, `🎉 Every wish for ${e.title} came true!`, e.id);
          }
        }
      }),

      contributionsFor: (eid) => {
        const e = findEvent(eid);
        const org = isOrganiser(eid);
        return contribs
          .filter((c) => c.eventId === eid)
          .map((c) => {
            const isMine = c.personId === meId;
            const realName = c.personId === "sample" ? c.sampleName ?? "Sample guest" : person(c.personId).name;
            // Anonymous: only the contributor and the organiser see the name.
            const shownName = c.anonymous && !isMine && !org ? "Anonymous" : realName;
            const isBlocked = c.personId !== "sample" && blocks.some((b) => b.by === meId && b.who === c.personId);
            return { ...c, shownName, isMine, message: isBlocked ? undefined : c.message };
          })
          .reverse()
          .filter(() => !!e);
      },

      recordContribution: (eid, c) => once(`record:${meId}:${eid}:${c.wishId ?? ""}:${c.message ?? ""}`, () => {
        const e = findEvent(eid);
        if (!e || !meId || roleIn(e.communityId) === null) return { ok: false, error: "Only members can record that they gave." };
        if (c.wishId && !wishes.some((w) => w.id === c.wishId && w.eventId === eid)) return { ok: false, error: "Please choose a wish from this celebration." };
        if (findPaymentDetails(c.message)) return { ok: false, error: PAYMENT_BLOCKED };
        if ((c.message?.trim().length ?? 0) > 120) return { ok: false, error: "Please keep the message under 120 characters." };
        // A photo appears on the card only with consent, and never for an anonymous record.
        const showPhoto = !!c.showPhoto && !c.anonymous;
        if (live) return (async () => {
          // The selfie goes to my own folder, and only if I agreed to show it (never for an anonymous record).
          let path: string | null = null;
          if (showPhoto && isNew(c.photo)) {
            const u = await uploadPhoto(meId, "gift", c.photo!);
            if (!u.ok) return { ok: false as const, error: u.error };
            path = u.path;
          }
          const r = await run(rpc("record_contribution", { p_event: eid, p_wish: c.wishId || null, p_message: c.message?.trim() || null, p_anonymous: c.anonymous, p_photo_path: path, p_show_photo: !!path }));
          if (!r.ok) removePhoto(path);
          return r;
        })();
        setContribs((list) => [...list, { id: `c-${Date.now()}`, eventId: eid, personId: meId, wishId: c.wishId || undefined, message: c.message?.trim() || undefined, photo: showPhoto ? c.photo : undefined, showPhoto, anonymous: c.anonymous, status: "self_reported", when: "Just now" }]);
        const who = c.anonymous ? "Someone" : person(meId).short;
        log(e.communityId, `${who} gave for ${e.title}. 💛`, eid);
        notify(organisersOf(e).filter((p) => p !== meId), `${c.anonymous ? "Someone (anonymous)" : person(meId).name} said "I gave" for ${e.title}. Please confirm when you can.`);
        return { ok: true };
      }),

      confirmContribution: (id) => once(`confirm:${id}`, () => {
        const c = contribs.find((x) => x.id === id);
        if (!c || !isOrganiser(c.eventId)) return { ok: false, error: "Only the organiser can confirm." };
        if (live) return run(rpc("confirm_contribution", { p_contribution: id }));
        setContribs((list) => list.map((x) => (x.id === id ? { ...x, status: "confirmed" } : x)));
        const e = findEvent(c.eventId)!;
        if (c.personId !== "sample") notify([c.personId], `${person(meId!).short} confirmed that you gave for ${e.title}. Thank you!`);
        return { ok: true };
      }),

      removeContribution: (id) => {
        const c = contribs.find((x) => x.id === id);
        if (!c || c.personId !== meId || c.status !== "self_reported") return { ok: false, error: "You can only remove your own record before it's confirmed." };
        if (live) return run(db(`contributions?id=eq.${id}`, { method: "DELETE", prefer: "return=minimal" }));
        setContribs((list) => list.filter((x) => x.id !== id));
        return { ok: true };
      },

      thankCard: (wid) => {
        const w = wishes.find((x) => x.id === wid);
        const card = w ? cardFor(w) : null;
        return card && card.recipient === meId ? card : null;
      },
      myThankCards: wishes
        .map(cardFor)
        .filter((x): x is ThankCard => !!x && x.recipient === meId)
        .sort((a, b) => b.at - a.at),

      feed: (cid) => activity.filter((a) => a.communityId === cid && !(a.eventId && hiddenEventIds.has(a.eventId))),

      dreamsCameTrue: [
        ...wishes
          .filter((w) => w.fulfilled)
          .map((w) => ({ w, e: findEvent(w.eventId) }))
          .filter(({ e }) => e && roleIn(e.communityId) !== null)
          .map(({ w, e }) => ({ id: `wish-${w.id}`, kind: "wish" as const, title: w.title, eventId: e!.id, eventTitle: e!.title, eventKind: e!.kind, communityName: community(e!.communityId)?.name ?? "", at: w.fulfilledAt ?? 0 })),
        ...liveEvents
          .filter((e) => allDone(e.id, wishes) && roleIn(e.communityId) !== null)
          .map((e) => ({ id: `goal-${e.id}`, kind: "goal" as const, title: e.dream, eventId: e.id, eventTitle: e.title, eventKind: e.kind, communityName: community(e.communityId)?.name ?? "", at: e.celebratedAt ?? 0 })),
      ].sort((a, b) => b.at - a.at),

      person,
      updateProfile: ({ name, bio, photo, birthday, shareBirthday }) => {
        if (!meId) return { ok: false, error: "Not signed in." };
        if (name !== undefined && !name.trim()) return { ok: false, error: "Please enter your name." };
        if (birthday && !validBirthday(birthday)) return { ok: false, error: "Please choose a real date for your birthday." };
        if (findPaymentDetails(name, bio)) return { ok: false, error: PAYMENT_BLOCKED };
        if (live) {
          const pub: Record<string, unknown> = {};
          if (name !== undefined) pub.display_name = name.trim().slice(0, 40);
          if (bio !== undefined) pub.bio = bio.trim().slice(0, 140) || null;
          const priv: Record<string, unknown> = {};
          if (birthday === null) Object.assign(priv, { birthday_day: null, birthday_month: null, share_birthday: false });
          else if (birthday) Object.assign(priv, { birthday_day: birthday.d, birthday_month: birthday.m });
          if (shareBirthday !== undefined) priv.share_birthday = !!shareBirthday && (birthday !== null) && !!(birthday ?? profiles[meId]?.birthday);
          return (async () => {
            const calls: Promise<AuthResult<unknown>>[] = [];
            if (Object.keys(pub).length) calls.push(db(`profiles?id=eq.${meId}`, { method: "PATCH", body: pub, prefer: "return=minimal" }));
            if (Object.keys(priv).length) calls.push(db(`profile_private?id=eq.${meId}`, { method: "PATCH", body: priv, prefer: "return=minimal" }));
            const bad = (await Promise.all(calls)).find((r) => !r.ok);
            const pic = isNew(photo) ? await savePhotos(meId, "profiles", meId, [{ kind: "avatar", src: photo, column: "avatar_path", old: person(meId).avatarPath }]) : null;
            await reload(meId);
            if (pic && !pic.ok) return pic;
            return bad && !bad.ok ? { ok: false as const, error: bad.error } : { ok: true as const };
          })();
        }
        setProfiles((p) => {
          const cur: ProfileEdit = { ...p[meId] };
          if (name !== undefined) cur.name = name.trim().slice(0, 40);
          if (bio !== undefined) cur.bio = bio.trim().slice(0, 140);
          if (photo) cur.photo = photo;
          if (birthday === null) { delete cur.birthday; cur.shareBirthday = false; }
          else if (birthday) cur.birthday = { d: birthday.d, m: birthday.m };
          if (shareBirthday !== undefined) cur.shareBirthday = !!shareBirthday && !!cur.birthday;
          return { ...p, [meId]: cur };
        });
        return { ok: true };
      },
      anonymousByDefault: !!(meId && anonDefault[meId]),
      setAnonymousByDefault: (on) => {
        if (!meId) return;
        setAnonDefault((a) => ({ ...a, [meId]: on }));
        if (live) void db(`profile_private?id=eq.${meId}`, { method: "PATCH", body: { anonymous_default: on }, prefer: "return=minimal" });
      },

      exportMyData: () => {
        if (!meId) return {};
        const mine = (pid: PersonId | "sample") => pid === meId;
        return {
          exportedAt: new Date().toISOString(),
          note: "DILO demo data export. In the real app this file lists everything DILO stores about you.",
          profile: { name: person(meId).name, bio: person(meId).bio ?? "", hasPhoto: !!person(meId).photo, birthday: person(meId).birthday ? `${person(meId).birthday!.d}/${person(meId).birthday!.m}` : "", shareBirthday: !!person(meId).shareBirthday },
          settings: { anonymousByDefault: !!anonDefault[meId] },
          communities: memberships.filter((m) => m.personId === meId).map((m) => ({ community: community(m.communityId)?.name, role: m.role })),
          contributions: contribs.filter((c) => mine(c.personId)).map((c) => ({ event: findEvent(c.eventId)?.title, wish: wishes.find((w) => w.id === c.wishId)?.title ?? "", anonymous: c.anonymous, status: c.status, message: c.message ?? "", photoOnThankYouCard: !!c.showPhoto })),
          notifications: notices.filter((n) => n.personId === meId).map((n) => n.text),
          blocked: blocks.filter((b) => b.by === meId).map((b) => person(b.who).name),
          wishBox: wishBox.filter((w) => w.personId === meId).map((w) => ({ dream: w.title, occasion: w.occasion })),
          myLabels: Object.entries(labels[meId] ?? {}).map(([pid, l]) => ({ person: person(pid as PersonId).name, label: l })),
        };
      },

      deleteAccount: () => {
        if (!meId) return { ok: false, error: "Not signed in." };
        if (live) return { ok: false, error: "To delete your account, please use Feedback and write “delete my account”. We'll do it within 7 days. Self-delete is coming soon." };
        const lastOwnerOf = communities.filter((c) => roleOf(c.id, meId) === "owner" && ownersOf(c.id).length <= 1);
        if (lastOwnerOf.length) return { ok: false, error: `You're the only owner of ${lastOwnerOf.map((c) => c.name).join(", ")}. Make someone else an owner first.` };
        setMemberships((m) => m.filter((x) => x.personId !== meId));
        setProfiles((p) => { const c = { ...p }; delete c[meId]; return c; });
        setWishBox((list) => list.filter((w) => w.personId !== meId));
        // My photos leave every thank-you card.
        setContribs((list) => list.map((c) => (c.personId === meId ? { ...c, photo: undefined, showPhoto: false } : c)));
        setLabels((all) => { const c = { ...all }; delete c[meId]; return c; });
        setCircles((all) => { const c = { ...all }; delete c[meId]; return c; });
        try { for (const k of [`dilo-style-${meId}`, `dilo-looks-${meId}`, `dilo-reminders-${meId}`]) localStorage.removeItem(k); } catch { /* ignore */ }
        return { ok: true };
      },

      blocked: blocks.filter((b) => b.by === meId).map((b) => b.who),
      block: (id) => {
        if (!meId || id === meId) return;
        if (live && !blocks.some((x) => x.by === meId && x.who === id)) void db("blocks", { method: "POST", body: { blocker: meId, blocked: id }, prefer: "return=minimal" });
        setBlocks((b) => (b.some((x) => x.by === meId && x.who === id) ? b : [...b, { by: meId, who: id }]));
      },
      unblock: (id) => {
        if (live) void db(`blocks?blocked=eq.${id}`, { method: "DELETE", prefer: "return=minimal" });
        setBlocks((b) => b.filter((x) => !(x.by === meId && x.who === id)));
      },

      report: ({ communityId, target, summary, reason, note }) => once(`report:${meId}:${JSON.stringify(target)}`, () => {
        if (!meId || roleIn(communityId) === null) return { ok: false, error: "Only members can report." };
        if (live) {
          const [type, tid] = target.type === "member" ? ["member", target.personId] : target.type === "event" ? ["event", target.eventId] : ["contribution", target.contributionId];
          return run(rpc("report_content", { p_community: communityId, p_target_type: type, p_target: tid, p_summary: summary.slice(0, 200), p_reason: reason, p_note: note?.trim() || null }));
        }
        const r: Report = { id: `r-${Date.now()}`, communityId, reporterId: meId, target, summary, reason, note: note?.trim() || undefined, status: "open", when: "Just now" };
        setReports((list) => [r, ...list]);
        notify(approversOf(communityId).filter((p) => p !== meId), `New report in ${community(communityId)?.name}: ${summary}. Please review.`);
        return { ok: true };
      }),
      reportsFor: (cid) => (can.approveMembers(roleIn(cid)) ? reports.filter((r) => r.communityId === cid) : []),
      moderatedCommunities: communities.filter((c) => can.approveMembers(roleIn(c.id))),

      moderate: (reportId, action) => once(`moderate:${reportId}`, () => {
        if (live) return SOON;
        const r = reports.find((x) => x.id === reportId);
        if (!r || !meId) return { ok: false, error: "Report not found." };
        if (!can.approveMembers(roleIn(r.communityId))) return { ok: false, error: "Only owners, admins and moderators can act on reports." };
        if (action === "remove") {
          const t = r.target;
          if (t.type === "contribution") setContribs((list) => list.filter((c) => c.id !== t.contributionId));
          else if (t.type === "event") setEvents((list) => list.map((e) => (e.id === t.eventId ? { ...e, removed: true } : e)));
          else {
            const target = roleOf(r.communityId, t.personId);
            if (target && !can.remove(roleIn(r.communityId), target)) return { ok: false, error: "You can't remove this person (their role is equal to or higher than yours)." };
            setMemberships((m) => m.filter((x) => !(x.communityId === r.communityId && x.personId === t.personId)));
          }
        }
        setReports((list) => list.map((x) => (x.id === reportId ? { ...x, status: action === "remove" ? "removed" : "dismissed" } : x)));
        setActions((a) => [{ id: `m-${Date.now()}`, reportId, byId: meId, action: action === "remove" ? "removed" : "dismissed", when: "Just now" }, ...a]);
        notify([r.reporterId], action === "remove" ? "Thanks for your report. The content was removed." : "Thanks for your report. A moderator reviewed it and left it up.");
        return { ok: true };
      }),
      isSuspended: (cid) => suspended.includes(cid),

      isPlatformAdmin: !!me?.platformAdmin,
      adminStats: {
        people: people.filter((p) => !p.platformAdmin).length + Object.values(seed.extraMemberCounts).reduce((a, b) => a + b, 0),
        communities: communities.length,
        celebrations: liveEvents.length,
        records: contribs.length,
        openReports: reports.filter((r) => r.status === "open").length,
      },
      // The admin sees what was reported (the summary), never the community's private content.
      allReports: me?.platformAdmin ? reports.map((r) => ({ ...r, communityName: community(r.communityId)?.name ?? "" })) : [],
      allCommunities: me?.platformAdmin
        ? communities.map((c) => ({ ...c, members: memberships.filter((m) => m.communityId === c.id).length + (seed.extraMemberCounts[c.id] ?? 0), suspended: suspended.includes(c.id) }))
        : [],
      adminCelebrations: me?.platformAdmin ? events.filter((e) => !e.removed).map((e) => ({ communityId: e.communityId, kind: e.kind, date: e.date })) : [],
      setSuspended: (cid, on) => {
        if (!me?.platformAdmin || live) return { ok: false, error: "Only the platform admin can do this." };
        setSuspendedList((l) => (on ? [...new Set([...l, cid])] : l.filter((x) => x !== cid)));
        setActions((a) => [{ id: `m-${Date.now()}`, reportId: "", byId: meId!, action: on ? "suspended" : "restored", when: "Just now" }, ...a]);
        notify(memberships.filter((m) => m.communityId === cid).map((m) => m.personId), on ? `${community(cid)?.name} was suspended by DILO while we review a report.` : `${community(cid)?.name} is active again.`);
        return { ok: true };
      },
      actions,
    };
  }, [ready, live, people, cards, reload, meId, communities, memberships, links, requests, notices, events, wishes, contribs, activity, profiles, anonDefault, blocks, reports, suspended, actions, readBirthdays, bdayWishes, wishBox, labels, circles, signIn, signOut, once]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDemo() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useDemo must be used inside <DemoProvider>");
  return v;
}
