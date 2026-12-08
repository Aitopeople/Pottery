import type { IncomingMessage } from "node:http";
import { describe, expect, it } from "vitest";
import { checkRequest, createSessionToken, tokenMatches } from "./security.js";

const token = createSessionToken();
const request = (headers: Record<string, string>, url = "/api/state", method = "GET") =>
  ({ method, url, headers: { host: "127.0.0.1:4100", ...headers } }) as unknown as IncomingMessage;

describe("dashboard security: session token", () => {
  it("accepts the token and rejects others", () => {
    expect(tokenMatches(token, token)).toBe(true);
    expect(tokenMatches(token.slice(1) + "x", token)).toBe(false);
    expect(tokenMatches(undefined, token)).toBe(false);
    expect(tokenMatches([token], token)).toBe(false);
  });

  it("rejects, without throwing, a header of the token's length whose bytes are not ASCII", () => {
    // Node decodes header bytes as latin1: same string length, longer UTF-8 encoding.
    const sneaky = "é".repeat(token.length);
    expect(() => tokenMatches(sneaky, token)).not.toThrow();
    expect(tokenMatches(sneaky, token)).toBe(false);
    expect(checkRequest(request({ "x-pottery-token": sneaky }), 4100, token)).toMatchObject({ ok: false, status: 401 });
  });

  it("still checks Host before the token", () => {
    expect(checkRequest(request({ host: "evil.example:4100", "x-pottery-token": token }), 4100, token)).toMatchObject({ ok: false, status: 403 });
    expect(checkRequest(request({ "x-pottery-token": token }), 4100, token)).toEqual({ ok: true });
  });
});
