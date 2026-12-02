# WORKLOG

Append-only. One entry per session: what was done, what failed, what is unverified, next step.

## 2026-11-10 — Phase 0 (scaffold + archivers), branch `phase-0-scaffold`

**Done**
- uv project (Python 3.12, `uv.lock`), ruff, mypy, pytest; `Makefile` targets from CLAUDE.md
  (`labels/features/results/backtest` are placeholders that exit 1 until their phase).
- `.github/workflows/ci.yml` (PR → `make test`), `.claude/settings.json` (Stop hook runs `make test`;
  deny force-push, push to main, npm/vercel publish, writes to `data/test_lock/`).
- `pipeline/ingest/sir_archive.py` + `sir_archive.yml` (daily 19:30 UTC, 7-day look-back, missing day → log).
- `pipeline/ingest/fiu.py` + `fiu_snapshot.yml` (weekly). Full local snapshot pulled: 14,298 unique entries.
- Moved `SPEC.md` → `docs/SPEC.md` (content unchanged) to match CLAUDE.md/KICKOFF.md paths.

**Deviations / conflicts (for owner)**
- SIR storage: files are ~7.4 MB/day (risk KMZ 1.56 MB + currents KMZ 3.6 MB + PDF 2.3 MB) ≈ 2.7 GB/year,
  beyond plain git and free LFS (1 GB). The archiver keeps bytes out of git, commits
  `archive/sir/manifest.csv` (sha256 per file) and uploads bytes to monthly prereleases `sir-archive-YYYY-MM`.
- SPEC says SIR has no history ("June 2022–2025 → 404"). Reality on 2026-11-10: SIR serves every day from
  **2025-07-01** onward (binary search + 71 weekly samples, 0 gaps); 2025-06-15 and earlier → 404 for KMZ.
  Looks like a rolling window, so the 2025 test season's SIR files may disappear. A full local copy is being
  saved to `data/raw/sir/` (not committed, not uploaded).
- FIU raw snapshots are not committed or uploaded anywhere (public repo + data-courtesy rule); the weekly job
  commits only a summary row to `archive/fiu/manifest.csv`. Durable raw storage = local `data/raw/fiu/`.
- FIU API rate limit: `X-RateLimit-Limit: 5`; bursts get HTTP 429. Adapter paces 13 s/page, honours
  `Retry-After`, resumes `.partial` snapshots. Full pull ≈ 3.5 min.

**Failed / blocked**
- Creating the `sir-archive-2026-11` GitHub release from this machine was blocked by the session's permission
  classifier, so "SIR archiver has committed today's files" is only satisfied after merge, when the scheduled
  (or manually dispatched) workflow runs on `main`. Archiver verified locally (no upload).

**Unverified**: the Actions workflows have not run yet (scheduled/dispatch workflows only run from `main`).
`ci.yml` is verified by this PR. FIU courtesy-email status unknown to the agent.

**Next**: owner merges → dispatch `sir-archive` (optionally `days=500` to capture the full 2025-07-01+ window
as release assets) → Phase 1.

## 2026-11-10 — Phase 1 (data spike), branch `phase-1-data-spike` (stacked on `phase-0-scaffold`)

**Done**
- Adapters: `pipeline/ingest/afai.py` (ERDDAP netCDF, month by month, throughput log),
  `pipeline/ingest/copernicus.py` (catalogue + `subset_smoc`), `pipeline/ingest/openmeteo.py` (marine currents/waves,
  historical-forecast winds, previous-runs lead-L winds), `pipeline/geo.py` (Natural Earth distance-to-coast),
  `pipeline/sites.py` (8 sites, median-GPS coordinates + name aliases), `pipeline/labels/fiu_labels.py` (frozen rules).
- Cached locally: AFAI 1D + 3D, full box 23–28N 82–78W at 0.015°, Mar–Oct 2019–2026 (all seasons, not just one);
  Open-Meteo 2022-01-01 → 2026-10-31 for 8 sites; FIU snapshot; SIR back-fill from 2025-06-28 (`data/raw/sir/`).
