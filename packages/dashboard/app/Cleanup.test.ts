// @vitest-environment jsdom
import { expect, it } from "vitest";
import { cleanupLink, matchingCode } from "./screens/Cleanup.tsx";

it("includes in-module matches in the duplicate tab but never treats dead code alone as duplication", () => {
  const local = { name: "First", unused: true, line: 2, matches: ["Second"] };
  expect(matchingCode({ duplicates: [], locals: [local] })).toBe(true);
  expect(matchingCode({ duplicates: [], locals: [{ ...local, matches: [] }] })).toBe(false);
  expect(cleanupLink("/app", "src/pages/Routes.tsx::Home")).toBe("vscode://file//app/src/pages/Routes.tsx:1");
});
