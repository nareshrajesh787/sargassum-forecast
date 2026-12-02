const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WDL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parts(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return { y, m, d, dow };
}
/** "Thu 26 Nov" from an ISO date, with no time-zone drift. */
export function shortDate(iso: string) { const p = parts(iso); return `${WD[p.dow]} ${p.d} ${MO[p.m - 1]}`; }
export function longDate(iso: string) { const p = parts(iso); return `${WDL[p.dow]} ${p.d} ${MO[p.m - 1]}`; }
export function dayMonth(iso: string) { const p = parts(iso); return `${p.d} ${MO[p.m - 1]}`; }
export function weekday(iso: string) { return WD[parts(iso).dow]; }
export function dayNum(iso: string) { return parts(iso).d; }
export function ageDays(iso: string, now = Date.now()) {
  const p = parts(iso);
  return Math.floor((now - Date.UTC(p.y, p.m - 1, p.d)) / 86400000);
}

/** Compare a forecast to the usual (climatology) rate for the date, in plain words. */
export function versusUsual(p: number, clim: number): { word: string; tone: "up" | "down" | "same" } {
  const d = p - clim;
  const a = Math.abs(d);
  if (a < 0.015) return { word: "about the usual", tone: "same" };
  const size = a < 0.06 ? "a little" : "well";
  return d > 0 ? { word: `${size} above usual`, tone: "up" } : { word: `${size} below usual`, tone: "down" };
}

/** Verdict from a 95% interval around a difference from zero. */
export function verdict(lo: number | null, hi: number | null): "better" | "worse" | "no clear difference" {
  if (lo == null || hi == null) return "no clear difference";
  if (lo > 0) return "better";
  if (hi < 0) return "worse";
  return "no clear difference";
}