- `make spike` regenerates `outputs/spike/*.json`, `outputs/spike/comparison.csv` and `outputs/feasibility/*` from cache.
- `docs/FEASIBILITY.md` with go/no-go per source; `docs/DATA_SOURCES.md` updated; 49 offline tests.

**Conflicts with SPEC (raised at G1; SPEC not edited)**
1. SIR history is online from 2025-07-01 (SPEC: none).
2. Copernicus SMOC hourly starts 2020-11-01 (SPEC: 2-year rolling, physics from 2022). GLORYS12 (same grid) is daily-only.
3. No historical forecast archive for currents. Lead-specific winds only from 2024-01-19. The leakage rule "archived forecasts
   wherever possible" can be met only for winds, 2024+.
4. 2019 FIU form had no water-colour question → 2019 severity cannot reach 3 (frozen rules unchanged).
5. Severity precedence was not specified; `none_first` chosen because it reproduces the spike counts (definition, not tuning).
6. ERDDAP ≈ 590K values/s (SPEC assumed ~30K/min), so no coarsening.

**Rule tension**: `spike/s06`, `s07`, `s08` read 2025–2026 labels because KICKOFF Phase 1 / G2 require reproducing the spike
numbers. Only the pre-registered fixed-rule metrics are computed; nothing fitted. Flagged in the outputs (`touches_test_seasons`).

**Failed / fixed during the session**
- FIU API 429 after 5 quick pages → paced + resumable.
- Open-Meteo `cell_selection=sea` snapped 3 sites to a land-side wave cell returning only nulls → marine feeds now query
  0.025° offshore and warn on all-null chunks. Re-pulled both marine feeds.
- Creating GitHub releases from this machine was blocked by the permission classifier (Phase 0 SIR upload).

**Unverified**: Copernicus data access/throughput (no credentials); Copernicus licence text not fetched; Open-Meteo call
weights are my estimate; spike definitions for s02/s03/s04/s08 were not recorded in SPEC, so some differences may be
definition gaps (see FEASIBILITY §5); FIU courtesy-email status.

**Next**: G1 decision (driver policy) → Phase 2 (labels into the feature store with `available_at`, Zarr AFAI, B0–B3).

## 2026-11-10 — Phase 2 (dataset + baselines), branch `phase-2-dataset-baselines` (stacked on `phase-1-data-spike`)

**G1 decision not answered.** The owner pasted Phases 2–3 without replying on the driver policy, so the defaults stated in
FEASIBILITY §7 were applied: perfect-prog drivers (flagged) + lead-L forecast-wind sensitivity; train 2020–2023
(2019-included sensitivity); P1 from 2021.

**Done**
- `pipeline/ingest/tides.py` (NOAA CO-OPS 8722956 hi/lo predictions); February AFAI cached for 30-day baselines.
- `pipeline/features/afai_grid.py`: block-median background, anomaly, detection (Wang & Hu 2016 threshold 1.79e-4,
  not tuned) → `data/interim/afai/{1D,3D}.zarr` + daily region stats. Seasons 2019–2024 only. Verified that the 3D
  product is the trailing composite d−2..d (3D-valid pixels ⊆ union of 1D valid pixels for d−2..d, 0 exceptions).
- `pipeline/features/build.py`: feature store v1 (39,505 rows × 61 features, seasons 2019–2024) with an `avail_<group>` column
  per group. Perfect-prog groups (wind_pp, waves_pp, curr_pp) are declared and tested as the only groups whose data is
  newer than the issue time. Lead-L forecast winds (wind_fc) are leakage-safe (2024 only).
- `models/baselines.py` (B0–B3, plus B3_fc = B3 fed lead-L forecast winds), `eval/` (metrics, weekly block bootstrap with
  1,000 resamples, paired Brier and AUC differences), `eval/run_val.py` → `outputs/results_val*.csv`,
  `outputs/reliability_val.csv`, `outputs/wind_pp_vs_fc_val.csv`, `outputs/figures/*.png`.
