"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useJson } from "@/lib/useJson";
import type { DriftOverlay, Forecast, Results } from "@/lib/types";
import { PROB_LEGEND, pct, probColor, signed } from "@/lib/colors";
import { longDate, shortDate, verdict, versusUsual } from "@/lib/format";
import SeaChart from "@/components/SeaChart";
import LeadBar from "@/components/LeadBar";
import Wrack from "@/components/Wrack";
import BeachLedger from "@/components/BeachLedger";
import DotStrip from "@/components/DotStrip";
import HeroTable from "@/components/HeroTable";
import { ErrorBox } from "@/components/State";

function story(f: Forecast, lead: number) {
  const rows = f.sites.map((s) => ({ s, l: s.leads.find((x) => x.lead_days === lead)! })).filter((r) => r.l);
  const top = rows.reduce((a, b) => (b.l.probability > a.l.probability ? b : a));
  const p = top.l.probability;
  const v = versusUsual(p, top.l.climatology);
  const headline = p < 0.1 ? "A quiet outlook for Broward’s beaches." : p < 0.3 ? `Some sargassum risk at ${top.s.name}.` : `${top.s.name} is the beach to watch.`;
  return { top, p, v, headline, date: longDate(top.l.target_date), inSeason: top.l.in_validated_season, n: rows.length };
}

