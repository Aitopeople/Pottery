import type { AuthContent } from "../parts/types";

export const contentIn = (): AuthContent => ({
  product: { name: "Print desk", home: { label: "Open the print queue", href: "/jobs" } },
  identifier: { type: "text", label: "Operator ID" },
  passwordRules: [{ id: "phrase", label: "Contains a space", test: (value) => value.includes(" ") }],
  kinds: ["sign-in", "forgot-password", "reset-password", "verify-code"],
  code: { length: 4, destination: "••• 0172", expiresMinutes: 3, resendAfter: 2 },
  providers: [{ id: "work", label: "Use a staff account", href: "/staff" }],
  lockout: "Ask the shift supervisor to unlock your account.",
  support: { label: "Contact the shift supervisor", href: "/supervisor" },
});
export const samples = {
  identifier: "press-27",
  longIdentifier: "evening-shift-supervisor-on-press-twenty-seven",
  password: "print these pages",
  weakPassword: "nospace",
  longDestination: "••••••••••••••••••••••••• 0172",
};
