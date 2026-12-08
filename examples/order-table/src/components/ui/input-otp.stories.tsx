import { InputOTP } from "@/components/ui/input-otp";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Input OTP",
  component: InputOTP,
  args: {
    length: 6,
    "aria-label": sample({ en: "Verification code", ko: "인증번호" }),
    labels: sample({ en: undefined, ko: { slot: (position: number) => `${position}번째 자리` } }),
  },
};

export const Default = {};
export const FourDigits = { args: { length: 4 } };
