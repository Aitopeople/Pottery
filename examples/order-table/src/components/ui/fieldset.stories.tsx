import { Field, FieldControl, FieldLabel } from "@/components/ui/field";
import { Fieldset, FieldsetLegend } from "@/components/ui/fieldset";

export default {
  title: "Forms/Fieldset",
  component: Fieldset,
};

export const Default = {
  render: () => (
    <Fieldset className="max-w-[28rem]">
      <FieldsetLegend>배송지</FieldsetLegend>
      <Field>
        <FieldLabel>받는 분</FieldLabel>
        <FieldControl placeholder="이름" />
      </Field>
      <Field>
        <FieldLabel>주소</FieldLabel>
        <FieldControl placeholder="도로명 주소" />
      </Field>
    </Fieldset>
  ),
};
