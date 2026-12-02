"use client";
import { useJson } from "@/lib/useJson";
import type { Results } from "@/lib/types";
import { signed } from "@/lib/colors";
import { name } from "@/lib/models";
import Forest from "@/components/Forest";
import Wrack from "@/components/Wrack";
import { ErrorBox, Loading } from "@/components/State";

const LADDER = [
  { id: "B0", t: "Persistence", d: "The beach’s latest report up to 3 days old." },
  { id: "B1", t: "Climatology", d: "Each beach’s smoothed day-of-year rate of rough days, from training seasons only." },
  { id: "B2 and B3", t: "Satellite index", d: "A SIR-style satellite (AFAI) anomaly index, alone and with onshore wind." },
  { id: "P1", t: "Drift model", d: "Lagrangian drift (OpenDrift) of satellite-detected sargassum with Copernicus currents and 2% windage. Arrivals within 5 km count." },
  { id: "M1", t: "Hybrid model", d: "LightGBM on all of the above plus waves, currents and tides." },
  { id: "M2", t: "Served model", d: "M1 with isotonic calibration fit on 2024. This is what the site shows." },
  { id: "M1_fc and M2_fc", t: "Issue-time versions", d: "The same models using only data available when the forecast is issued." },
];

export default function Methods() {
  const res = useJson<Results>("/api/v1/results.json");
  return (
    <>
      <div className="page-head">
        <div className="wrap">
          <h1>Methods and model card</h1>
          <p>What is forecast, how, and what it can and cannot be used for.</p>
        </div>
        <Wrack />
      </div>

      <section className="section on-paper" aria-labelledby="what-h">
        <div className="wrap two">
          <div>
            <div className="section-head"><h2 id="what-h">What is forecast</h2></div>
            <p>
              The probability that each of 8 Broward County, Florida beaches has a moderate-or-worse sargassum day on a target day 1, 2, 3, 5 or 7 days
              ahead. This site calls that a rough day: the water is slightly or very brown, or the site smells.
            </p>
            <p>
              Ground truth is FIU Sargassum Watch citizen-science reports (2019 to 2026), merged to one label per beach per day by taking the worst
              report. The severity rules were frozen before any model was trained.
            </p>
          </div>
          <div>
            <div className="section-head"><h2>How it was tested</h2></div>
            <p>
              Training 2020 to 2023 (2019 used an older survey form), validation 2024, and test 2025 to 2026, scored once after the models were frozen.
            </p>
            <p>
              Models marked as best cases were trained and tested with weather and ocean conditions observed on the target day. Live forecasts use real
              forecasts of those conditions instead, so live skill is expected to be lower.
            </p>
          </div>
        </div>
      </section>

      <section className="section on-paper" aria-labelledby="ladder-h">
        <div className="wrap">
          <div className="section-head"><h2 id="ladder-h">The models, simplest first</h2><p>Each model has to beat the ones above it. Climatology and persistence are the bar.</p></div>
          <ol className="ladder">
            {LADDER.map((m) => (
              <li key={m.id}><span className="lid">{m.id}</span><div><h3>{m.t}</h3><p>{m.d}</p></div></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section on-paper" aria-labelledby="abl-h">
        <div className="wrap">
          <div className="section-head"><h2 id="abl-h">Does each input matter?</h2><p>Remove one input from the hybrid model and see how its Brier score changes. Right of zero means the model got worse without it.</p></div>
          {res.state === "loading" && <Loading what="results" />}
          {res.state === "error" && <ErrorBox message={res.message} />}
          {res.state === "ready" && (
            <Forest
              rows={res.data.ablation.rows.map((r) => ({
                key: r.model, label: r.model === "M1_fc" ? "Without any target-day weather" : `Without ${r.model.replace("M1_no_", "").replace("p1", "drift model").replace("afai", "satellite").replace("wind", "wind")}`,
                value: r.brier_minus_M1, lo: r.ci[0], hi: r.ci[1], text: `${signed(r.brier_minus_M1, 4)} (${signed(r.ci[0], 4)} to ${signed(r.ci[1], 4)}), ${r.verdict}`,
              }))}
              domain={[-0.004, 0.03]} ticks={[0, 0.01, 0.02, 0.03]} zero={0} fmt={(x) => x.toFixed(2)}
              leftHint="better without it" rightHint="worse without it"
              caption={`Sources: ${res.data.ablation.source}, ${res.data.headline.source}. Built from commit ${res.data.generated_from_commit}.`}
            />
          )}
        </div>
      </section>

      <section className="section on-paper" aria-labelledby="lim-h">
        <div className="wrap two">
          <div>
            <div className="section-head"><h2 id="lim-h">Intended use and limits</h2></div>
            <ul className="plain">
              <li>A research and planning aid for beach crews. <strong>Not a warning or public-health system.</strong></li>
              <li>Validated only for these 8 Broward beaches, March to October. Other places and months are unvalidated.</li>
              <li>Citizen reports are noisy, and a missing report is not a clean beach.</li>
              <li>The satellite record (MODIS AFAI) is expected to change in 2027. The pipeline raises an alarm if inputs go stale.</li>
              <li>The crew backtest is simulated. It assumes crews are booked in advance and only considers beaches that reported.</li>
            </ul>
          </div>
          <div>
            <div className="section-head"><h2>Data and credit</h2></div>
            <p>
              Beach observations: FIU Sargassum Watch (Marine Macroalgae Research Lab). Satellite AFAI: NOAA AOML Atlantic OceanWatch and USF Optical
              Oceanography Lab. Currents: E.U. Copernicus Marine Service Information. Winds and waves: Open-Meteo.com. Tides: NOAA CO-OPS.
            </p>
            <p>Full model card, data sources and code live in the <a href="https://github.com/nareshrajesh787/sargassum-forecast">GitHub repository</a>.</p>
          </div>
        </div>
      </section>
    </>
  );
}
