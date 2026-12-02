// Sargassum ramp: pale sea-glass to deep wrack brown. Magnitude only, never identity.
const RAMP = ["#CFE0DD", "#F3D989", "#F0B429", "#D98A0B", "#A9570A", "#6B3308"];
const EDGES = [0.05, 0.1, 0.2, 0.3, 0.45];

export function probColor(p: number): string {
  let i = 0;
  while (i < EDGES.length && p >= EDGES[i]) i++;
  return RAMP[i];
}
export const PROB_LEGEND = [
  { label: "under 5%", color: RAMP[0] },
  { label: "5 to 10%", color: RAMP[1] },
  { label: "10 to 20%", color: RAMP[2] },
  { label: "20 to 30%", color: RAMP[3] },
  { label: "30 to 45%", color: RAMP[4] },
  { label: "45% and up", color: RAMP[5] },
];
export const pct = (x: number | null | undefined, d = 0) => (x == null ? "n/a" : `${(100 * x).toFixed(d)}%`);
export const num = (x: number | null | undefined, d = 3) => (x == null ? "n/a" : x.toFixed(d));
export const signed = (x: number | null | undefined, d = 3) => (x == null ? "n/a" : `${x >= 0 ? "+" : "−"}${Math.abs(x).toFixed(d)}`);
