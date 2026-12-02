"use client";
import { useMemo, useState } from "react";
import { useJson } from "@/lib/useJson";
import type { Forecast, Results } from "@/lib/types";
import { knapsackSelect } from "@/lib/knapsack.ts";
import { pct } from "@/lib/colors";
import { longDate, verdict } from "@/lib/format";
import Forest from "@/components/Forest";
import Wrack from "@/components/Wrack";
import { ErrorBox, Loading } from "@/components/State";

// Editable defaults, same as decision/backtest.py ZONE_HOURS (south → north site order of pipeline/sites.py).
const DEFAULT_HOURS: Record<string, number> = {
  bougainvillea_terrace: 2, mj_state_park: 3, the_palms: 4, commercial_pier: 3,
  sea_ranch_lakes: 2, atlantic_pier: 4, hillsboro_mile_1173: 3, county_line: 2,
};
const POLICY: Record<string, string> = {
  oracle: "All-knowing planner (upper limit)", forecast: "Forecast, target-day weather known", forecast_fc: "Forecast, issue-time data only",
  climatology: "Calendar average", reactive: "React to yesterday’s report",
};
const POLICY_ORDER = ["oracle", "forecast", "forecast_fc", "climatology", "reactive"];

export default function Planner() {
  const fc = useJson<Forecast>("/api/v1/forecast/latest.json");
  const res = useJson<Results>("/api/v1/results.json");
  const [budget, setBudget] = useState(8);
  const [booking, setBooking] = useState(2);
  const [hours, setHours] = useState<Record<string, number>>(DEFAULT_HOURS);
  const [weights, setWeights] = useState<Record<string, number>>({});

  const plan = useMemo(() => {
    if (fc.state !== "ready") return null;
    const rows = fc.data.sites.map((s) => {
      const l = s.leads.find((x) => x.lead_days === booking)!;
      return { s, l, w: weights[s.id] ?? 1, h: hours[s.id] ?? 3 };
    }).sort((a, b) => b.s.lat - a.s.lat);
    const pick = (key: "probability" | "climatology") =>
      knapsackSelect(rows.map((r, i) => ({ id: String(i), value: r.l[key] * r.w, hours: r.h })), budget);
    return { rows, forecast: pick("probability"), clim: pick("climatology") };
  }, [fc, booking, budget, hours, weights]);

  if (fc.state === "loading") return <div className="wrap"><Loading what="forecast" /></div>;
  if (fc.state === "error") return <div className="wrap"><ErrorBox message={fc.message} /></div>;
  if (!plan) return null;
  const chosen = new Set(plan.forecast.ids.map(Number));
  const climChosen = new Set(plan.clim.ids.map(Number));
  // The backtest only ran at some budgets (even hours), so show the nearest tested one rather than an empty chart.
  const tested = res.state === "ready" ? [...new Set(res.data.backtest.rows.map((r) => r.budget_hours))].sort((a, b) => a - b) : [];
  const btBudget = tested.length ? tested.reduce((a, b) => (Math.abs(b - budget) < Math.abs(a - budget) ? b : a)) : budget;
  const bt = res.state === "ready" ? res.data.backtest.rows.filter((r) => r.budget_hours === btBudget) : [];
  const cells = res.state === "ready" ? res.data.backtest.all_leads_and_budgets_vs_climatology : undefined;
  const picked = plan.rows.map((r, i) => ({ r, i })).filter((x) => chosen.has(x.i));
  const used = plan.forecast.hours;

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <h1>Crew planner</h1>
          <p>Pick the beaches that cover the most expected sargassum within your crew-hour budget. It is an exact knapsack solver ported from the Costa project.</p>
        </div>
        <Wrack />
      </div>

      <section className="section on-paper" aria-labelledby="plan-h">
        <div className="wrap">
          <div className="section-head">
            <h2 id="plan-h">Plan crews for {longDate(plan.rows[0].l.target_date)}</h2>
            <p>Crews are booked {booking} day{booking > 1 ? "s" : ""} ahead, so the plan uses the {booking}-day forecast. Each beach’s value is its forecast chance times its weight.</p>
          </div>
          <div className="controls">
            <div className="field">
              <label htmlFor="budget">Crew-hours available: <strong>{budget}</strong></label>
              <input id="budget" type="range" min={4} max={16} step={1} value={budget} onChange={(e) => setBudget(Number(e.target.value))} />
            </div>
            <div className="field">
              <span id="bk">Book crews</span>
              <div className="seg" role="group" aria-labelledby="bk">
                {[1, 2, 3].map((d) => (<button key={d} type="button" aria-pressed={booking === d} onClick={() => setBooking(d)}>{d} day{d > 1 ? "s" : ""} ahead</button>))}
              </div>
            </div>
          </div>

          <div role="img" aria-label={`${used} of ${budget} crew-hours used across ${picked.length} beaches`}>
            <div className="bag">
              {picked.map(({ r }) => (
                <span key={r.s.id} style={{ width: `${(r.h / budget) * 100}%`, background: "var(--weed)" }} title={`${r.s.name}: ${r.h} h`}>{r.s.name} {r.h}h</span>
              ))}
            </div>
            <p className="muted small" style={{ marginTop: 8 }}>{used} of {budget} crew-hours used. Hatched space is unused.</p>
          </div>

          <div className="plan-cmp" style={{ marginTop: 28 }}>
            <div>
              <h3 style={{ marginBottom: 8 }}>Plan from the forecast</h3>
              <ul className="picks">
                {plan.rows.map((r, i) => (
                  <li key={r.s.id} className={chosen.has(i) ? "" : "off"}>
                    <span>{r.s.name} <span className="muted small">{r.h} h, weight {r.w}</span></span>
                    <span>{chosen.has(i) ? <span className="tick">Send crew, {pct(r.l.probability, 1)}</span> : pct(r.l.probability, 1)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 style={{ marginBottom: 8 }}>Plan from the calendar average</h3>
              <ul className="picks">
                {plan.rows.map((r, i) => (
                  <li key={r.s.id} className={climChosen.has(i) ? "" : "off"}>
                    <span>{r.s.name}</span>
                    <span>{climChosen.has(i) ? <span className="tick">Send crew, {pct(r.l.climatology, 1)}</span> : pct(r.l.climatology, 1)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="muted small" style={{ marginTop: 12 }}>The two plans score their picks with different probabilities, so their values are not compared here. The backtest below compares them against what actually happened.</p>

          <details style={{ marginTop: 24 }}>
            <summary style={{ cursor: "pointer", fontWeight: 600 }}>Adjust crew-hours and weights per beach</summary>
            <div className="table-wrap">
              <table className="tbl" style={{ marginTop: 12 }}>
                <thead><tr><th>Beach</th><th>Crew-hours</th><th>Weight</th></tr></thead>
                <tbody>
                  {plan.rows.map((r) => (
                    <tr key={r.s.id}>
                      <td>{r.s.name}</td>
                      <td><select aria-label={`Crew-hours for ${r.s.name}`} value={r.h} onChange={(e) => setHours({ ...hours, [r.s.id]: Number(e.target.value) })}>
                        {[2, 3, 4].map((h) => (<option key={h} value={h}>{h}</option>))}</select></td>
                      <td><input aria-label={`Weight for ${r.s.name}`} type="number" min={0} max={3} step={0.5} value={r.w} style={{ width: 70 }}
                        onChange={(e) => setWeights({ ...weights, [r.s.id]: Math.max(0, Number(e.target.value)) })} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      </section>

      <section className="section on-paper" aria-labelledby="bt-h">
        <div className="wrap">
          <div className="section-head">
            <h2 id="bt-h">Does planning from the forecast help?</h2>
          </div>
          {res.state === "ready" && cells ? (
            <>
              <div className="callout">
                <p className="answer" style={{ fontSize: "clamp(2rem,4vw,3rem)" }}>No.</p>
                <p>
                  Across {cells.forecast?.cells} combinations of budget (4 to 16 crew-hours) and booking lead (1 to 3 days), planning from the forecast beat
                  planning from the calendar average in {cells.forecast?.better} and did worse in {cells.forecast?.worse}. The issue-time model beat it in{" "}
                  {cells.forecast_fc?.better} and did worse in {cells.forecast_fc?.worse}.
                </p>
              </div>
              <h3 style={{ marginBottom: 6 }}>With {btBudget} crew-hours</h3>
              {btBudget !== budget && <p className="muted small" style={{ marginBottom: 6 }}>The backtest was not run at {budget} crew-hours, so this shows the nearest budget it was run at.</p>}
              <p className="muted small">{res.data.backtest.label} backtest on the 2025 and 2026 seasons, crews booked {res.data.backtest.booking_lead_days} days ahead. Share of the rough days an all-knowing planner would have covered, with 95% intervals.</p>
              <Forest
                rows={POLICY_ORDER.map((p) => bt.find((r) => r.policy === p)).filter((r): r is NonNullable<typeof r> => !!r).map((r) => {
                  const v = r.minus_climatology_ci ? verdict(r.minus_climatology_ci[0], r.minus_climatology_ci[1]) : null;
                  return {
                    key: r.policy, label: POLICY[r.policy] ?? r.policy, value: r.share_of_oracle, lo: r.ci[0], hi: r.ci[1],
                    hollow: r.policy === "forecast" || r.policy === "oracle",
                    text: `${pct(r.share_of_oracle, 1)} (${pct(r.ci[0], 1)} to ${pct(r.ci[1], 1)})${r.policy === "climatology" ? ", the reference" : r.policy === "oracle" ? "" : v ? (v === "no clear difference" ? ", no clear difference from calendar" : `, ${v} than calendar`) : ""}`,
                  };
                })}
                domain={[0.3, 1.02]} ticks={[0.4, 0.6, 0.8, 1]} fmt={(x) => pct(x)}
                leftHint="covers fewer rough days" rightHint="covers more"
                caption={`Source: ${res.data.backtest.source}. The simulation assumes crews are booked in advance and only considers beaches that reported. Hollow dots use target-day weather, so they are upper bounds.`}
              />
            </>
          ) : res.state === "error" ? <ErrorBox message={res.message} /> : <Loading what="backtest" />}
        </div>
      </section>
    </>
  );
}
