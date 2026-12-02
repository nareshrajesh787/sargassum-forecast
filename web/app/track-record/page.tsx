"use client";
import { useState } from "react";
import { useJson } from "@/lib/useJson";
import type { Results, TrackRecord } from "@/lib/types";
import { num, pct, signed } from "@/lib/colors";
import { dayMonth, longDate, verdict } from "@/lib/format";
import { name } from "@/lib/models";
import Forest from "@/components/Forest";
import Reliability from "@/components/Reliability";
import LeadPanels from "@/components/LeadPanels";
import Wrack from "@/components/Wrack";
import { ErrorBox, Loading } from "@/components/State";

const ORDER = ["M2", "M2_fc", "M1", "M1_fc", "P1", "B0", "B2", "B3_fc"];
const SITE: Record<string, string> = {
  atlantic_pier: "Atlantic Pier", commercial_pier: "Commercial Pier", county_line: "County Line", the_palms: "The Palms",
  sea_ranch_lakes: "Sea Ranch Lakes", mj_state_park: "MJ State Park", bougainvillea_terrace: "Bougainvillea Terrace", hillsboro_mile_1173: "1173 Hillsboro Mile",
};

export default function TrackRecordPage() {
  const tr = useJson<TrackRecord>("/api/v1/track_record.json");
  const res = useJson<Results>("/api/v1/results.json");
  const [season, setSeason] = useState("2025-2026");

  const served = res.state === "ready" ? res.data.headline.rows.find((r) => r.season === "2025-2026" && r.model === "M2") : undefined;
  const v = served ? verdict(served.bss_ci[0], served.bss_ci[1]) : null;
  const lede = !served ? "Loading the scorecard…" :
    v === "worse" ? "On the two seasons it never saw, the forecast shown on the site did slightly worse than just quoting the calendar average."
    : v === "better" ? "On the two seasons it never saw, the forecast shown on the site did better than just quoting the calendar average."
    : "On the two seasons it never saw, the forecast shown on the site did no better or worse than just quoting the calendar average.";

  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <h1>Track record</h1>
          <p>{lede}</p>
        </div>
        <Wrack />
      </div>

      <section className="section on-paper" aria-labelledby="live-h">
        <div className="wrap">
          <div className="section-head">
            <h2 id="live-h">Live forecasts</h2>
            <p>Every forecast is frozen the day it is issued and scored when beach reports for its target date arrive.</p>
          </div>
          {tr.state === "loading" && <Loading what="live track record" />}
          {tr.state === "error" && <ErrorBox message={tr.message} />}
          {tr.state === "ready" && (tr.data.n === 0 ? (
            <div className="callout">
              <p><strong>Nothing to score yet.</strong> No live forecast has matured. {tr.data.note}</p>
              <p className="muted small" style={{ marginTop: 8 }}>Updated {dayMonth(tr.data.updated_utc)}.</p>
            </div>
          ) : (
            <div className="two">
              <div>
                <p className="answer">{num(tr.data.bss_vs_climatology)}</p>
                <p>Brier skill against the calendar average over <strong>{tr.data.n}</strong> scored site-days. Above zero is better.</p>
              </div>
              <table className="tbl"><tbody>
                <tr><th>Brier, served forecast</th><td className="num">{num(tr.data.brier, 4)}</td></tr>
                <tr><th>Brier, calendar average</th><td className="num">{num(tr.data.brier_climatology, 4)}</td></tr>
                <tr><th>ROC-AUC</th><td className="num">{num(tr.data.auc ?? null)}</td></tr>
                <tr><th>Observed rough-day rate</th><td className="num">{pct(tr.data.event_rate, 1)}</td></tr>
              </tbody></table>
            </div>
          ))}
        </div>
      </section>

      <section className="section on-paper" aria-labelledby="test-h">
        <div className="wrap">
          <div className="section-head">
            <h2 id="test-h">The held-out seasons</h2>
            <p>The models were frozen, then scored once on 2025 and 2026. Whiskers are 95% weekly block-bootstrap intervals. A difference counts only if the whisker stays clear of zero.</p>
          </div>
          {res.state === "loading" && <Loading what="test results" />}
          {res.state === "error" && <ErrorBox message={res.message} />}
          {res.state === "ready" && (() => {
            const rows = res.data.headline.rows.filter((r) => r.season === season && r.model !== "B1");
            rows.sort((a, b) => ORDER.indexOf(a.model) - ORDER.indexOf(b.model));
            const all = res.data.headline.rows.filter((r) => r.season === season);
            all.sort((a, b) => (b.auc ?? 0) - (a.auc ?? 0));
            return (
              <>
                <div className="seg" role="group" aria-label="Season" style={{ marginBottom: 28 }}>
                  {["2025-2026", "2025", "2026"].map((s) => (
                    <button key={s} type="button" aria-pressed={season === s} onClick={() => setSeason(s)}>{s === "2025-2026" ? "Both seasons" : s}</button>
                  ))}
                </div>
                <h3 style={{ marginBottom: 6 }}>Skill against the calendar average</h3>
                <p className="muted small">Brier skill. Zero means no better than quoting each beach’s calendar-day average. Hollow dots needed the target day’s real weather, so they are best cases.</p>
                <Forest
                  rows={rows.map((r) => ({
                    key: r.model, label: name(r.model), sub: r.upper_bound ? "best case: used target-day weather" : "issue-time data only",
                    value: r.bss_vs_climatology, lo: r.bss_ci[0], hi: r.bss_ci[1], hollow: r.upper_bound, zeroTest: true,
                    text: `${signed(r.bss_vs_climatology)} (${signed(r.bss_ci[0])} to ${signed(r.bss_ci[1])})`,
                  }))}
                  domain={[-0.2, 0.15]} ticks={[-0.2, -0.1, 0, 0.1]} zero={0} fmt={(x) => (x === 0 ? "0" : signed(x, 1))}
                  leftHint="worse than the calendar" zeroLabel="calendar average" rightHint="better"
                />
                <h3 style={{ margin: "48px 0 6px" }}>Telling rough days from calm ones</h3>
                <p className="muted small">ROC-AUC. 0.5 is a coin flip; 1 is perfect. Models here are sorted best to worst.</p>
                <Forest
                  rows={all.map((r) => ({
                    key: r.model, label: name(r.model), value: r.auc, lo: r.auc_ci[0], hi: r.auc_ci[1], hollow: r.upper_bound,
                    text: `${num(r.auc)} (${num(r.auc_ci[0])} to ${num(r.auc_ci[1])})`,
                  }))}
                  domain={[0.45, 0.85]} ticks={[0.5, 0.6, 0.7, 0.8]} zero={0.5} fmt={(x) => x.toFixed(1)}
                  leftHint="worse than a coin flip" zeroLabel="coin flip" rightHint="better"
                  caption={`Source: ${res.data.headline.source}. Test seasons unlocked ${dayMonth(res.data.test_unlocked_utc)}, after the models were frozen.`}
                />
              </>
            );
          })()}
        </div>
      </section>

      {res.state === "ready" && (
        <>
          <section className="section on-paper" aria-labelledby="lead-h">
            <div className="wrap">
              <div className="section-head">
                <h2 id="lead-h">Does looking further ahead cost skill?</h2>
                <p>Skill against the calendar average at each forecast day, with the 95% band. The best-case hybrid stays above zero at every forecast day, the served model stays below it, and the drift model alone drops off at five and seven days.</p>
              </div>
              <LeadPanels rows={res.data.headline.by_lead} models={["M2", "M1", "M1_fc", "B0", "P1"]} />
              <p className="muted small" style={{ marginTop: 16 }}>Source: {res.data.headline.source}.</p>
            </div>
          </section>

          <section className="section on-paper" aria-labelledby="rel-h">
            <div className="wrap two">
              <div>
                <div className="section-head">
                  <h2 id="rel-h">When it says 20%, what happens?</h2>
                  <p>
                    Points above the diagonal mean the model forecast too low. The served model was calibrated on the quiet 2024 season, then met the
                    high-sargassum 2025 and 2026 seasons (2026 had the highest rough-day rate on record), and it under-forecast. The 80% ranges shown on the beach rows come from this same test data.
                  </p>
                </div>
                <p className="muted small">Source: {res.data.reliability.source}</p>
              </div>
              <Reliability bins={res.data.reliability.bins} models={["B1", "M1_fc", "M2"]} />
            </div>
          </section>

          <section className="section on-paper" aria-labelledby="miss-h">
            <div className="wrap">
              <div className="section-head">
                <h2 id="miss-h">Where it was most wrong</h2>
                <p>The ten worst misses: forecasts of {pct(Math.max(...res.data.gallery.rows.map((g) => Number(g.M2))), 1)} or less, followed by volunteer reports of brown water or a smell. Causes come from simple fixed rules, so read them as hints.</p>
              </div>
              <div className="table-wrap">
                <table className="tbl">
                  <thead><tr><th>Beach</th><th>Date</th><th className="num">Days ahead</th><th className="num">Served forecast</th><th className="num">Calendar average</th><th>Likely cause</th></tr></thead>
                  <tbody>
                    {res.data.gallery.rows.map((g) => (
                      <tr key={String(g.rank)}>
                        <td>{SITE[String(g.site)] ?? String(g.site)}</td>
                        <td>{longDate(String(g.date))}</td>
                        <td className="num">{g.lead}</td>
                        <td className="num">{pct(Number(g.M2), 1)}</td>
                        <td className="num">{pct(Number(g.B1), 1)}</td>
                        <td><span className="tag">{g.cause}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted small" style={{ marginTop: 12 }}>Source: {res.data.gallery.source}.</p>
            </div>
          </section>
        </>
      )}
    </>
  );
}
