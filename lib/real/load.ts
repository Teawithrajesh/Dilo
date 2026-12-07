// Step 2b: reads the signed-in person's real data from Supabase and shapes it like the demo data,
// so every screen works unchanged. Row-level security on the database decides what comes back:
// only my communities, the people in them, and celebrations I am allowed to see.
import { db, rpc } from "@/lib/auth";
import { signPhotos } from "@/lib/real/photos";
import { coverChoices, type Activity, type Community, type InviteLink, type CommunityType, type Contribution, type DemoEvent, type Membership, type Notice, type Person, type Priority, type Role, type Wish } from "@/lib/demo/data";
import type { CelebrationSlug } from "@/lib/celebrations";
import type { Birthday } from "@/lib/birthday";

export type Snapshot = {
  people: Person[];
  communities: Community[];
  memberships: Membership[];
  events: DemoEvent[];
  wishes: Wish[];
  contribs: Contribution[];
  notices: Notice[];
  activity: Activity[];
  blocked: string[];
  links: InviteLink[];
  /** Thank-you cards for wishes that came true for me: the givers, from the database (with photos only if they agreed). */
  cards: Record<string, { key: string; name: string; initial: string; photo?: string; personId?: string }[]>;
  requests: { communityId: string; personId: string; note?: string; requestId: string }[];
  mine: { birthday?: Birthday; shareBirthday: boolean; anonymousDefault: boolean };
};

const GRADIENTS = ["from-pink to-orange", "from-violet to-pink", "from-orange to-gold", "from-[#2bb3a3] to-violet", "from-gold to-orange"];
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export const pick = <T,>(list: T[], id: string) => list[hash(id) % list.length];

