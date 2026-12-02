/** The wrack line: the scalloped edge where the sea meets the paper, with a few strands of weed left on it. Static, decorative. */
function rng(seed: number) { let s = seed; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const edge = (x: number) => 30 + 7 * Math.sin(x / 70) + 4 * Math.sin(x / 23 + 1.3) + 2 * Math.sin(x / 9);

const PATH = (() => {
  let d = "M0 56 L0 " + edge(0).toFixed(1);
  for (let x = 8; x <= 1440; x += 8) d += ` L${x} ${edge(x).toFixed(1)}`;
  return d + " L1440 56 Z";
})();
const SPECKS = (() => {
  const r = rng(7); const out: { x: number; y: number; r: number; c: string }[] = [];
  const cols = ["#f0b429", "#d98a0b", "#a9570a", "#f0b429"];
  for (let i = 0; i < 70; i++) {
    const x = r() * 1440; out.push({ x, y: edge(x) - 1 - r() * 7, r: 1.2 + r() * 2.6, c: cols[Math.floor(r() * cols.length)] });
  }
  return out;
})();

export default function Wrack({ fill = "var(--paper)" }: { fill?: string }) {
  return (
    <svg className="wrack" viewBox="0 0 1440 56" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      {SPECKS.map((s, i) => (<circle key={i} cx={s.x} cy={s.y} r={s.r} fill={s.c} opacity={0.92} />))}
      <path d={PATH} fill={fill} />
    </svg>
  );
}
