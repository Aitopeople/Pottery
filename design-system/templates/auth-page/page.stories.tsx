import { createFormat } from "@/lib/format";
import { contentIn, samples } from "./content";
import { AuthPage } from "./page";
import { formWords } from "./parts/formWords";
import { authMessages, authTitles } from "./parts/navigation";
import type { AuthServices } from "./parts/types";

const f = createFormat();
const content = contentIn(f);

const services: AuthServices = {
  signIn: async () => ({ status: "ok" }),
  requestReset: async () => ({ status: "sent" }),
  setPassword: async () => ({ status: "ok" }),
  verifyCode: async () => ({ status: "ok" }),
  resendCode: async () => ({ status: "sent", retryAfter: content.code.resendAfter }),
};

const passwordOnly = { ...content, providers: [] };
export default {
  title: "Templates/Auth page",
  component: AuthPage,
  args: { kind: "sign-in", content: passwordOnly, ...services },
};

// Match the field itself even when the visibility toggle names the same password.
const exact = (value: string) => new RegExp(`^${value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);
const click = (name: string) => ({ click: { role: "button", name: exact(name) } });
const fill = (label: string, value: string) => ({ fill: { label: exact(label), value } });
const waitFor = (role: string, name: string) => ({ waitFor: { role, name: exact(name) } });
const words = formWords(f);
const notices = authMessages(f);
const titles = authTitles(f);
const enter = [
  fill(content.identifier.label, samples.identifier),
  fill(words.password, samples.password),
  click(words.signIn),
];
const send = [fill(content.identifier.label, samples.identifier), click(words.sendLink)];
const reset = (value: string) => [fill(words.newPassword, value), click(words.setPassword)];
// The OTP field advances focus after each digit, just as it does when someone types.
const verify = [
  { click: { role: "textbox", name: exact(words.code) } },
  ...Array.from({ length: content.code.length }, (_, i) => ({ press: String((i + 1) % 10) })),
  click(words.verifyCode),
];
const retryAt = () => new Date(Date.now() + 15 * 60_000);

export const SignIn = {};
export const SignInSessionExpired = { args: { reason: "session-expired" } };
export const SignInInvalid = {
  flow: () => [click(words.signIn), waitFor("alert", words.identifierRequired)],
};
export const SignInWrong = {
  args: { signIn: async () => ({ status: "invalid" }) },
  flow: () => [...enter, waitFor("alert", words.invalidCredentials)],
};
export const SignInLocked = {
  args: { signIn: async () => ({ status: "locked", until: retryAt() }) },
  flow: () => [...enter, waitFor("alert", words.locked), waitFor("button", notices.back)],
};
export const SignInSubmitting = {
  args: { signIn: () => new Promise<never>(() => {}) },
  flow: () => [...enter, waitFor("button", words.signingIn)],
};
export const SignInFailed = {
  args: { signIn: async () => { throw new Error("offline"); } },
  flow: () => [...enter, waitFor("alert", words.networkError)],
};
export const SignInNeedsCode = {
  args: { signIn: async () => ({ status: "needs-code" }) },
  flow: () => [...enter, waitFor("heading", titles["verify-code"])],
};
export const WithProviders = { args: { content } };

export const Forgot = { args: { kind: "forgot-password" } };
export const ForgotSent = {
  args: Forgot.args,
  flow: () => [...send, waitFor("status", words.sent)],
};
export const ForgotRateLimited = {
  args: { ...Forgot.args, requestReset: async () => ({ status: "rate-limited", until: retryAt() }) },
  flow: () => [...send, waitFor("alert", words.rateLimited)],
};

export const Reset = { args: { kind: "reset-password" } };
export const ResetWeak = {
  args: Reset.args,
  flow: () => [...reset(samples.weakPassword), waitFor("alert", words.weakPassword)],
};
export const ResetDone = {
  args: Reset.args,
  flow: () => [...reset(samples.password), waitFor("status", notices.changed)],
};
export const ResetExpiredLink = {
  args: { ...Reset.args, link: "expired" },
  flow: () => [waitFor("button", notices.forgot)],
};

export const Verify = { args: { kind: "verify-code" } };
export const VerifyWrong = {
  args: { ...Verify.args, verifyCode: async () => ({ status: "invalid", attemptsLeft: 2 }) },
  flow: () => [...verify, waitFor("alert", words.invalidCode)],
};
export const VerifyExpired = {
  args: { ...Verify.args, verifyCode: async () => ({ status: "expired" }) },
  flow: () => [...verify, waitFor("alert", words.expiredCode)],
};
export const VerifyResend = {
  args: Verify.args,
  flow: () => [click(words.resendCode), waitFor("status", words.resent)],
};
export const VerifyLocked = {
  args: { ...Verify.args, verifyCode: async () => ({ status: "locked", until: retryAt() }) },
  flow: () => [...verify, waitFor("alert", words.locked)],
};
export const VerifyDone = {
  args: Verify.args,
  flow: () => [...verify, waitFor("link", content.product.home.label)],
};
export const LongText = {
  args: { ...Verify.args, content: { ...content, code: { ...content.code, destination: samples.longDestination } } },
};
