import * as React from "react";
import { Button } from "@/components/ui/button";
import { ErrorSummary, type ErrorSummaryError } from "@/components/ui/error-summary";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { sample } from "@/lib/sample";

export default { title: "Forms/Error summary", component: ErrorSummary };

const title = () => sample({ en: "There is a problem", ko: "입력한 내용을 확인해 주세요" });

const fields = () => [
  { id: "event-title", label: sample({ en: "Event title", ko: "일정 제목" }), message: sample({ en: "Enter an event title", ko: "일정 제목을 입력해 주세요" }) },
  { id: "event-location", label: sample({ en: "Location", ko: "장소" }), message: sample({ en: "Enter a location", ko: "장소를 입력해 주세요" }) },
  { id: "event-host", label: sample({ en: "Organizer", ko: "주최자" }), message: sample({ en: "Enter the organizer's name", ko: "주최자 이름을 입력해 주세요" }) },
];

/** An event form whose Save checks every field: the summary above, the same message next to each field. */
function EventForm({ submitted = false, title: heading = title(), headingLevel }: { submitted?: boolean; title?: string; headingLevel?: 2 | 3 }) {
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [submits, setSubmits] = React.useState(submitted ? 1 : 0);
  const list = fields();
  const errors: ErrorSummaryError[] = submits > 0 ? list.filter((f) => !values[f.id]?.trim()).map((f) => ({ id: f.id, message: f.message })) : [];
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setSubmits((n) => n + 1);
      }}
      className="flex max-w-[32rem] flex-col gap-lg"
    >
      <ErrorSummary errors={errors} title={heading} headingLevel={headingLevel} focusKey={submits} />
      {list.map((f) => {
        const error = errors.find((e) => e.id === f.id);
        return (
          <Field key={f.id} invalid={error != null}>
            <FieldLabel>{f.label}</FieldLabel>
            <Input id={f.id} value={values[f.id] ?? ""} onValueChange={(v) => setValues((all) => ({ ...all, [f.id]: v }))} />
            {error && <FieldError match>{error.message}</FieldError>}
          </Field>
        );
      })}
      <Button type="submit" className="self-start">
        {sample({ en: "Save event", ko: "일정 저장" })}
      </Button>
    </form>
  );
}

/** Three fields failed on submit: the summary is above the form and has focus; each message links to its field. */
export const Default = {
  keyboardFlow: () => {
    const first = { role: "textbox", name: fields()[0]!.label };
    return [
      { press: "Tab" }, { expectFocus: { role: "link", name: fields()[0]!.message } },
      { press: "Enter" }, { expectFocus: first },
      { press: "x" }, { expectFocus: { ...first, value: "x" } },
    ];
  },
  args: { title: title(), headingLevel: 2 },
  argTypes: { headingLevel: { options: [2, 3] } },
  render: (args: React.ComponentProps<typeof EventForm>) => <EventForm submitted {...args} />,
};

/** One error: the same heading and a list of one, so the summary always reads the same way. */
export const SingleError = {
  render: () => (
    <div className="max-w-[32rem]">
      <ErrorSummary title={title()} errors={[{ id: "event-title", message: sample({ en: "Enter an event title", ko: "일정 제목을 입력해 주세요" }) }]} />
    </div>
  ),
};

/** Long messages, including a Korean one with no spaces, wrap inside the summary. */
export const LongMessages = {
  render: () => (
    <div className="max-w-[24rem]">
      <ErrorSummary
        title={title()}
        errors={[
          {
            id: "event-description",
            message: sample({
              en: "Describe the event in at least 20 characters, including what to bring and where to meet",
              ko: "참가자가미리준비할물품과모일장소를포함해일정설명을20자이상입력해주세요",
            }),
          },
          { id: "event-location", message: sample({ en: "Enter a location", ko: "장소를 입력해 주세요" }) },
        ]}
      />
    </div>
  ),
};

/** Saving an empty form: the summary appears above it and takes focus. */
export const AfterSubmit = {
  render: () => <EventForm />,
  flow: () => [
    { click: { role: "button", name: sample({ en: "Save event", ko: "일정 저장" }) } },
    { waitFor: { role: "link", name: sample({ en: "Enter an event title", ko: "일정 제목을 입력해 주세요" }) } },
  ],
};

/** Following a message's link puts focus in its field, with the field's label in view. */
export const FieldFocused = {
  render: () => <EventForm submitted />,
  flow: () => [{ click: { role: "link", name: sample({ en: "Enter a location", ko: "장소를 입력해 주세요" }) } }],
};
