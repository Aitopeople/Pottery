import { Combobox } from "@/components/ui/combobox";

const carriers = [
  { label: "CJ대한통운", value: "cj" },
  { label: "한진택배", value: "hanjin" },
  { label: "롯데택배", value: "lotte" },
  { label: "우체국택배", value: "epost" },
  { label: "로젠택배", value: "logen" },
];

export default {
  title: "Forms/Combobox",
  component: Combobox,
  args: { options: carriers, placeholder: "택배사 검색", "aria-label": "택배사", className: "max-w-[20rem]" },
};

export const Default = {};
