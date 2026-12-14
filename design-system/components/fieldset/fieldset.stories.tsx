import { Field, FieldControl, FieldLabel } from "@/components/ui/field";
import { Fieldset, FieldsetLegend, type FieldsetProps } from "@/components/ui/fieldset";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Fieldset",
  component: Fieldset,
};

export const Default = {
  render: ({ variant }: FieldsetProps) => (
    <Fieldset variant={variant} className="max-w-[28rem]">
      <FieldsetLegend>{sample({ en: "Office details", ko: "사무실 정보" })}</FieldsetLegend>
      <Field>
        <FieldLabel>{sample({ en: "Contact person", ko: "담당자" })}</FieldLabel>
        <FieldControl placeholder={sample({ en: "Name", ko: "이름" })} />
      </Field>
      <Field>
        <FieldLabel>{sample({ en: "Address", ko: "주소" })}</FieldLabel>
        <FieldControl placeholder={sample({ en: "Street address", ko: "도로명 주소" })} />
      </Field>
    </Fieldset>
  ),
};

export const Disabled = {
  render: () => (
    <Fieldset disabled className="max-w-[28rem]">
      <FieldsetLegend>{sample({ en: "Office details", ko: "사무실 정보" })}</FieldsetLegend>
      <Field>
        <FieldLabel>{sample({ en: "Contact person", ko: "담당자" })}</FieldLabel>
        <FieldControl defaultValue={sample({ en: "Jordan Kim", ko: "김도예" })} />
      </Field>
      <Field>
        <FieldLabel>{sample({ en: "Address", ko: "주소" })}</FieldLabel>
        <FieldControl defaultValue={sample({ en: "250 Market St, San Francisco, CA", ko: "서울특별시 성동구 성수이로 20" })} />
      </Field>
    </Fieldset>
  ),
};

export const Plain = { ...Default, tags: ["reflow"], args: { variant: "plain" as const } };