- G2 check: `rm -rf data/interim data/features && make results` rebuilt everything in 1 min 40 s, and the results CSVs were
  byte-identical to the previous run.

**Results (validation 2024 only; `outputs/results_val.csv`, `results_val_paired.csv`)**
- No baseline beats B1 or B0 on Brier with a CI excluding zero (leads pooled). B3 is significantly *worse* than B0 on Brier
  (miscalibrated: trained on 2022–23, event rates 0.206 / 0.124, vs 0.092 in 2024). B3_fc is significantly worse than both.
- B3 *discriminates*: AUC 0.648 [0.601, 0.693]. The paired AUC difference vs B0 is +0.144 [0.091, 0.200] and vs B1 +0.097 [0.014, 0.188].
- Persistence is uninformative in 2024: B0 AUC 0.504 [0.479, 0.525].

**Fixed during the session**
- ERDDAP nearest-time snapping put 2024-07-01 into both the June and July files → `afai.trim`, cache repaired (1 step per
  product); `f01` now counts steps from files. FEASIBILITY numbers updated (2024 missing days 3 → 4; s08 AFAI AUCs moved
  by ≤ 0.0035 because February is now cached).
- Open-Meteo currents are served in km/h → converted to m/s. All-null columns arrive as object dtype → coerced.
- Dropped `pandas-stubs` (46 of 54 mypy errors were stub-union noise).

**Found / unverified**
- `gfs_seamless` mixes a high-resolution short-range model with GFS: lead-1 forecast onshore wind averages 1.85 m/s, leads 2–7
  average 3.15–3.83 m/s, and perfect-prog averages 2.65 m/s (`wind_pp_vs_fc_val.csv`). B3_fc's degradation is partly a model/resolution
  switch, not forecast error alone. Fix: re-pull wind_hf + wind_prev pinned to one model (GFS only). Deferred because today's
  Open-Meteo usage was already ≈ 6k of 10k calls.
- AFAI 1-day latency (available at d+1.5 d) follows the SPEC and has not been checked against ERDDAP publication times.
- Coastal-band detection fractions are high (0.28–0.45 vs 0.09–0.14 offshore) → likely near-shore AFAI bias; B2
  uses a temporal anomaly to cancel it. Phase 3 seeding must not trust near-shore pixels.
- SIR back-fill finished: 2025-06-28 → 2026-11-09, 6.2 GB local (`feasibility/sir_archive.json`).

**Next**: Phase 3 (P1 drift) needs Copernicus credentials (`copernicusmarine login`).

## 2026-11-10 — Phase 3 (physics P1), branch `phase-3-physics` (stacked on `phase-2-dataset-baselines`) — BLOCKED

**Blocked:** no Copernicus Marine credentials (no env vars, no `~/.copernicusmarine`), so SMOC currents and L4 winds cannot be
downloaded, and P1 cannot be run or scored. Gate G3 is not reached.

**Done (all testable without Copernicus data)**
- OpenDrift 1.14.11 added. `physics/forcing.py` (SMOC → CF currents in two modes: `total` = utotal incl. Stokes, `no_stokes`
  = uo+utide; Copernicus L4 hourly 0.125° winds; season download), `physics/seed.py` (3D AFAI field of day I−1, detections
  ≥ 3 km offshore, sampled ∝ anomaly above threshold), `physics/drift.py` (OceanDrift, stranding, all windage groups 0–3% in
  one run, cached arrival tables), `physics/arrivals.py` (first entry within 5 km per site, lead windows (24L−6, 24L+18] h
  after the I−1 18:00 seed), `physics/score.py` (sweep by 2024 AUC → mapping fit on 2021–2023 → paired bootstrap vs B0/B1).
- Gridded winds: Copernicus `WIND_GLO_PHY_L4_MY_012_006` covers 2007 → 2026-06-20 and NRT covers 2024-06-13 → present
  (catalogue, same account). Open-Meteo is point-only and would cost ~6k calls per season for a wind grid.
