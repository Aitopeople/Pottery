import { useMemo, useState, type FormEvent } from "react";
import type { AddressResult } from "@/components/ui/address-field";
import { Button } from "@/components/ui/button";
import { ErrorSummary } from "@/components/ui/error-summary";
import { PageShell } from "@/components/ui/page-shell";
import { useToast } from "@/components/ui/toast";
import { useFormat } from "@/components/ui/pottery-provider";
import { ListError } from "../shared/parts/ListError";
import { SaveBar } from "../shared/parts/SaveBar";
import { SaveError } from "../shared/parts/SaveError";
import { SettingsLoading } from "../shared/parts/SettingsLoading";
import { contentIn, type Values } from "./content";
import { DiscardChanges } from "../shared/parts/DiscardChanges";
import { FormFields } from "../shared/parts/FormFields";
import { FormSection } from "../shared/parts/FormSection";
import type { FieldErrors, FormContent } from "./parts/types";
import { fieldId, fromDraft, toDraft, validateAll, validateField, type Draft } from "../shared/parts/validate";

/** What sending the record answers: nothing when it was kept, messages by field name when the server refused a value. It throws when it could not send. */
export type SaveRecord = (record: Values) => Promise<void | { errors: FieldErrors<Values> }>;

export interface FormPageProps {
  /** What is entered here: the record's fields in sections, their rules and messages, and the page's words (content.ts). */
  content?: FormContent<Values>;
  /** The record to change. Without one the page makes a new record from `content.newValues`. */
  record?: Values;
  /** Editing only: `loading` before the record arrives, `error` when it could not be loaded. */
  status?: "ready" | "loading" | "error";
  /** Load the record again after an error. */
  onRetry?: () => void;
  /** The service that keeps the record. Passed in, so a story can pass one that never answers or fails. */
  save: SaveRecord;
  /** After the record is kept: the product goes to it (its detail page, or the list it belongs to). */
  onSaved?: (record: Values) => void;
  /** Leave without saving: the product goes back where people came from. Asked first when something was typed. */
  onCancel?: () => void;
  /** The product's address provider, for an `address` field. */
  searchAddress?: (query: string) => Promise<AddressResult[]>;
}

/**
 * Form page: make a record, or change one. The frame is PageShell's; one form holds the sections, each a
 * Fieldset, and ends with the page's one primary button and Cancel. A typed field is checked when focus
 * leaves it; pressing the button checks every field and, when any is wrong, shows the ErrorSummary above the
 * form, which takes focus and links to each field. Everything about the record comes from `content`. Needs a
 * ToastProvider around the app, for the saved notice.
 */
export function FormPage({ content: given, record, status = "ready", onRetry = () => {}, ...props }: FormPageProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const mode = record ? "edit" : "create";
  return (
    <PageShell width="lg" title={content.title[mode]} description={record ? content.description.edit(record) : content.description.create}>
      {status === "loading" ? (
        <SettingsLoading
          status={f.text({ en: `Loading the ${content.entity.one}`, ko: `${content.entity.one} 정보를 불러오고 있어요` })}
          sections={content.sections.map((s) => ({ legend: s.legend, fields: s.fields.length }))}
        />
      ) : status === "error" ? (
        <ListError
          title={f.text({ en: `Couldn't load the ${content.entity.one}`, ko: `${content.entity.one} 정보를 불러오지 못했어요` })}
          description={f.text({
            en: "The connection to the server was lost. Check your network and try again.",
            ko: "서버와 연결이 끊겼어요. 네트워크를 확인하고 다시 시도해 주세요.",
          })}
          onRetry={onRetry}
        />
      ) : (
        // Mounted once the record is here, so the form starts from it.
        <RecordForm content={content} record={record} {...props} />
      )}
    </PageShell>
  );
}

function RecordForm({ content, record, save, onSaved = () => {}, onCancel = () => {}, searchAddress }: Omit<FormPageProps, "status" | "onRetry"> & { content: FormContent<Values> }) {
  const f = useFormat();
  const mode = record ? "edit" : "create";
  const base = record ?? content.newValues;
  const fields = useMemo(() => content.sections.flatMap((s) => s.fields), [content]);
  const toast = useToast();

  const [draft, setDraft] = useState<Draft>(() => toDraft(fields, base));
  /** The values last kept (or loaded): Cancel asks first only when the form differs from them. */
  const [kept, setKept] = useState(() => JSON.stringify(toDraft(fields, base)));
  const [errors, setErrors] = useState<FieldErrors<Values>>({});
  /** The summary as of the last submit: it changes when people submit again, not while they type. */
  const [summary, setSummary] = useState<{ id: string; message: string }[]>([]);
  const [submits, setSubmits] = useState(0);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const show = (next: FieldErrors<Values>) => {
    setErrors(next);
    setSummary(fields.flatMap(({ name }) => (next[name] ? [{ id: fieldId(name), message: next[name]! }] : [])));
  };

  const change = (name: string, value: unknown) => {
    setDraft((d) => ({ ...d, [name]: value }));
    // A field already marked wrong is checked again as it changes, so the mark goes as soon as it is fixed.
    const field = fields.find((item) => item.name === name);
    if (field && errors[field.name]) setErrors((e) => ({ ...e, [name]: validateField(field, value) }));
  };

  /** A typed field is checked when focus leaves it; an empty one only after a submit, so tabbing through stays quiet. */
  const blur = (name: string) => {
    const field = fields.find((item) => item.name === name);
    if (!field) return;
    const message = validateField(field, draft[name]);
    const empty = String(draft[name] ?? "").trim() === "";
    if (empty && submits === 0 && !errors[field.name]) return;
    setErrors((e) => ({ ...e, [name]: message }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    setSubmits((n) => n + 1);
    setFailed(false);
    const found = validateAll(fields, draft);
    if (Object.keys(found).length) {
      show(found);
      return;
    }
    show({});
    setSending(true);
    try {
      const values = fromDraft(fields, draft, base);
      const result = await save(values);
      if (result && "errors" in result) {
        show(result.errors);
      } else {
        setKept(JSON.stringify(draft));
        toast.add({ title: content.saved[mode] });
        onSaved(values);
      }
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  };

  const cancel = () => (JSON.stringify(draft) === kept ? onCancel() : setConfirmLeave(true));

  return (
    <form noValidate onSubmit={submit} className="flex @container flex-col gap-lg">
      <ErrorSummary
        errors={summary}
        focusKey={submits}
        title={f.text({ en: "Check what you entered", ko: "입력한 내용을 확인해 주세요" })}
      />
      {content.sections.map((section) => (
        <FormSection key={section.id} legend={section.legend} description={section.description} disabled={sending}>
          <FormFields fields={section.fields} values={draft} errors={errors} onChange={change} onBlur={blur} searchAddress={searchAddress} />
        </FormSection>
      ))}
      {failed && <SaveError />}
      <SaveBar saving={sending} label={content.submit[mode].label} savingLabel={content.submit[mode].pending}>
        <Button type="button" variant="secondary" onClick={cancel} disabled={sending}>
          {f.text({ en: "Cancel", ko: "취소" })}
        </Button>
      </SaveBar>
      <DiscardChanges open={confirmLeave} onOpenChange={setConfirmLeave} onDiscard={onCancel} />
    </form>
  );
}
