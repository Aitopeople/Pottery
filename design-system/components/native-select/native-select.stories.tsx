import { NativeSelect } from "@/components/ui/native-select";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Native Select",
  component: NativeSelect,
  args: {
    "aria-label": sample({ en: "Carrier", ko: "택배사" }),
    children: [
      <option key="cj" value="cj">{sample({ en: "CJ Logistics", ko: "CJ대한통운" })}</option>,
      <option key="hj" value="hj">{sample({ en: "Hanjin Express", ko: "한진택배" })}</option>,
      <option key="lt" value="lt">{sample({ en: "Lotte Global Logistics", ko: "롯데택배" })}</option>,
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
        {sample({ en: "Select a carrier", ko: "택배사 선택" })}
      </option>,
      <option key="cj" value="cj">{sample({ en: "CJ Logistics", ko: "CJ대한통운" })}</option>,
      <option key="hj" value="hj">{sample({ en: "Hanjin Express", ko: "한진택배" })}</option>,
    ],
  },
};
