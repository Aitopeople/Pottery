import { randomBytes, timingSafeEqual } from "node:crypto";
import type { IncomingMessage } from "node:http";

export const TOKEN_HEADER = "x-pottery-token";

export function createSessionToken(): string {
  return randomBytes(24).toString("base64url");
}

/**
 * Compare bytes, not string lengths: Node decodes header bytes as latin1, so a header with the token's
 * string length but bytes above 0x7F encodes to a longer UTF-8 buffer, and timingSafeEqual throws on
 * buffers of different lengths.
 */
export function tokenMatches(given: string | string[] | undefined, token: string): boolean {
  if (typeof given !== "string") return false;
  const a = Buffer.from(given);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function allowedHosts(port: number): Set<string> {
  return new Set([`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`]);
}

/**
 * Binding to 127.0.0.1 does not stop DNS rebinding: a page on evil.example can resolve to 127.0.0.1
 * and talk to us. Checking Host (every request) and Origin (writes) closes that, the same fix Vite
 * shipped for CVE-2025-24010. CORS headers are never sent, so other origins cannot read responses.
 */
export function checkRequest(req: IncomingMessage, port: number, token: string): { ok: true } | { ok: false; status: number; reason: string } {
  const hosts = allowedHosts(port);
  const host = req.headers.host ?? "";
  if (!hosts.has(host)) return { ok: false, status: 403, reason: `Host not allowed: ${host}` };

  const origin = req.headers.origin;
  const isWrite = req.method !== "GET" && req.method !== "HEAD";
  if (origin && !hosts.has(origin.replace(/^https?:\/\//, ""))) return { ok: false, status: 403, reason: `Origin not allowed: ${origin}` };
  if (isWrite && !origin && req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin") {
    return { ok: false, status: 403, reason: "Cross-site write" };
  }

  // Match the path the router sees: /./api/x, //host/api/x and absolute-form URLs all resolve to /api/x.
  let pathname = "/";
  try {
    pathname = new URL(req.url ?? "/", "http://pottery.local").pathname;
  } catch {
    return { ok: false, status: 400, reason: "Bad request URL" };
  }
  if (pathname === "/api" || pathname.startsWith("/api/")) {
    if (!tokenMatches(req.headers[TOKEN_HEADER], token)) {
      return { ok: false, status: 401, reason: "Missing or wrong session token" };
    }
  }
  return { ok: true };
}
