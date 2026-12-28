/** An observation belongs to one target and condition on the containing VerifyRun. */
export interface CaseResult {
  caseId: string;
  checkId: string;
  status: "passed" | "failed" | "unavailable";
  actual: string;
  at: string;
}
