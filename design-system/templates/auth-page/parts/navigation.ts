import type { Format } from "@/lib/format";
import type { AuthKind } from "./types";

export const authTitles = (f: Format): Record<AuthKind, string> => f.text({
  en: { "sign-in": "Sign in", "forgot-password": "Forgot your password?", "reset-password": "Set a new password", "verify-code": "Verify your code" },
  ko: { "sign-in": "로그인", "forgot-password": "비밀번호를 잊으셨나요?", "reset-password": "새 비밀번호 설정", "verify-code": "인증번호 확인" },
});

export const authMessages = (f: Format) => f.text({
  en: {
    expired: "This reset link has expired. Request a new link to change your password.",
    changed: "Your password has changed. Sign in with your new password.",
    signedIn: "You're signed in.",
    session: "Your session expired. Sign in to continue.",
    signedOut: "You signed out. Sign in to continue.",
    signIn: "Back to sign in", forgot: "Request a reset link", back: "Forgot your password?",
    links: "Account help", providers: "Other ways to sign in",
  },
  ko: {
    expired: "재설정 링크가 만료됐어요. 새 링크를 요청해서 비밀번호를 바꿔 주세요.",
    changed: "비밀번호를 바꿨어요. 새 비밀번호로 로그인해 주세요.",
    signedIn: "로그인했어요.",
    session: "세션이 만료됐어요. 계속하려면 다시 로그인해 주세요.",
    signedOut: "로그아웃했어요. 계속하려면 로그인해 주세요.",
    signIn: "로그인으로 돌아가기", forgot: "새 재설정 링크 요청하기", back: "비밀번호를 잊으셨나요?",
    links: "계정 도움말", providers: "다른 방법으로 로그인",
  },
});
