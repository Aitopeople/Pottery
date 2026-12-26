import type { Format } from "@/lib/format";
import type { AuthContent } from "./parts/types";

/** The page in the reader's language. A product with one language can write plain strings. */
export const contentIn = (f: Format): AuthContent => ({
  product: { name: "Harbor", home: { label: f.text({ en: "Go to home", ko: "홈으로 가기" }), href: "/" } },
  identifier: { type: "email", label: f.text({ en: "Email address", ko: "이메일 주소" }) },
  passwordRules: [{ id: "length", label: f.text({ en: "At least 12 characters", ko: "12자 이상" }), test: (value) => value.length >= 12 }],
  kinds: ["sign-in", "forgot-password", "reset-password", "verify-code"],
  code: { length: 6, destination: "m•••@example.com", expiresMinutes: 10, resendAfter: 30 },
  providers: f.text({ en: false, ko: true }) ? [
    { id: "kakao", label: "카카오로 로그인", href: "/auth/kakao" },
    { id: "naver", label: "네이버로 로그인", href: "/auth/naver" },
  ] : [],
  lockout: f.text({ en: "After five failed attempts, sign-in is locked for 15 minutes.", ko: "다섯 번 틀리면 15분 동안 로그인이 잠겨요." }),
  support: { label: f.text({ en: "Contact support", ko: "관리자에게 문의하기" }), href: "mailto:support@harbor.example.com" },
});

/** Example input for the stories. Supply values that match the product's identifier and password rules. */
export const samples = {
  identifier: "mina@example.com",
  longIdentifier: "operations.notices.for.the.whole.team@example.com",
  password: "Example-password-2026!",
  weakPassword: "a",
  longDestination: "o••••••••••••••••••••••••••••••••@notifications.example.com",
};
