import { NativeSelect } from "@/components/ui/native-select";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Native Select",
  component: NativeSelect,
  args: {
    "aria-label": sample({ en: "Language", ko: "언어" }),
    children: [
      <option key="ko" value="ko">{sample({ en: "Korean", ko: "한국어" })}</option>,
      <option key="en" value="en">{sample({ en: "English", ko: "영어" })}</option>,
      <option key="ja" value="ja">{sample({ en: "Japanese", ko: "일본어" })}</option>,
    ],
  },
};

export const Default = {};
export const Disabled = { args: { disabled: true } };
export const FocusVisible = { args: { autoFocus: true } };
export const Invalid = {
  args: {
    "aria-invalid": true,
    defaultValue: "",
    children: [
      <option key="none" value="" disabled>
        {sample({ en: "Select a language", ko: "언어 선택" })}
      </option>,
      <option key="ko" value="ko">{sample({ en: "Korean", ko: "한국어" })}</option>,
      <option key="en" value="en">{sample({ en: "English", ko: "영어" })}</option>,
    ],
  },
};
