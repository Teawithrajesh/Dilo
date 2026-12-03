// "आज", "कल", "9 दिन" — how far a date is from today (both as yyyy-mm-dd, local).
export function daysUntil(date: string, today: string) {
  return Math.round((new Date(date + "T00:00:00").getTime() - new Date(today + "T00:00:00").getTime()) / 86_400_000);
}
export function countdownLabel(date: string, today: string) {
  const n = daysUntil(date, today);
  if (n <= 0) return "आज · Today";
  if (n === 1) return "कल · Tomorrow";
  return `${n} दिन बाकी`;
}
