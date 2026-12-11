import { formatDateTime, josa } from "@/lib/format";
import { sample } from "@/lib/sample";

/** Forms and their stories use the same accessible names in each preview language. */
export const formWords = () => sample({
  en: {
    signIn: "Sign in", signingIn: "Signing in…", sendLink: "Send reset link", sending: "Sending…",
    setPassword: "Save new password", saving: "Saving…", verifyCode: "Verify code", verifying: "Verifying…",
    resendCode: "Send a new code", password: "Password", newPassword: "New password", code: "Verification code",
    passwordLabels: { show: "Show password", capsLock: "Caps Lock is on", met: "Met", unmet: "Not yet" },
    identifierRequired: "Enter your sign-in identifier.", invalidEmail: "Enter a valid email address.",
    passwordRequired: "Enter your password.", weakPassword: "Choose a password that meets each rule.",
    rejectedPassword: "This password doesn't meet the requirements.",
    invalidCredentials: "Those details didn't work. Check them and try again.",
    locked: "Sign-in is temporarily locked.", rateLimited: "Too many requests. Try again later.",
    sent: "If an account matches those details, you'll receive a password reset link.",
    expiredCode: "This code has expired. Request a new one.", resent: "A new code has been sent.",
    invalidCode: "That code didn't work. Check it and try again.", networkError: "Couldn't connect. Please try again.",
    retryAt: (at: Date) => `Try again after ${formatDateTime(at)}.`,
    attemptsLeft: (n: number) => `${n} ${n === 1 ? "attempt" : "attempts"} remaining.`,
    resendWait: (n: number) => `You can request another code in ${n} ${n === 1 ? "second" : "seconds"}.`,
    codeLength: (n: number) => `Enter all ${n} digits.`, digit: (n: number) => `Digit ${n}`,
    codeHelp: (destination: string, minutes: number) => `The code sent to ${destination} is valid for ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`,
  },
  ko: {
    signIn: "로그인", signingIn: "로그인 중…", sendLink: "재설정 링크 보내기", sending: "보내는 중…",
    setPassword: "새 비밀번호 저장", saving: "저장 중…", verifyCode: "인증번호 확인", verifying: "확인 중…",
    resendCode: "인증번호 다시 보내기", password: "비밀번호", newPassword: "새 비밀번호", code: "인증번호",
    passwordLabels: { show: "비밀번호 보기", capsLock: "Caps Lock이 켜져 있어요", met: "충족", unmet: "미충족" },
    identifierRequired: "로그인에 쓰는 정보를 입력해 주세요.", invalidEmail: "올바른 이메일 주소를 입력해 주세요.",
    passwordRequired: "비밀번호를 입력해 주세요.", weakPassword: "규칙을 모두 충족하는 비밀번호를 입력해 주세요.",
    rejectedPassword: "비밀번호가 규칙에 맞지 않아요.",
    invalidCredentials: "로그인할 수 없어요. 입력한 내용을 확인하고 다시 시도해 주세요.",
    locked: "로그인이 잠시 잠겼어요.", rateLimited: "요청이 너무 많아요. 잠시 후에 다시 시도해 주세요.",
    sent: "입력한 정보와 일치하는 계정이 있으면 비밀번호 재설정 링크를 보내 드려요.",
    expiredCode: "인증번호가 만료됐어요. 새 번호를 요청해 주세요.", resent: "새 인증번호를 보냈어요.",
    invalidCode: "인증번호가 맞지 않아요. 확인하고 다시 입력해 주세요.", networkError: "연결할 수 없어요. 다시 시도해 주세요.",
    retryAt: (at: Date) => `${formatDateTime(at)} 이후에 다시 시도해 주세요.`,
    attemptsLeft: (n: number) => `${n}번 더 시도할 수 있어요.`,
    resendWait: (n: number) => `${n}초 후에 인증번호를 다시 요청할 수 있어요.`,
    codeLength: (n: number) => `${n}자리를 모두 입력해 주세요.`, digit: (n: number) => `${n}번째 자리`,
    codeHelp: (destination: string, minutes: number) => `${josa(destination, "으로/로")} 보낸 인증번호는 ${minutes}분 동안 쓸 수 있어요.`,
  },
});
