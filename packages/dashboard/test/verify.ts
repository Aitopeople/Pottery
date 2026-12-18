import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { onTestFinished } from "vitest";
import { verifyInto, type VerifyOptions } from "../server/verify.js";

export function runVerify(options: VerifyOptions) {
  const dir = mkdtempSync(join(tmpdir(), "pottery-verify-"));
  onTestFinished(() => rmSync(dir, { recursive: true, force: true, maxRetries: 3 }));
  return verifyInto(options, dir);
}

export async function closeDashboard(copy: { close(): unknown } | undefined, ...closing: (Promise<unknown> | undefined)[]) {
  try {
    const results = await Promise.allSettled(closing);
    const failure = results.find(result => result.status === "rejected");
    if (failure) throw failure.reason;
  } finally {
    copy?.close();
  }
}
