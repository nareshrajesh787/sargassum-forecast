"use client";
import { useState } from "react";
import { pct } from "@/lib/colors";
import { name } from "@/lib/models";

type Bin = { model: string; p_mean: number; obs_freq: number; n: number };
const STYLE: Record<string, { c: string; dash?: string }> = {
  B1: { c: "#4a646c", dash: "4 4" },
  M1_fc: { c: "#0b6f7e" },
  M2: { c: "#b87306" },
};

/** Reliability diagram: forecast probability against how often a rough day really followed. Diagonal = perfectly calibrated. */
export default function Reliability({ bins, models }: { bins: Bin[]; models: string[] }) {
  const [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null);
  const W = 520, H = 440, L = 58, B = 54, T = 16, R = 70, max = 0.7;
  const sx = (v: number) => L + (Math.min(v, max) / max) * (W - L - R);
  const sy = (v: number) => H - B - (Math.min(v, max) / max) * (H - B - T);
  const ticks = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
  return (
    <figure className="chart" style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Reliability diagram: forecast probability against observed frequency on the 2025 and 2026 seasons">
        <polygon points={`${sx(0)},${sy(0)} ${sx(max)},${sy(max)} ${sx(0)},${sy(max)}`} fill="var(--weed)" opacity={0.1} />
        {ticks.map((t) => (
          <g key={t}>
            <line x1={sx(0)} x2={sx(max)} y1={sy(t)} y2={sy(t)} stroke="var(--line)" />
            <text x={L - 10} y={sy(t) + 4} fontSize={12} textAnchor="end">{pct(t)}</text>
            <text x={sx(t)} y={H - B + 20} fontSize={12} textAnchor="middle">{pct(t)}</text>
          </g>
        ))}
        <line x1={sx(0)} y1={sy(0)} x2={sx(max)} y2={sy(max)} stroke="var(--ink)" strokeWidth={1.5} />
        <text x={sx(0.5) + 8} y={sy(0.5) + 18} fontSize={12} fill="var(--ink)" transform={`rotate(-38 ${sx(0.5) + 8} ${sy(0.5) + 18})`} style={{ fill: "var(--ink)" }}>perfectly calibrated</text>
        <text x={sx(0.02)} y={sy(0.66)} fontSize={12.5} style={{ fill: "var(--weed-ink)", fontWeight: 600 }}>Above the line: rough days came more often than forecast</text>
        <text x={(L + W - R) / 2} y={H - 8} fontSize={13} textAnchor="middle">Forecast probability</text>
        <text x={14} y={(H - B) / 2} fontSize={13} textAnchor="middle" transform={`rotate(-90 14 ${(H - B) / 2})`}>How often a rough day followed</text>
        {models.map((m) => {
          const b = bins.filter((x) => x.model === m).sort((a, c) => a.p_mean - c.p_mean);
          const st = STYLE[m] ?? { c: "#082530" };
          return (
            <g key={m}>
              <polyline fill="none" stroke={st.c} strokeWidth={2.5} strokeDasharray={st.dash} points={b.map((x) => `${sx(x.p_mean)},${sy(x.obs_freq)}`).join(" ")} />
              {b.map((x, i) => {
                const text = `${name(m)}: forecast ${pct(x.p_mean, 1)}, rough day followed ${pct(x.obs_freq, 1)} of the time (${x.n} site-days)`;
                const show = () => setTip({ x: sx(x.p_mean), y: sy(x.obs_freq), text });
                return (<circle key={i} cx={sx(x.p_mean)} cy={sy(x.obs_freq)} r={5.5} fill={st.c} stroke="var(--paper)" strokeWidth={2}
                  tabIndex={0} aria-label={text} onMouseEnter={show} onFocus={show} onMouseLeave={() => setTip(null)} onBlur={() => setTip(null)} />);
              })}
            </g>
          );
        })}
      </svg>
      {tip && <div role="tooltip" className="tip" style={{ left: `${(tip.x / W) * 100}%`, top: `${(tip.y / H) * 100}%` }}>{tip.text}</div>}
      <div className="legend">
        {models.map((m) => (<span key={m}><i style={{ background: STYLE[m]?.c }} />{name(m)}</span>))}
      </div>
    </figure>
  );
}
