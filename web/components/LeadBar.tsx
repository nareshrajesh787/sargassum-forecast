"use client";
import { useRef } from "react";
import { shortDate, weekday, dayNum } from "@/lib/format";

export type LeadStop = { lead_days: number; target_date: string };

/** Day picker laid out like a tide gauge: stops sit at their true spacing in days. */
export default function LeadBar({ stops, value, onChange, compact = false, title }: {
  stops: LeadStop[]; value: number; onChange: (lead: number) => void; compact?: boolean; title?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const lo = stops[0].lead_days, hi = stops[stops.length - 1].lead_days;
  const idx = stops.findIndex((s) => s.lead_days === value);
  const go = (i: number) => { const j = (i + stops.length) % stops.length; onChange(stops[j].lead_days); refs.current[j]?.focus(); };
  return (
    <div className={`leadbar${compact ? " compact" : ""}`}>
      {title && <p className="leadbar-title" id={compact ? "lead-title-c" : "lead-title"}>{title}</p>}
      <div className="rail" role="radiogroup" aria-labelledby={title ? (compact ? "lead-title-c" : "lead-title") : undefined} aria-label={title ? undefined : "Forecast day"}>
        {stops.map((s, i) => {
          const frac = (s.lead_days - lo) / (hi - lo);
          return (
            <button key={s.lead_days} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" className="stop"
              aria-checked={s.lead_days === value} tabIndex={s.lead_days === value ? 0 : -1}
              aria-label={`${shortDate(s.target_date)}, ${s.lead_days} day${s.lead_days > 1 ? "s" : ""} ahead`}
              style={{ left: `calc(22px + (100% - 44px) * ${frac})` }} onClick={() => onChange(s.lead_days)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); go(idx + 1); }
                if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); go(idx - 1); }
              }}>
              <span className="disc" />
              <span className="d">{weekday(s.target_date)} {dayNum(s.target_date)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