- Measured: one run with 8,000 particles (2,000 × 4 windages) × 186 h took 8.4 s on synthetic forcing with real AFAI seeds (2024-06-15,
  370 seed pixels). Projection: 2024 sweep ≈ 252 issue days × 2 modes ≈ 70 min; the daily job is far under 15 min. Synthetic
  forcing, so real-reader interpolation time is unverified.
- Found: OpenDrift stores `wind_drift_factor` as float32 (0.03 → 0.0299999993); arrivals now round in float64.
- 69 tests pass, including an end-to-end OpenDrift run (onshore flow strands at The Palms; higher windage arrives no later).

**Choices to review at G3**: seed time 18:00 UTC on I−1; seeds ≥ 3 km offshore; 2,000 particles per windage group;
diffusivity 10 m²/s (fixed); config chosen by 2024 AUC (8 configurations → optimistic 2024 AUC for P1, to be disclosed);
P1 is perfect-prog (analysed currents and winds after the issue time).

**Next (owner)**: `! uv run copernicusmarine login`, then `make physics MODE=<best> WINDAGE=<best>` and `make p1-score`.

## 2026-11-11 — Phase 3 completed (Gate G3), branch `phase-3-physics`

**Unblocked:** the owner ran `copernicusmarine login`; `has_credentials()` now also accepts `~/.copernicusmarine/.copernicusmarine-credentials`.

**Downloads:** the default ARCO map store (chunks of 1 h × 512 × 2048 cells) took 1,360 s for 2 days of SMOC. The time-series store
(chunks of 4,272 h × 16 × 8) took 1,771 s for 30 days when requested by month (each month re-downloads whole ~178-day chunks). Once
switched to one request per season, and once the network recovered, a season of SMOC (1.07 GB) + L4 wind (58 MB) took ≈ 5–23 min.

**Runs:** 2024 sweep = 504 OpenDrift runs (252 issue days × 2 current modes, 4 windages in each run), 1,610 s of simulation,
8 issue days with no AFAI seeds (written as explicit zero arrivals). Chosen config on 2021–2023: 251 runs per season,
420 / 411 / 484 s.

**Results (`outputs/p1_sweep_val.csv`, `outputs/results_val_p1*.csv`; validation 2024; P1 is perfect-prog)**
- Sweep AUC (arrivals in the 24 h window) ranges from 0.509 to 0.530 across the 8 configurations. Best: `no_stokes`, 2% windage (consistent with the
  ~2% pure-windage estimate, Stokes not double-counted); selected on 2024, so P1's 2024 score is flattered.
- P1 vs B1, leads pooled: Brier difference −0.0043 [−0.0091, +0.0003], no detectable difference. Vs B0: −0.0009 [−0.0021, +0.0004], no detectable
  difference. AUC 0.514 [0.490, 0.537].
- Only 1 of 10 lead-level Brier comparisons clears zero: P1 vs B1 at lead 3, −0.0046 [−0.0094, −0.0000], upper bound at zero.
  With 10 comparisons this is what chance alone would produce. **Plainly: P1 alone does not beat climatology or persistence on 2024.**

## 2026-11-11 — Phase 4 (validation stage done; test unlock NOT run) and Phase 5 (validation backtest)

**leakage-cop** (subagent, `.claude/agents/leakage-cop.md`): no temporal leakage. It recomputed 400 persistence rows and 200 AFAI
rows with 0 mismatches, confirmed the 3D product is trailing, LOSO stacking is clean, and test isolation holds. Blocker fixed: P1/M1/M2/M1_*
were labelled `perfect_prog=False` in result CSVs → model registry `eval.run_val.MODELS` + `model_info()` (unknown names
now raise). Acted on its recommendation: added leakage-safe **M1_fc / M2_fc** (no target-day drivers, no P1, no B3) before
freezing. Test P1 coverage is now asserted (no silent zero-fill).

