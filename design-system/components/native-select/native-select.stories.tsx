import { NativeSelect } from "@/components/ui/native-select";

export default {
  title: "Forms/Native Select",
  component: NativeSelect,
  args: {
    "aria-label": "택배사",
    children: [
      <option key="cj" value="cj">CJ대한통운</option>,
      <option key="hj" value="hj">한진택배</option>,
      <option key="lt" value="lt">롯데택배</option>,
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
        택배사 선택
      </option>,
      <option key="cj" value="cj">CJ대한통운</option>,
      <option key="hj" value="hj">한진택배</option>,
    ],
  },
};
