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

export const Disabled = {
  render: () => (
    <Fieldset disabled className="max-w-[28rem]">
      <FieldsetLegend>반품 회수지</FieldsetLegend>
      <Field>
        <FieldLabel>받는 분</FieldLabel>
        <FieldControl defaultValue="김도예" />
      </Field>
      <Field>
        <FieldLabel>주소</FieldLabel>
        <FieldControl defaultValue="서울특별시 성동구 성수이로 20" />
      </Field>
    </Fieldset>
  ),
};