**Validation stage (2024; M1 tuned and M2 calibrated on 2024 → optimistic)**: `outputs/results_val_hybrid*.csv`, `m1_params.json`,
`m1_trials.csv`. Frozen model `data/models/hybrid_v1.pkl` sha256 c355696f… at commit 08ddcce.
- BSS vs B1, leads pooled: M1 0.073 [0.028, 0.120], M2 0.105 [0.057, 0.162], M2_fc 0.082 [0.033, 0.142].
- Ablations, paired vs M1: no P1 → no detectable difference (Brier +0.0004 [−0.0001, 0.0008]). No AFAI → Brier worse
  +0.0031 [0.0015, 0.0047]. No wind → AUC worse −0.072 [−0.123, −0.028]. M1_fc → AUC worse −0.104 [−0.157, −0.060], Brier no
  detectable difference.
- Top gain feature: target-day onshore wind (perfect-prog).

**Test unlock: blocked.** `uv run python -m eval.run_test` was denied by the session's permission classifier. Nothing under
`data/test_lock/` exists, and no 2025–2026 score has been computed by Phase 4 code. Needs the owner's explicit go-ahead.

**Phase 5** (branch `phase-5-decision`, worktree `../sargassum-forecast-p5`): knapsack port + TS port (1,000-case parity),
backtest with paired differences vs reactive and climatology. Simulated 2024 validation (`outputs/backtest_val2024.csv`, booking
lead 2): every policy beats reactive. M2 (forecast) vs climatology: no detectable difference at any budget 4–16 h. M2_fc is worse than climatology at 8 h
(−0.090 [−0.185, −0.005]). The test-season backtest waits for the unlock.

**Environment**: `brew install libomp` (LightGBM on macOS needs OpenMP).

## 2026-11-12 — Phase 4 test stage (Gate G4) + Phase 5 test backtest

- Test unlock was run by the owner (`uv run python -m eval.run_test`, 02:06 UTC, model sha256 c355696f…). P1 for 2025/2026
  completed with 251 issue days each. Outputs: `results_test*.csv`, `reliability_test.csv`, figures. Tag `v0.1-test-frozen` = d8e708d.
- **Headline (pooled):** no issue-time model beats climatology. The only exception is B0 at lead 1 in 2026. M1 (upper bound) BSS vs B1 is 0.064
  [0.032, 0.096]. M2 (user-facing, upper bound) is −0.034 [−0.058, −0.011]: isotonic calibration fit on quiet 2024 under-forecasts
  record years (2026 mean forecasts 0.127–0.206 vs observed 0.359). Validation → test reversal for M1_fc/M2_fc and M2.
  P1 adds nothing (no-P1 ablation: no detectable difference).
- Backtest (simulated): no forecast policy beats climatology at any budget or booking lead. Climatology beats reactive.
- honesty-cop: FAIL on the first draft (no mismatched numbers; scope, labelling and omissions). All 11 items were addressed in
  `docs/RESULTS_DRAFT.md`, and each cited number was re-verified independently.
- leakage-cop (before unlock): PASS after the labelling fix.
- **Not committed:** failure gallery (`outputs/failure_gallery.csv`, `outputs/figures/gallery/`). It shows observed labels for
  10 site-days, and FIU's agreement to publish derived daily labels is unconfirmed (rule 8). It needs an owner decision.
- Post-hoc idea, NOT run (models frozen): calibrating on train + val, or no calibration at all, would likely have avoided M2's loss. This
  can only be tested on the 2027 live season, never on 2025–2026.
- 2026-11-12: the owner confirmed FIU agreed (data use and publication of derived daily labels). The failure gallery is committed
  (`outputs/failure_gallery.csv`, `outputs/figures/gallery/`) and summarised in `docs/RESULTS_DRAFT.md`. The 10 worst M2 misses were also
  missed by M1 (0.050–0.062) and B1 (0.028–0.083). 8 of 10 fall in Sep–Oct 2026. Causes: local accumulation 5, label noise 3, wind shift 2.

## 2026-11-12 — Phase 6 (ops, API, app, Costa PR) and Phase 7 (docs, release)

