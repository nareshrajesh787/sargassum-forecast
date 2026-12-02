import { verdict } from "@/lib/format";

export type FRow = { key: string; label: string; sub?: string; value: number | null; lo: number | null; hi: number | null; hollow?: boolean; text: string; zeroTest?: boolean };

/** Dot-and-whisker chart in HTML so text stays crisp. Whisker = 95% interval. Hollow dot = needs target-day weather (upper bound). */
export default function Forest({ rows, domain, ticks, zero, zeroLabel, leftHint, rightHint, fmt, caption }: {
  rows: FRow[]; domain: [number, number]; ticks: number[]; zero?: number; zeroLabel?: string;
  leftHint?: string; rightHint?: string; fmt: (x: number) => string; caption?: string;
}) {
  const pos = (v: number) => `${((Math.min(domain[1], Math.max(domain[0], v)) - domain[0]) / (domain[1] - domain[0])) * 100}%`;
  return (
    <figure className="chart forest">
      <div className="fr faxis" aria-hidden="true">
        <span />
        <div className="fplot">
          {ticks.map((t) => (<span key={t} className="ftick" style={{ left: pos(t) }}>{fmt(t)}</span>))}
        </div>
        <span />
      </div>
      {rows.map((r) => {
        const v = r.zeroTest && r.lo != null && r.hi != null ? verdict(r.lo, r.hi) : null;
        const tone = v === "better" ? "good" : v === "worse" ? "bad" : "flat";
        return (
          <div className={`fr ${tone}`} key={r.key}>
            <div><strong>{r.label}</strong>{r.sub && <div className="muted micro">{r.sub}</div>}</div>
            <div className="fplot" role="img" aria-label={`${r.label}: ${r.text}`}>
              {zero != null && <span className="fzero" style={{ left: pos(zero) }} />}
              {r.lo != null && r.hi != null && <span className="fwhisk" style={{ left: pos(r.lo), width: `calc(${pos(r.hi)} - ${pos(r.lo)})` }} />}
              {r.value != null && <span className={`fdot${r.hollow ? " hollow" : ""}`} style={{ left: pos(r.value) }} />}
            </div>
            <div className="small">{r.text}{v && <> <span className={`chip ${v.replace(/ /g, "-")}`}>{v}</span></>}</div>
          </div>
        );
      })}
      {(leftHint || rightHint) && (
        <div className="fr fhint" aria-hidden="true">
          <span />
          <div className="fhints"><span>{leftHint}</span>{zeroLabel && <span className="fzl">{zeroLabel}</span>}<span>{rightHint}</span></div>
          <span />
        </div>
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