export default function Home() {
  const fc = useJson<Forecast>("/api/v1/forecast/latest.json");
  const drift = useJson<DriftOverlay>("/api/v1/drift/latest.geojson");
  const res = useJson<Results>("/api/v1/results.json");
  const [lead, setLead] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const [stick, setStick] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStick(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [fc.state]);

  if (fc.state === "loading")
    return <section className="hero"><div className="wrap hero-copy"><h1>Reading the latest forecast…</h1></div><Wrack /></section>;
  if (fc.state === "error")
    return <section className="hero"><div className="wrap hero-copy"><h1>The forecast didn’t load.</h1><div className="hero-note"><ErrorBox message={fc.message} /></div></div><Wrack /></section>;
  const f = fc.data;
  if (!f.sites?.length)
    return <section className="hero"><div className="wrap hero-copy"><h1>No forecast has been published yet.</h1></div><Wrack /></section>;

  const stops = f.sites[0].leads.map((l) => ({ lead_days: l.lead_days, target_date: l.target_date }));
  const st = story(f, lead);
  const m2 = res.state === "ready" ? res.data.headline.rows.find((r) => r.season === "2025-2026" && r.model === "M2") : undefined;
  const m1 = res.state === "ready" ? res.data.headline.rows.find((r) => r.season === "2025-2026" && r.model === "M1") : undefined;
  const bt = res.state === "ready" ? res.data.backtest.all_leads_and_budgets_vs_climatology : undefined;

  return (
    <>
      <section className="hero" aria-labelledby="hero-h">
        <SeaChart drift={drift.state === "ready" ? drift.data : null} lead={lead} markerColor={probColor(st.p)} />
        <div className="wrap hero-copy">
          <h1 id="hero-h">{st.headline}</h1>
          <p className="hero-lede">
            On {st.date}, the highest chance of brown water or a smell at any of the {st.n} beaches is <strong>{pct(st.p)}</strong> at {st.top.s.name}.
            That is {st.v.word} for the date ({pct(st.top.l.climatology)}).
          </p>
          {(!st.inSeason || f.preview) && (
            <p className="hero-note">
              {!st.inSeason && "This date is outside the March to October season the model was tested on, so treat it as a rough guide. "}
              {f.preview && f.preview_note}
            </p>
          )}
        </div>
        <div className="hero-dock wrap">
          <LeadBar stops={stops} value={lead} onChange={setLead} title="Forecast for" />
        </div>
        <HeroTable f={f} lead={lead} defaultOpen className="dt-hero" />
        <Wrack />
      </section>
      <HeroTable f={f} lead={lead} defaultOpen={false} className="dt-below" />
      <div ref={sentinel} aria-hidden="true" />

      <div className={`stick${stick ? " show" : ""}`} aria-hidden={!stick}>
        <div className="wrap">
          <p className="what">Forecast for</p>
          <LeadBar stops={stops} value={lead} onChange={setLead} compact />
        </div>
      </div>

      <div className="caveat on-paper">
        <div className="wrap">
          <p>{f.disclaimer}</p>
          <Link href="/track-record/">See the full record</Link>
        </div>
      </div>

      <section className="section on-paper" id="beaches" aria-labelledby="beaches-h">
        <div className="wrap">
          <div className="reading">
            <div className="section-head" style={{ marginBottom: 0 }}>
              <h2 id="beaches-h">Beach by beach, for {shortDate(st.top.l.target_date)}</h2>
              <p>A rough day means volunteers reported brown water or a smell. Each row is a beach; open it for the week ahead.</p>
            </div>
            <div className="key" aria-label="How to read the dots">
              <div className="row"><div style={{ width: 200, flex: "none" }}><DotStrip p={0.3} usual={0.12} /></div><span>20 dots stand for 20 days like this one. Filled dots are the days with a rough day. The triangle marks what is usual for the date.</span></div>
              <div className="legend" style={{ margin: 0 }} aria-label="Buoy colour legend">
                {PROB_LEGEND.map((l) => (<span key={l.label}><i style={{ background: l.color }} />{l.label}</span>))}
              </div>
            </div>
          </div>
          <BeachLedger f={f} lead={lead} open={open} onOpen={setOpen} />
        </div>
      </section>

      <section className="section on-paper" aria-labelledby="trust-h">
        <div className="wrap">
          <div className="section-head">
            <h2 id="trust-h">How far to trust it</h2>
            <p>The forecast was scored once on the 2025 and 2026 seasons, which it never saw while it was being built. “Better” and “worse” mean the 95% interval excludes zero.</p>
          </div>
          {res.state === "ready" && m2 && m1 && bt ? (
            <div className="ledger">
              <div className="ledger-row">
                <div><h3>The forecast shown on this page</h3><p>Compared with simply quoting the calendar average for each beach and date. Brier skill above zero beats the calendar.</p></div>
                <div><strong>{signed(m2.bss_vs_climatology)}</strong> <span className="muted small">95% interval {signed(m2.bss_ci[0])} to {signed(m2.bss_ci[1])}</span></div>
                <div><span className={`chip ${verdict(m2.bss_ci[0], m2.bss_ci[1]).replace(/ /g, "-")}`}>{verdict(m2.bss_ci[0], m2.bss_ci[1])}</span></div>
              </div>
              <div className="ledger-row">
                <div><h3>Same model with the target day’s weather known</h3><p>A best case no live forecast can match, because the weather has to be forecast too.</p></div>
                <div><strong>{signed(m1.bss_vs_climatology)}</strong> <span className="muted small">95% interval {signed(m1.bss_ci[0])} to {signed(m1.bss_ci[1])}</span></div>
                <div><span className={`chip ${verdict(m1.bss_ci[0], m1.bss_ci[1]).replace(/ /g, "-")}`}>{verdict(m1.bss_ci[0], m1.bss_ci[1])}</span></div>
              </div>
              <div className="ledger-row">
                <div><h3>Crew planning from the forecast</h3><p>In the simulated backtest, planning from the forecast beat planning from the calendar average in {bt.forecast?.better} of {bt.forecast?.cells} budget and booking combinations.</p></div>
                <div><strong>{bt.forecast?.better} better, {bt.forecast?.worse} worse</strong></div>
                <div><Link className="cta" href="/planner/">Open the planner</Link></div>
              </div>
            </div>
          ) : res.state === "error" ? <ErrorBox message={res.message} /> : <p className="muted">Loading results…</p>}
          <p style={{ marginTop: 24 }}><Link className="cta" href="/track-record/">Read the full track record</Link></p>
        </div>
      </section>

      <section className="section on-paper" aria-labelledby="how-h">
        <div className="wrap">
          <div className="section-head"><h2 id="how-h">Where the forecast comes from</h2></div>
          <ol className="steps">
            <li><h3>Spot the weed</h3><p>NOAA satellite images show where floating sargassum is, every day.</p></li>
            <li><h3>Let it drift</h3><p>A drift model carries it with Copernicus ocean currents and a little wind push, and counts what comes within 5 km of a beach.</p></li>
            <li><h3>Learn from volunteers</h3><p>A LightGBM model learns from FIU Sargassum Watch reports at the same 8 beaches, 2020 to 2023.</p></li>
            <li><h3>Calibrate and publish</h3><p>Probabilities are calibrated on 2024, frozen, and posted every day so they can be scored later.</p></li>
          </ol>
          <p style={{ marginTop: 24 }}><Link className="cta" href="/methods/">Read the methods and model card</Link></p>
        </div>
      </section>
    </>
  );
}
