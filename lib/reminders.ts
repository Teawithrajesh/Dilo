// My own calendar reminders (e.g. "Papa's medicine refill", "Bhaiya's school fees"). Only I see them.
// Demo: kept on this phone; validated on read.
export type Reminder = { id: string; title: string; date: string; yearly: boolean };
const key = (pid: string) => `dilo-reminders-${pid}`;
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(new Date(v + "T00:00:00").getTime());

export function readReminders(pid: string): Reminder[] {
  try {
    const v = JSON.parse(localStorage.getItem(key(pid)) ?? "[]");
    return Array.isArray(v) ? v.filter((r) => r && typeof r.id === "string" && typeof r.title === "string" && r.title.length <= 60 && isDate(r.date)).map((r) => ({ id: r.id, title: r.title, date: r.date, yearly: !!r.yearly })).slice(0, 100) : [];
  } catch { return []; }
}
export function saveReminders(pid: string, list: Reminder[]) { try { localStorage.setItem(key(pid), JSON.stringify(list.slice(0, 100))); } catch { /* ignore */ } }
