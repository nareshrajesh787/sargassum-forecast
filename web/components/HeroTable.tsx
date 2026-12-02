import type { Forecast } from "@/lib/types";
import { pct } from "@/lib/colors";
import { shortDate } from "@/lib/format";

/** Every number in the forecast file for the chosen day, one row per beach. Collapsible. */
export default function HeroTable({ f, lead, defaultOpen, className }: { f: Forecast; lead: number; defaultOpen: boolean; className: string }) {
  const rows = [...f.sites].sort((a, b) => b.lat - a.lat).map((s) => ({ s, l: s.leads.find((x) => x.lead_days === lead)! })).filter((r) => r.l);
  if (!rows.length) return null;
  return (
    <details className={`datatable ${className}`} open={defaultOpen}>
      <summary>All data for {shortDate(rows[0].l.target_date)}</summary>
      <div className="dt-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Beach</th>
              <th scope="col" className="num">Forecast</th>
              <th scope="col" className="num">Usual</th>
              <th scope="col" className="num">Verified</th>
              <th scope="col" className="num">Issue-time</th>
              <th scope="col" className="num">Drift</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ s, l }) => (
              <tr key={s.id}>
                <th scope="row">{s.name}</th>
                <td className="num"><strong>{pct(l.probability, 1)}</strong></td>
                <td className="num">{pct(l.climatology, 1)}</td>
                <td className="num">{pct(l.interval_80[0])} to {pct(l.interval_80[1])}</td>
                <td className="num">{pct(l.issue_time_model_M2_fc, 1)}</td>
                <td className="num">{l.drift_index_P1 == null ? "n/a" : l.drift_index_P1.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="dt-note">
        Forecast: chance of a rough day. Usual: the calendar average for the date. Verified: how often similar forecasts were followed by a
        rough day in 2025 and 2026 (80% range). Issue-time: the same model using only data known when issued. Drift: drift model arrival index.
      </p>
    </details>
  );
}
