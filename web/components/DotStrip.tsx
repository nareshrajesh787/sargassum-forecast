import { pct } from "@/lib/colors";

/** Twenty dots = twenty days like this one. Filled share = chance of a rough day. Triangle = what's usual for the date. */
export default function DotStrip({ p, usual, large = false }: { p: number; usual: number; large?: boolean }) {
  const N = 20;
  return (
    <div className={`dots${large ? " lg" : ""}`} role="img"
      aria-label={`About ${(p * N).toFixed(1)} in ${N} days like this one would have brown water or smell (${pct(p, 1)}). Usual for the date: ${pct(usual, 1)}.`}>
      {Array.from({ length: N }, (_, i) => {
        const f = Math.min(1, Math.max(0, p * N - i));
        return <span key={i} className={`dot${f > 0 ? " on" : ""}`} style={{ ["--f" as string]: `${f * 100}%` }} />;
      })}
      <span className="usual" style={{ left: `calc((100% + 3px) / 20 * ${Math.floor(Math.min(0.999, usual) * N)} + (100% - 57px) / 20 * ${Math.min(0.999, usual) * N - Math.floor(Math.min(0.999, usual) * N)})` }} title={`Usual for the date: ${pct(usual, 1)}`} />
    </div>
  );
}