**Phase 6**
- `ops/bundle.py`: frozen forecast bundle (M1/M2/M1_fc/M2_fc + B0–B3 fitted on 2020–2023 + P1 mapping), 3.5 MB, committed.
  `verify()` re-predicts all 18,885 test rows × 13 models with 0 mismatches. Making B3 picklable required replacing a closure
  with a module function (same maths, verified by the bundle check).
- `ops/live.py` + `ops/daily.py`: the live job reuses the frozen-store feature code. The AFAI region-stats refactor and the
  `add_persist` always-columns fix were both verified by byte-identical rebuilds of the stats and feature store. Live drivers are real
  forecasts (Open-Meteo GFS/Météo-France; Copernicus SMOC forecast via the time-series store, 8 days in 15 s; GFS wind on a 0.5° grid
  for OpenDrift). End-to-end scratch run for issue 2026-11-11: 87 s, P1 ok, 6,457 seed pixels, nothing stale.
- 80% interval = empirical 10th–90th percentile of the 2025–2026 observed frequency per 0.05 M2 bin (`outputs/m2_interval_table.csv`),
  so the band carries M2's under-forecasting to users.
- `.github/workflows/daily.yml` at 13:30 UTC. **It only runs from `main`**, so G5's "one unattended run" needs the owner to merge the
  stack and add the `COPERNICUSMARINE_SERVICE_USERNAME/PASSWORD` repo secrets.
- Web: Next.js 15.5.27 static export (`web/`): map (MapLibre + OSM) with lead slider, drift overlay and site list (keyboard path),
  crew planner (TS knapsack, editable hours and weights, backtest table), track record (live + test, SVG reliability with
  hover/focus), methods/model card. Loading, error and empty states; phone layout checked by screenshot. All numbers come from
  `results.json` (`ops/publish_results.py`) or the daily files.
- Vercel: project linked to the repo (root `web/`). The first build went to production at https://sargassum-forecast.vercel.app,
  confirmed aliased to our deployment. Making preview deployments public was refused by the permission classifier, so previews stay behind Vercel
  login and the production domain is public. Later pushes to non-main branches are previews; production updates when `main` changes.
  The committed `latest.json` is a labelled preview from the scratch run; the append-only record starts with the first scheduled run.
- Costa PR https://github.com/nareshrajesh787/Costa/pull/1 (not merged): nearest site within 30 km, else Costa's own risk
  with `available: false`. Scenario labelling preserved. 42 Costa tests pass. `/point` not built (optional; it would be unvalidated).

**Phase 7**: README, `docs/MODEL_CARD.md`, `docs/RESULTS.md` (was RESULTS_DRAFT), DATA_SOURCES final, MIT LICENSE, `docs/demo.gif`
(11 frames from the app). The planner caption that compared plan values under different probability models was removed as misleading.
`make results` now rebuilds every table. A clean-clone reproduction is running (see the next entry).

## 2026-11-12 — Phase 7 verification, release status

- **Clean-clone reproduction:** fresh clone of `phase-6-ops` with only `data/raw/` (cached raw data) linked, then `make results`.
  - The first run failed in `eval.run_val` (`KeyError: 'P1'`). The cause: the leakage-cop labelling fix had added P1/M1/M2 to `MODELS`, which
    `run_val.main` used as its baseline list. Fixed in 2b38129; the validation tables regenerate byte-identical.
  - The resumed run completed with no errors (54 + 25 min).
  - The retrained hybrid model is bit-identical to the frozen one (sha256 c355696f… in both).
  - 46 of the 47 committed CSV/JSON tables in `outputs/` are byte-identical. The one difference, `results_test_meta.json`, differs only in
    `unlocked_utc` and `git_head`. Figure PNGs differ only in file metadata.
- **honesty-cop (Phase 7):** FAIL on 8 items. No number was wrong; the items were record-year wording, missing worse-cells and
  upper-bound caveats in the backtest claim, no B0 column in the model card, an unanswered planner question, the band fit on test data,
  an unsourced timing, and "beat climatology" not scoped to Brier. All were fixed in 6e63c86. The fixes were verified against
  `outputs/` by the main session; a second honesty-cop pass was not run.
