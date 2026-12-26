import { useMemo, useState } from "react";
import { Form } from "@/components/ui/form";
import { PageShell } from "@/components/ui/page-shell";
import { useFormat } from "@/components/ui/pottery-provider";
import { useToast } from "@/components/ui/toast";
import { ListError } from "../shared/parts/ListError";
import { contentIn, type Values } from "./content";
import { SaveBar } from "../shared/parts/SaveBar";
import { SaveError } from "../shared/parts/SaveError";
import { SettingsFields } from "./parts/SettingsFields";
import { SettingsLoading } from "../shared/parts/SettingsLoading";
import { SettingsSection } from "./parts/SettingsSection";
import type { ServerErrors, SettingsContent } from "./parts/types";

/** What saving answers: nothing when it worked, errors by field name when the server refused a value. It throws when it could not save. */
export type SaveSettings = (values: Values) => Promise<void | { errors: ServerErrors<Values> }>;

export interface SettingsPageProps {
  /** What is set here: the title, the sections and their fields, and the saved values (content.ts). */
  content?: SettingsContent<Values>;
  /** `loading` before the saved values arrive, `error` when they could not be loaded. */
  status?: "ready" | "loading" | "error";
  /** Load again after an error. */
  onRetry?: () => void;
  /** The service that saves. Passed in, so a story can pass one that never answers or fails. */
  save: SaveSettings;
}

/**
 * Settings page: change settings and save them. The frame is PageShell's; one Form holds the sections, each
 * a Fieldset, and ends with the page's one primary button. Validation runs when a field loses focus.
 * Everything about the settings comes from `content`. Needs a ToastProvider around the app, for the saved notice.
 */
export function SettingsPage({ content: given, status = "ready", onRetry = () => {}, save }: SettingsPageProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [serverErrors, setServerErrors] = useState<ServerErrors<Values>>({});
  const fields = content.sections.flatMap((s) => s.fields);

  const submit = async (formValues: Record<string, unknown>) => {
    setSaving(true);
    setFailed(false);
    setServerErrors({});
    try {
      // Each value as its field's kind saves it: a checkbox as true or false, a number as a number.
      const values = Object.fromEntries(
        fields.map((field) => {
          const raw = formValues[field.name];
          return [field.name, field.kind === "checkbox" ? Boolean(raw) : field.kind === "number" ? Number(raw) : String(raw ?? "")];
        }),
      ) as unknown as Values;
      const result = await save(values);
      if (result && "errors" in result) {
        setServerErrors(result.errors);
      } else {
        toast.add({ title: f.text({ en: "Saved your settings", ko: "설정을 저장했어요" }) });
      }
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell width="lg" title={content.title} description={content.description}>
      {status === "loading" ? (
        <SettingsLoading
          status={f.text({ en: "Loading settings", ko: "설정을 불러오고 있어요" })}
          sections={content.sections.map((s) => ({ legend: s.legend, fields: s.fields.length }))}
        />
      ) : status === "error" ? (
        <ListError
          title={f.text({ en: "Couldn't load your settings", ko: "설정을 불러오지 못했어요" })}
          description={f.text({
            en: "The connection to the server was lost. Check your network and try again.",
            ko: "서버와 연결이 끊겼어요. 네트워크를 확인하고 다시 시도해 주세요.",
          })}
          onRetry={onRetry}
        />
      ) : (
        <Form className="@container" validationMode="onBlur" errors={serverErrors} onFormSubmit={submit}>
          {content.sections.map((section) => (
            <SettingsSection key={section.id} legend={section.legend} description={section.description} disabled={saving}>
              <SettingsFields fields={section.fields} values={content.values} serverErrors={serverErrors} />
            </SettingsSection>
          ))}
          {failed && <SaveError />}
          <SaveBar saving={saving} />
        </Form>
      )}
    </PageShell>
  );
}
