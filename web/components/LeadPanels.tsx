import { signed } from "@/lib/colors";
import { name } from "@/lib/models";

type Row = { model: string; lead: number; bss_vs_climatology: number; bss_ci: [number, number] };

/** One small panel per model: skill against the calendar average at each lead, with 95% band. Zero line = no better than calendar. */
export default function LeadPanels({ rows, models }: { rows: Row[]; models: string[] }) {
  const W = 260, H = 150, L = 40, R = 10, T = 12, B = 28, lo = -0.14, hi = 0.14;
  const x = (d: number) => L + ((d - 1) / 6) * (W - L - R);
  const y = (v: number) => T + ((hi - Math.max(lo, Math.min(hi, v))) / (hi - lo)) * (H - T - B);
  return (
    <div className="panels">
      {models.map((m) => {
        const r = rows.filter((q) => q.model === m).sort((a, b) => a.lead - b.lead);
        if (!r.length) return null;
        const band = [...r.map((q) => `${x(q.lead)},${y(q.bss_ci[1])}`), ...[...r].reverse().map((q) => `${x(q.lead)},${y(q.bss_ci[0])}`)].join(" ");
        return (
          <figure className="chart panel" key={m}>
            <figcaption style={{ marginTop: 0, marginBottom: 6, color: "var(--ink)", fontWeight: 600 }}>{name(m)}</figcaption>
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name(m)}: skill against the calendar average by forecast day. ${r.map((q) => `${q.lead} days: ${signed(q.bss_vs_climatology)}`).join("; ")}`}>
              {[-0.1, 0, 0.1].map((t) => (<g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={t === 0 ? "var(--ink)" : "var(--line)"} strokeWidth={t === 0 ? 1.5 : 1} /><text x={L - 6} y={y(t) + 4} fontSize={11} textAnchor="end">{t > 0 ? "+" : t < 0 ? "−" : ""}{Math.abs(t).toFixed(1)}</text></g>))}
              <polygon points={band} fill="var(--tide)" opacity={0.18} />
              <polyline points={r.map((q) => `${x(q.lead)},${y(q.bss_vs_climatology)}`).join(" ")} fill="none" stroke="var(--tide)" strokeWidth={2.4} />
              {r.map((q) => (<g key={q.lead}><circle cx={x(q.lead)} cy={y(q.bss_vs_climatology)} r={4} fill="var(--tide)" stroke="var(--paper)" strokeWidth={1.5} /><text x={x(q.lead)} y={H - 8} fontSize={11} textAnchor="middle">{q.lead}d</text></g>))}
            </svg>
          </figure>
        );
      })}
    </div>
  );
}
