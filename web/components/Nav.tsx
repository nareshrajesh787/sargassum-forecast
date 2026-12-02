"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useJson } from "@/lib/useJson";
import type { Forecast } from "@/lib/types";
import { ageDays, dayMonth } from "@/lib/format";

const LINKS = [
  { href: "/", label: "Forecast" },
  { href: "/planner/", label: "Crew planner" },
  { href: "/track-record/", label: "Track record" },
  { href: "/methods/", label: "Methods" },
];

function Freshness() {
  const fc = useJson<Forecast>("/api/v1/forecast/latest.json");
  if (fc.state !== "ready") return null;
  const age = ageDays(fc.data.issue_date);
  const stale = age > 2;
  const when = age <= 0 ? "today" : age === 1 ? "yesterday" : `${age} days ago`;
  return (
    <span className={`fresh${stale ? " stale" : ""}`} title={`Issued ${fc.data.issue_time}`}>
      <i aria-hidden="true" />
      Issued {dayMonth(fc.data.issue_date)}, {when}
      {stale && <span className="visually-hint">: newer forecast expected</span>}
    </span>
  );
}

export default function Nav() {
  const path = usePathname();
  const home = path === "/";
  return (
    <header className={`site-header${home ? " on-sea" : ""}`}>
      <div className="wrap">
        <Link className="brand" href="/">Broward sargassum forecast</Link>
        <nav aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href || path + "/" === l.href ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        <Freshness />
      </div>
    </header>
  );
}