- **Merges:** the owner merged the whole stack into `main` (PRs #7–#12). Production https://sargassum-forecast.vercel.app serves `main`
  (verified: `results.json` carries the paired backtest summary).
- **Daily job:** the owner set the `COPERNICUSMARINE_SERVICE_*` secrets (04:06 UTC). The first scheduled run is 2026-11-12 13:30 UTC,
  and G5's "one successful unattended run" is pending until it completes.
- Costa PR https://github.com/nareshrajesh787/Costa/pull/1 is open, awaiting teammate review.

## 2026-11-12 — first GitHub daily run failed; AFAI latency is longer than assumed

- The scheduled 13:30 UTC run never fired (GitHub can delay or drop scheduled runs). A manual dispatch (run 43266528340) failed:
  `AFAI 1D: no data for 2026-09-28..2026-11-11`.
- Cause: at 17:00 UTC on 2026-11-12, ERDDAP's newest AFAI day was 2026-11-10, so day I−1 was not yet published. ERDDAP rejects requests
  that end after its newest step instead of clipping them.
- Fix (`ops/live.py`, `ops/daily.py`, `physics/drift.py`):
  - Cap the AFAI request at ERDDAP's `time_coverage_end`.
  - Seed P1 from the newest available 3D field (date recorded as `p1_seed_field_day`). Start the drift at that field's time
    (SMOC and wind forcing start earlier too).
  - Shift the arrival clock (`hour_offset`) so lead windows still end on the right target days. With an I−1 field the offset is 0,
    which is identical to the frozen config. Local scratch run for issue 2026-11-12: P1 ok, seeded from 2026-11-10.
- **Finding (disclosed, not changed):** the SPEC's 1-day AFAI latency is optimistic; real latency here was more than 2 days. Historical
  AFAI and P1 features assumed day I−1 was available at 12:00 UTC on I, so they used up to one day of satellite data that a live
  forecast may not have. The frozen models and test results are not changed. This adds to the perfect-prog caveat that live skill should be
  expected at or below the test numbers.
- Second dispatched run (43311425025) "succeeded", but (a) P1 failed: Open-Meteo timed out on the single 169-location wind-grid call
  from the GitHub runner, and (b) nothing was committed: `git add` with the not-yet-existing `outputs/track_record_items.csv`
  failed as a whole and the step printed "nothing new". The stale alarm worked (issue #15). Fixes: the wind grid is fetched in chunks of 25
  with retries (tested live: complete in 10 s); the commit step adds only existing paths (tested in a scratch repo); the alarm title now
  says "Stale (> 3 days) or failed".

## 2026-11-22 — 10 unattended daily runs; stale-alarm fix

- Scheduled daily runs succeeded every day 2026-11-13 → 2026-11-22 (10 in a row, unattended; GitHub starts them 5–9 h after the
  13:30 UTC cron), each committing `forecast: YYYY-MM-DD`. **Gate G5's unattended-run criterion is met.**
- Bug: the stale alarm opened a new issue every day (#17–#26). Its de-duplication used `gh issue list --search <title>`, which
  returns nothing for titles containing "(> 3 days)". It now matches exact titles and comments on the open issue.
- The cause of the alarm, FIU's newest entry dated 2026-11-09, is expected off-season (volunteers report mainly Mar–Oct). FIU
  staleness now alarms only in Mar–Oct and is otherwise recorded as `quiet_off_season` in `status.json`. AFAI and P1 alarm year-round.

## 2026-12-01 — web redesign (branch `demo-video`, not committed)

- Rebuilt the whole front end (`web/`): custom canvas hero chart of the Florida Straits with the P1 drift particles, 20-dot frequency
  strips per beach, "how far to trust it" ledger, forest (dot-and-whisker) charts for the test results, a knapsack "bag" in the planner,
  and a failure table from `failure_gallery.csv`. Fonts: Young Serif and Public Sans via `next/font` (self-hosted at build).
- Removed `maplibre-gl` and the OSM tile dependency (smaller bundle, no third-party tile calls). Coastlines are Natural Earth 10m land
  (public domain), baked into `web/lib/land.ts`; credit added to the footer.
- Every number on the site is still read from `/api/v1/*.json` at runtime; no results numbers are hard-coded in copy. Wording
  thresholds ("a little below usual") are in `web/lib/format.ts`.
- Verified: `tsc --noEmit`, `npm test` (knapsack, 2 pass), `next build`, Playwright screenshots at 1440 and 390 px, no console errors,
  keyboard arrows on the day picker.
- Unverified: real-device Safari/Firefox rendering, screen-reader pass, behaviour in season (all beaches are ~3% today, so
  high-probability colour ramp and "Some risk at X" headlines were not seen live). `honesty-cop` has not been run on the new copy.
- Next: owner review, then commit and push to GitHub as agreed.
- Added a collapsible "All data for <date>" table to the home hero (`web/components/HeroTable.tsx`): all 8 beaches, with forecast, usual,
  verified 80% range, issue-time model and drift index from `latest.json`, following the day picker. Open in the hero at 1240 px and wider;
  below that it is a closed disclosure under the hero. Still uncommitted.
- Re-recorded `docs/demo.gif` (22 s silent highlight reel) and `docs/demo-90s.mp4` (1:55, narrated with the Kokoro `af_heart` voice via kokoro-onnx, run locally; inferred from the owner's "heart voice" remark; the old video's voice is not recorded anywhere in the repo) from the
  redesigned site, because the old ones showed the OSM-map version. Recorded with Playwright against the static build, 1280×720.
  Found and fixed a planner bug while recording: at odd crew-hour budgets the backtest chart was empty (the backtest ran only at even
  budgets); it now shows the nearest tested budget and says so. README alt text, the data-sources table (OSM tiles → Natural Earth) and the
  model card ("on the map" → "on the home page") were updated to match. `docs/demo-90s-male-voice.mp4` is the owner's untracked file and
  still shows the old site.
- Unverified: audio was not listened to (no audio device); narration timing was checked by decoding scene markers from the video frames.
- The README GIF kept rendering the old version on github.com after PR #29 even though `docs/demo.gif` on `main` was the new file (GitHub caches
  the rendered image). Renamed it to `docs/demo-redesign.gif` so the README link is a fresh URL.

## 2026-12-02 — repo cleanup for release

- Audit: all 11 non-default remote branches are merged into `main` (PRs #1–#30); no open issues or PRs. `make test`: 88 pytest pass, ruff and
  mypy clean, TypeScript knapsack test passes. Live site serves the 2026-12-01 forecast; daily job healthy (29 Nov failed on an Open-Meteo
  HTTP 429, 30 Nov had no scheduled run; neither can be back-filled).
- Correction: a remark during the redesign that the forecast looked "7 days stale" was wrong. It came from a local checkout that was behind `main`.
- `LICENSE` is now the plain MIT text (GitHub reported `NOASSERTION` because extra paragraphs were appended); the data-terms and Costa credit
  moved to `NOTICE.md`. Added `CITATION.cff`. Untracked a committed `.DS_Store`.
- `next` 15.5.27 to 15.5.29 (removes the critical advisory). Two advisories remain (Next moderate, PostCSS high) and need Next 16, a major
  upgrade, deferred. The site is a static export built from first-party CSS.
- README: badges, at-a-glance block, "Use the forecast" (API table and example), "Project status" (incl. record gaps), updated repository layout,
  NOTICE and citation links.
- Moved `KICKOFF.md` to `docs/KICKOFF.md` (content unchanged). `docs/SPEC.md` still shows it at the repo root in its layout sketch; the SPEC was
  left untouched because it needs the owner's approval to edit.
- `docs/SPEC.md`, with the owner's approval: replaced the planned repo-layout sketch with the layout as built (KICKOFF.md now under `docs/`) and
  pointed the two `KICKOFF.md` mentions at `docs/KICKOFF.md`. No other SPEC content changed. Deleted the untracked, outdated
  `docs/demo-90s-male-voice.mp4` (never committed).
