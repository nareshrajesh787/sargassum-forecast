export const MODEL_NAME: Record<string, string> = {
  B0: "Yesterday’s report (persistence)",
  B1: "Calendar average (climatology)",
  B2: "Satellite index",
  B3_fc: "Satellite index plus wind",
  P1: "Drift model alone",
  M1: "Hybrid model, target-day weather known",
  M1_fc: "Hybrid model, issue-time data only",
  M2: "Served model (hybrid, calibrated)",
  M2_fc: "Served model, issue-time data only",
};
export const name = (m: string) => MODEL_NAME[m] ?? m;
