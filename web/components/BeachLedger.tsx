"use client";
import type { Forecast, SiteForecast } from "@/lib/types";
import { pct, probColor } from "@/lib/colors";
import { longDate, versusUsual } from "@/lib/format";
import DotStrip from "./DotStrip";
import LeadTrend from "./LeadTrend";

function Detail({ site, lead }: { site: SiteForecast; lead: number }) {
  const l = site.leads.find((x) => x.lead_days === lead)!;
  const [lo, hi] = l.interval_80;
  const note =
    lo > l.probability
      ? `In 2025 and 2026, forecasts this low were followed by a rough day more often than they said (${pct(lo)} to ${pct(hi)} of the time). Read the dots as a floor, not a promise.`
      : hi < l.probability
        ? `In 2025 and 2026, forecasts this high were followed by a rough day less often than they said (${pct(lo)} to ${pct(hi)} of the time).`
        : `In 2025 and 2026, forecasts like this were followed by a rough day ${pct(lo)} to ${pct(hi)} of the time.`;
  return (
    <div className="beach-detail">
      <LeadTrend site={site} lead={lead} />
      <div>
        <dl>
          <dt>Forecast for {longDate(l.target_date)}</dt><dd>{pct(l.probability, 1)}</dd>
          <dt>Usual for the date</dt><dd>{pct(l.climatology, 1)}</dd>
          <dt>Forecast using only data known at issue time</dt><dd>{pct(l.issue_time_model_M2_fc, 1)}</dd>
          <dt>Drift model arrival index</dt><dd>{l.drift_index_P1 == null ? "not available" : l.drift_index_P1.toFixed(2)}</dd>
        </dl>
        <p style={{ marginTop: 16 }}>{note}</p>
      </div>
    </div>
  );
}

export default function BeachLedger({ f, lead, open, onOpen }: { f: Forecast; lead: number; open: string | null; onOpen: (id: string | null) => void }) {
  const sites = [...f.sites].sort((a, b) => b.lat - a.lat);
  return (
    <>
      <p className="shore-end">North: {sites[0].name}</p>
      <ul className="shore">
        {sites.map((s) => {
          const l = s.leads.find((x) => x.lead_days === lead);
          if (!l) return null;
          const v = versusUsual(l.probability, l.climatology);
          const isOpen = open === s.id;
          return (
            <li className="beach" key={s.id}>
              <button type="button" aria-expanded={isOpen} aria-controls={`d-${s.id}`} onClick={() => onOpen(isOpen ? null : s.id)}>
                <span className="buoy" style={{ background: probColor(l.probability) }} aria-hidden="true" />
                <span className="nm">{s.name}</span>
                <span className="dots-cell"><DotStrip p={l.probability} usual={l.climatology} /></span>
                <span className="big">{pct(l.probability)}</span>
                <span className="vs"><b className={v.tone === "up" ? "up" : v.tone === "down" ? "down" : ""}>{v.word}</b><br />usual {pct(l.climatology)}, similar forecasts verified {pct(l.interval_80[0])} to {pct(l.interval_80[1])}</span>
              </button>
              {isOpen && <div id={`d-${s.id}`}><Detail site={s} lead={lead} /></div>}
            </li>
          );
        })}
      </ul>
      <p className="shore-end" style={{ marginTop: 4 }}>South: {sites[sites.length - 1].name}</p>
    </>
  );
}
