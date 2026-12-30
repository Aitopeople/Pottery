import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Field",
  component: Field,
};

export const Default = {
  render: () => (
    <Field className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "Phone number", ko: "전화번호" })}</FieldLabel>
      <FieldControl required placeholder={sample({ en: "(555) 000-0000", ko: "010-0000-0000" })} />
      <FieldDescription>{sample({ en: "Used to send verification codes", ko: "인증번호를 받을 때 사용해요." })}</FieldDescription>
      <FieldError>{sample({ en: "Enter a phone number", ko: "전화번호를 입력해 주세요" })}</FieldError>
    </Field>
  ),
};

export const FocusVisible = {
  render: () => (
    <Field className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "Phone number", ko: "전화번호" })}</FieldLabel>
      <FieldControl autoFocus placeholder={sample({ en: "(555) 000-0000", ko: "010-0000-0000" })} />
    </Field>
  ),
};

export const Disabled = {
  render: () => (
    <Field disabled className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "User ID", ko: "사용자 ID" })}</FieldLabel>
      <FieldControl defaultValue="alex123" />
      <FieldDescription>{sample({ en: "You can't change your user ID.", ko: "사용자 ID는 변경할 수 없어요." })}</FieldDescription>
    </Field>
  ),
};

export const Invalid = {
  render: () => (
    <Field invalid className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "Phone number", ko: "전화번호" })}</FieldLabel>
      <FieldControl defaultValue={sample({ en: "(555) 01", ko: "010-12" })} />
      <FieldError match>{sample({ en: "Enter the phone number as (555) 000-0000", ko: "전화번호를 010-0000-0000 형식으로 입력해 주세요" })}</FieldError>
    </Field>
  ),
};

import { useId, useState } from "react";
import { FieldCount } from "@/components/ui/field-count";
import { FieldWarning } from "@/components/ui/field-warning";

function SuggestedLength() {
  const id = useId();
  const [draft, edit] = useState(sample({en:"A walk among the trees",ko:"나무 사이를 걷는 오후"}));
  return <div className="grid w-full max-w-sm gap-xs">
    <label htmlFor={id} className="text-label-sm">{sample({en:"Title",ko:"제목"})}</label>
    <textarea id={id} className="min-w-0 rounded-md border border-line p-xs" value={draft}
      aria-describedby={id+"-note"} onChange={e=>edit(e.target.value)} />
    <div id={id+"-note"} className="flex flex-wrap justify-between gap-xs">
      <FieldWarning>{sample({en:"Long titles may wrap. You can still save.",ko:"긴 제목은 줄이 바뀔 수 있어요. 그대로 저장할 수 있습니다."})}</FieldWarning>
      <FieldCount value={draft} limit={10} />
    </div>
  </div>;
}
export const Guidance = { render: () => <SuggestedLength /> };
