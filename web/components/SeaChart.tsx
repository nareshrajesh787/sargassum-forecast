"use client";
import { useEffect, useRef } from "react";
import { LAND } from "@/lib/land";
import type { DriftOverlay } from "@/lib/types";

const LAT_TOP = 28.7, LAT_SPAN = 5.7, BROW: [number, number] = [-80.12, 26.15], COS = Math.cos((26.15 * Math.PI) / 180);
type Pt = [number, number, number]; // lon, lat, phase

type Props = { drift: DriftOverlay | null; lead: number; markerColor: string };

function setsFrom(drift: DriftOverlay | null): Map<number, Pt[]> {
  const m = new Map<number, Pt[]>();
  drift?.features.forEach((f) => {
    m.set(f.properties.lead, f.geometry.coordinates.map((c, i) => [c[0], c[1], (i * 2.399) % 6.283] as Pt));
  });
  return m;
}

/** The hero: a chart of the Florida Straits where simulated sargassum clumps drift toward Broward County. */
export default function SeaChart({ drift, lead, markerColor }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ sets: setsFrom(drift), lead, markerColor });
  live.current = { sets: setsFrom(drift), lead, markerColor };
  const count = live.current.sets.get(lead)?.length ?? 0;

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, k = 1, ax = 0.66, oy = 0, raf = 0, visible = true;
    let land: HTMLCanvasElement | null = null;
    const t0 = performance.now();
    let shown = live.current.lead, prev = shown, tSwitch = -9999;
    const proj = (lon: number, lat: number): [number, number] => [ax * W + (lon - BROW[0]) * COS * k, oy + (LAT_TOP - lat) * k];
    const family = getComputedStyle(cv).fontFamily;

    function layout() {
      const r = cv!.getBoundingClientRect();
      W = r.width; H = r.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv!.width = Math.round(W * dpr); cv!.height = Math.round(H * dpr);
      k = H / LAT_SPAN;
      const narrow = W < 700;
      ax = W > 1000 ? 0.66 : W > 700 ? 0.58 : 0.32;
      oy = narrow ? 0.3 * H - (LAT_TOP - BROW[1]) * k : W >= 1240 ? 0.27 * H - (LAT_TOP - BROW[1]) * k : 0.02 * H;
      land = document.createElement("canvas");
      land.width = cv!.width; land.height = cv!.height;
      const c = land.getContext("2d")!;
      c.scale(dpr, dpr);
      // graticule
      c.lineWidth = 1; c.strokeStyle = "rgba(230,242,241,0.07)"; c.fillStyle = "rgba(169,200,204,0.55)"; c.font = `11px ${family}`;
      for (let lat = 22; lat <= 29; lat++) { const y = proj(0, lat)[1]; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.textAlign = "right"; c.fillText(`${lat}°N`, W - 10, y - 5); }
      for (let lon = -88; lon <= -70; lon++) { const x = proj(lon, 0)[0]; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); if (x > 20 && x < W - 60) { c.textAlign = "left"; c.fillText(`${-lon}°W`, x + 5, 92); } }
      // land
      const trace = () => { c.beginPath(); for (const ring of LAND) { ring.forEach(([lon, lat], i) => { const [x, y] = proj(lon, lat); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); } };
      trace(); c.fillStyle = "#12303a"; c.fill();
      c.lineJoin = "round"; c.strokeStyle = "rgba(90,166,176,0.14)"; c.lineWidth = 7; trace(); c.stroke();
      c.strokeStyle = "rgba(90,166,176,0.85)"; c.lineWidth = 1.1; trace(); c.stroke();
    }

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      const { sets, lead: L, markerColor: mc } = live.current;
      if (L !== shown) { prev = shown; shown = L; tSwitch = now; }
      const dpr = cv!.width / W;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, W, H);
      if (land) ctx!.drawImage(land, 0, 0, W, H);
      const t = (now - t0) / 1000;
      const sw = reduce ? 1 : Math.min(1, (now - tSwitch) / 700);
      const e = sw * sw * (3 - 2 * sw);
      const leads = [...sets.keys()].sort((a, b) => a - b);

      // ghosts: where the weed was on earlier days
      ctx!.fillStyle = "rgba(240,180,41,0.2)";
      for (const l of leads) if (l < L) for (const p of sets.get(l)!) { const [x, y] = proj(p[0], p[1]); ctx!.fillRect(x - 0.9, y - 0.9, 1.8, 1.8); }

      const draw = (pts: Pt[], a: number) => {
        if (a <= 0.01) return;
        for (const p of pts) {
          const [x0, y0] = proj(p[0], p[1]);
          const intro = reduce ? 1 : Math.min(1, Math.max(0, (t - 0.25 - (1 - (x0 / W)) * 0.9) / 0.6));
          const al = a * intro;
          if (al <= 0.01) continue;
          const x = x0 + (reduce ? 0 : Math.sin(t / 2.3 + p[2]) * 1.4), y = y0 + (reduce ? 0 : Math.cos(t / 2.9 + p[2] * 1.7) * 1.4);
          ctx!.fillStyle = `rgba(240,180,41,${0.13 * al})`; ctx!.beginPath(); ctx!.arc(x, y, 7, 0, 6.283); ctx!.fill();
          ctx!.fillStyle = `rgba(247,200,80,${0.95 * al})`; ctx!.beginPath(); ctx!.arc(x, y, 2.3, 0, 6.283); ctx!.fill();
        }
      };
      if (e < 1 && prev !== shown) draw(sets.get(prev) ?? [], 1 - e);
      draw(sets.get(shown) ?? [], e < 1 && prev !== shown ? e : 1);

      // Broward marker
      const [bx, by] = proj(BROW[0], BROW[1]);
      if (!reduce && t > 1.2 && t < 7) {
        const ph = ((t - 1.2) % 2) / 2;
        ctx!.strokeStyle = `rgba(230,242,241,${0.7 * (1 - ph)})`; ctx!.lineWidth = 1.5;
        ctx!.beginPath(); ctx!.arc(bx, by, 8 + ph * 26, 0, 6.283); ctx!.stroke();
      }
      ctx!.fillStyle = mc; ctx!.strokeStyle = "#e6f2f1"; ctx!.lineWidth = 2.2;
      ctx!.beginPath(); ctx!.arc(bx, by, 7, 0, 6.283); ctx!.fill(); ctx!.stroke();
      ctx!.font = `600 13.5px ${family}`; ctx!.fillStyle = "#e6f2f1"; ctx!.textAlign = "left";
      ctx!.shadowColor = "rgba(3,26,36,0.9)"; ctx!.shadowBlur = 6;
      ctx!.fillText("Broward County beaches", bx + 16, by + 4.5);
      ctx!.shadowBlur = 0;
    }

    layout();
    const ro = new ResizeObserver(layout); ro.observe(cv);
    const io = new IntersectionObserver((en) => { visible = en[0].isIntersecting; }); io.observe(cv);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);

  return (
    <canvas ref={ref} role="img"
      aria-label={`Chart of Florida and the Bahamas. ${count} simulated sargassum clumps, shown where the drift model puts them ${lead} day${lead > 1 ? "s" : ""} ahead, with the Broward County beaches marked on the Florida coast.`} />
  );
}
