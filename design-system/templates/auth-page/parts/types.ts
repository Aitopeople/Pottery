import type { PasswordRule } from "@/components/ui/password-field";

export type AuthKind = "sign-in" | "forgot-password" | "reset-password" | "verify-code";
export type AuthReason = "session-expired" | "signed-out" | "password-changed";
export interface AuthLink { label: string; href: string }

export interface AuthContent {
  product: { name: string; home: AuthLink };
  identifier: { type: "email" | "text"; label: string };
  passwordRules: PasswordRule[];
  kinds: AuthKind[];
  code: { length: number; destination: string; expiresMinutes: number; resendAfter: number };
  providers: (AuthLink & { id: string })[];
  lockout: string;
  support: AuthLink;
}

type Locked = { status: "locked"; until?: Date };
type RateLimited = { status: "rate-limited"; until?: Date };
export interface AuthServices {
  signIn(credentials: { identifier: string; password: string }): Promise<{ status: "ok" | "needs-code" | "invalid" } | Locked | RateLimited>;
  requestReset(identifier: string): Promise<{ status: "sent" } | RateLimited>;
  setPassword(password: string): Promise<{ status: "ok" | "expired" } | { status: "rejected"; rule?: string }>;
  verifyCode(code: string): Promise<{ status: "ok" | "expired" } | { status: "invalid"; attemptsLeft?: number } | Locked>;
  resendCode(): Promise<{ status: "sent"; retryAfter: number } | RateLimited>;
}
