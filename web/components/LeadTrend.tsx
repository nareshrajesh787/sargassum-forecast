import type { SiteForecast } from "@/lib/types";
import { pct } from "@/lib/colors";
import { dayNum, weekday } from "@/lib/format";

/** One beach across the five forecast days: forecast line, usual-for-the-date line, and the 80% "how often it verified" whiskers. */
export default function LeadTrend({ site, lead }: { site: SiteForecast; lead: number }) {
  const W = 420, H = 190, L = 44, R = 14, T = 14, B = 44;
  const ls = site.leads;
  const ymax = Math.max(0.15, ...ls.flatMap((l) => [l.probability, l.climatology, l.interval_80[1]])) * 1.12;
  const x = (d: number) => L + ((d - 1) / 6) * (W - L - R);
  const y = (v: number) => T + (1 - v / ymax) * (H - T - B);
  const ticks = [0, ymax / 2, ymax];
  const line = (key: "probability" | "climatology") => ls.map((l, i) => `${i ? "L" : "M"}${x(l.lead_days)} ${y(l[key])}`).join(" ");
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${site.name}: forecast chance of a rough day over the next seven days, against the usual rate`}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--line)" />
            <text x={L - 8} y={y(t) + 4} fontSize={11} textAnchor="end">{pct(t)}</text>
          </g>
        ))}
        {ls.map((l) => (
          <g key={l.lead_days}>
            <line x1={x(l.lead_days)} x2={x(l.lead_days)} y1={y(l.interval_80[0])} y2={y(l.interval_80[1])} stroke="var(--weed-deep)" strokeWidth={6} strokeLinecap="round" opacity={0.28} />
            <text x={x(l.lead_days)} y={H - 22} fontSize={11.5} textAnchor="middle" fontWeight={l.lead_days === lead ? 700 : 400}>{weekday(l.target_date)}</text>
            <text x={x(l.lead_days)} y={H - 8} fontSize={11.5} textAnchor="middle" fontWeight={l.lead_days === lead ? 700 : 400}>{dayNum(l.target_date)}</text>
          </g>
        ))}
        <path d={line("climatology")} fill="none" stroke="var(--tide)" strokeWidth={2} strokeDasharray="5 4" />
        <path d={line("probability")} fill="none" stroke="var(--ink)" strokeWidth={2.4} />
        {ls.map((l) => (
          <circle key={l.lead_days} cx={x(l.lead_days)} cy={y(l.probability)} r={l.lead_days === lead ? 6 : 3.6}
            fill={l.lead_days === lead ? "var(--weed-deep)" : "var(--ink)"} stroke="var(--paper)" strokeWidth={2} />
        ))}
      </svg>
      <figcaption>Solid line: forecast. Dashed: usual for the date. Tan bars: how often similar forecasts were followed by a rough day in 2025 and 2026 (80% range).</figcaption>
    </figure>
  );
}
