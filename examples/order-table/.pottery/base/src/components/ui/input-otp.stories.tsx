import { InputOTP } from "@/components/ui/input-otp";

export default {
  title: "Forms/Input OTP",
  component: InputOTP,
  args: { length: 6, "aria-label": "인증번호" },
};

export const Default = {};
export const FourDigits = { args: { length: 4 } };
