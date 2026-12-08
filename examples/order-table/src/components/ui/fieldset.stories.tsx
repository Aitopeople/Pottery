import { Field, FieldControl, FieldLabel } from "@/components/ui/field";
import { Fieldset, FieldsetLegend } from "@/components/ui/fieldset";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Fieldset",
  component: Fieldset,
};

export const Default = {
  render: () => (
    <Fieldset className="max-w-[28rem]">
      <FieldsetLegend>{sample({ en: "Shipping address", ko: "배송지" })}</FieldsetLegend>
      <Field>
        <FieldLabel>{sample({ en: "Recipient", ko: "받는 분" })}</FieldLabel>
        <FieldControl placeholder={sample({ en: "Name", ko: "이름" })} />
      </Field>
      <Field>
        <FieldLabel>{sample({ en: "Address", ko: "주소" })}</FieldLabel>
        <FieldControl placeholder={sample({ en: "Street address", ko: "도로명 주소" })} />
      </Field>
    </Fieldset>
  ),
};