/** "Just now", "5m ago", "3h ago", "Yesterday", or a date like "4 Dec". */
export function ago(iso: string, now = Date.now()) {
  const ms = now - new Date(iso).getTime();
  if (!(ms >= 0) || ms < 60_000) return "Just now";
  if (ms < 3_600_000) return `${Math.floor(ms / 60_000)}m ago`;
  if (ms < 86_400_000) return `${Math.floor(ms / 3_600_000)}h ago`;
  if (ms < 2 * 86_400_000) return "Yesterday";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
const ms = (iso: string | null) => (iso ? new Date(iso).getTime() : undefined);

type Row = Record<string, unknown>;
const s = (r: Row, k: string) => (r[k] == null ? undefined : String(r[k]));

export function toPerson(r: Row): Person {
  const name = s(r, "display_name") ?? "A member";
  return { id: String(r.id), name, short: name.split(" ")[0], label: "Member", blurb: "", gradient: pick(GRADIENTS, String(r.id)), bio: s(r, "bio") };
}

export function toEvent(r: Row, wishCount: number): DemoEvent {
  return {
    id: String(r.id),
    communityId: String(r.community_id),
    kind: r.kind as CelebrationSlug,
    title: String(r.title),
    date: String(r.event_date),
    goal: Number(r.goal),
    wishes: wishCount,
    dream: String(r.dream),
    createdBy: s(r, "created_by"),
    forPerson: s(r, "for_person"),
    surprise: !!r.surprise,
    revealedAt: ms(r.revealed_at as string | null),
    celebrated: !!r.celebrated_at,
    celebratedAt: ms(r.celebrated_at as string | null),
    removed: !!r.removed,
  };
}

export async function loadAll(me: string): Promise<{ ok: true; value: Snapshot } | { ok: false; error: string }> {
  const [c, m, p, priv, e, w, n, a, b] = await Promise.all([
    db<Row[]>("communities?select=id,name,type,description,city,suspended,cover_path,photo_path&order=created_at"),
    db<Row[]>("memberships?select=community_id,user_id,role&order=joined_at"),
    db<Row[]>("profiles?select=id,display_name,bio,avatar_path"),
    db<Row[]>(`profile_private?id=eq.${me}&select=birthday_day,birthday_month,share_birthday,anonymous_default`),
    db<Row[]>("events?select=id,community_id,kind,title,event_date,dream,goal,created_by,for_person,surprise,revealed_at,celebrated_at,removed,photo_path,invitation_path&order=event_date"),
    db<Row[]>("wishes?select=id,event_id,title,cost,priority,link,position,fulfilled_at&order=position"),
    db<Row[]>("notifications?select=id,text,href,read,created_at&order=created_at.desc&limit=60"),
    db<Row[]>("activity?select=id,community_id,event_id,text,created_at&order=created_at.desc&limit=200"),
    db<Row[]>("blocks?select=blocked"),
  ]);
  for (const r of [c, m, p, priv, e, w, n, a, b]) if (!r.ok) return r;
  const v = <T,>(r: { ok: boolean; value?: T }) => (r as { value: T }).value;

  // Invite links and waiting requests, only for communities where I may approve (moderator and above).
  const approver = v<Row[]>(m).filter((r) => r.user_id === me && ["owner", "admin", "moderator"].includes(String(r.role))).map((r) => String(r.community_id));
  const [li, ...reqs] = await Promise.all([
    approver.length ? db<Row[]>("invite_links?select=id,token_hash,community_id,created_by,expires_at,max_uses,uses,revoked&order=created_at.desc") : Promise.resolve({ ok: true as const, value: [] as Row[] }),
    ...approver.map((cid) => rpc<Row[]>("pending_requests", { p_community: cid })),
  ]);
  const tokens = inviteTokens();
  const links: InviteLink[] = (li.ok ? li.value : []).map((r) => {
    const code = tokens[String(r.token_hash)];
    return {
      id: String(r.id), code: code ?? String(r.id), hidden: !code, communityId: String(r.community_id), createdBy: String(r.created_by),
      expiresAt: new Date(String(r.expires_at)).getTime(), revoked: !!r.revoked, maxUses: Number(r.max_uses), uses: Number(r.uses),
    };
  });
  const requests = reqs.flatMap((l, i) => (l.ok ? l.value : []).map((r) => ({ communityId: approver[i], personId: String(r.user_id), note: s(r, "note"), requestId: String(r.request_id), name: s(r, "display_name") })));

  const wishes: Wish[] = v<Row[]>(w).map((r) => ({
    id: String(r.id), eventId: String(r.event_id), title: String(r.title), cost: Number(r.cost), priority: r.priority as Priority,
    link: s(r, "link"), position: Number(r.position), fulfilled: !!r.fulfilled_at, fulfilledAt: ms(r.fulfilled_at as string | null),
  }));
  const eventRows = v<Row[]>(e);
  // Who said "I gave", per celebration. The database already hides anonymous names from people who may not see them.
  const lists = await Promise.all(eventRows.map((r) => rpc<Row[]>("contributions_for", { p_event: r.id })));
  const contribs: Contribution[] = lists.flatMap((l, i) => (l.ok ? l.value : []).map((r): Contribution => ({
    id: String(r.id), eventId: String(eventRows[i].id),
    personId: r.is_mine ? me : "sample", sampleName: s(r, "shown_name"),
    wishId: s(r, "wish_id"), message: s(r, "message"), anonymous: !!r.anonymous,
    status: r.status === "confirmed" ? "confirmed" : "self_reported", when: ago(String(r.created_at)),
  })).reverse());
  const pr = v<Row[]>(priv)[0] ?? {};

  // Thank-you cards: only for wishes that came true for me (the database checks this again).
  const mineToReceive = eventRows.filter((r) => (r.for_person ?? r.created_by) === me && !(r.surprise && !r.revealed_at && r.for_person === me)).map((r) => String(r.id));
  const doneForMe = wishes.filter((x) => x.fulfilled && mineToReceive.includes(x.eventId));
  const cardRows = await Promise.all(doneForMe.map((x) => rpc<Row[]>("thank_card", { p_wish: x.id })));

  // Every photo path I may see, signed in one request.
  const urls = await signPhotos([
    ...v<Row[]>(p).map((r) => r.avatar_path as string), ...v<Row[]>(c).flatMap((r) => [r.cover_path as string, r.photo_path as string]),
    ...eventRows.flatMap((r) => [r.photo_path as string, r.invitation_path as string]),
    ...cardRows.flatMap((l) => (l.ok ? l.value : []).map((r) => r.photo_path as string)),
  ]);
  const url = (path: unknown) => (typeof path === "string" && urls[path] ? urls[path] : undefined);
  const cards = Object.fromEntries(doneForMe.map((x, i) => [x.id, (cardRows[i].ok ? cardRows[i].value : []).map((r) => {
    const name = String(r.name ?? "A well-wisher");
    return { key: String(r.giver_key), name, initial: r.giver ? name.trim()[0]?.toUpperCase() ?? "♥" : "♥", photo: url(r.photo_path), ...(r.giver ? { personId: String(r.giver) } : {}) };
  })]));

  return {
    ok: true,
    value: {
      // People asking to join aren't in my communities yet; approvers still need their names.
      people: [...v<Row[]>(p).map((r) => ({ ...toPerson(r), photo: url(r.avatar_path), avatarPath: s(r, "avatar_path") })), ...requests.filter((q) => !v<Row[]>(p).some((x) => x.id === q.personId)).map((q) => toPerson({ id: q.personId, display_name: q.name }))]
        .filter((x, i, all) => all.findIndex((y) => y.id === x.id) === i),
      links,
      requests: requests.map(({ name: _n, ...q }) => q),
      communities: v<Row[]>(c).map((r) => ({
        id: String(r.id), name: String(r.name), type: r.type as CommunityType, description: s(r, "description") ?? "",
        gradient: pick(coverChoices, String(r.id)), ...(r.city ? { city: String(r.city) } : {}),
        coverImage: url(r.cover_path), photo: url(r.photo_path), coverPath: s(r, "cover_path"), photoPath: s(r, "photo_path"),
      })),
      memberships: v<Row[]>(m).map((r) => ({ communityId: String(r.community_id), personId: String(r.user_id), role: r.role as Role })),
      events: eventRows.map((r) => ({ ...toEvent(r, wishes.filter((x) => x.eventId === r.id).length), photo: url(r.photo_path), invitation: url(r.invitation_path), photoPath: s(r, "photo_path"), invitationPath: s(r, "invitation_path") })),
      cards,
      wishes,
      contribs,
      notices: v<Row[]>(n).map((r) => ({ id: `n${r.id}`, personId: me, text: String(r.text), when: ago(String(r.created_at)), read: !!r.read, ...(r.href ? { href: String(r.href) } : {}) })),
      activity: v<Row[]>(a).map((r) => ({ id: `a${r.id}`, communityId: String(r.community_id), text: String(r.text), when: ago(String(r.created_at)), ...(r.event_id ? { eventId: String(r.event_id) } : {}) })),
      blocked: v<Row[]>(b).map((r) => String(r.blocked)),
      mine: {
        birthday: pr.birthday_day ? { d: Number(pr.birthday_day), m: Number(pr.birthday_month) } : undefined,
        shareBirthday: !!pr.share_birthday,
        anonymousDefault: !!pr.anonymous_default,
      },
    },
  };
}

// The plain invite code exists only on the phone that created it (the database keeps a hash).
// Kept for this browser tab so the owner can share it again after a refresh.
const TOKENS = "dilo-invite-tokens";
export function inviteTokens(): Record<string, string> {
  try { return JSON.parse(sessionStorage.getItem(TOKENS) || "{}"); } catch { return {}; }
}
/** Saved under the same SHA-256 hash the database keeps, so the loader can match it to its link. */
export async function rememberToken(token: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
  const hash = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  try { sessionStorage.setItem(TOKENS, JSON.stringify({ ...inviteTokens(), [hash]: token })); } catch { /* ignore */ }
}
/** Real invite codes are 24 lowercase hex characters; demo codes look like SHARMA7Q. */
export const isRealToken = (code: string) => /^[0-9a-f]{24}$/.test(code.trim());
