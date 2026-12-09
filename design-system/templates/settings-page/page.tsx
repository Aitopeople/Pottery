import { useState } from "react";
import { Form } from "@/components/ui/form";
import { PageShell } from "@/components/ui/page-shell";
import { useToast } from "@/components/ui/toast";
import { sample } from "@/lib/sample";
import { ListError } from "../list-page/parts/ListError";
import { SaveBar } from "./parts/SaveBar";
import { SaveError } from "./parts/SaveError";
import { SettingsLoading } from "./parts/SettingsLoading";
import { SettingsSection } from "./parts/SettingsSection";
import { NotificationFields, StoreDetailsFields, type ServerErrors, type StoreSettings } from "./parts/StoreSettingsFields";

/** What saving answers: nothing when it worked, errors by field name when the server refused a value. It throws when it could not save. */
export type SaveSettings = (values: StoreSettings) => Promise<void | { errors: ServerErrors }>;

export interface SettingsPageProps {
  /** The saved settings. */
  settings?: StoreSettings;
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
 * Needs a ToastProvider around the app, for the saved notice.
 */
export function SettingsPage({ settings, status = "ready", onRetry = () => {}, save }: SettingsPageProps) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [serverErrors, setServerErrors] = useState<ServerErrors>({});

  const legends = {
    store: sample({ en: "Store details", ko: "스토어 정보" }),
    notifications: sample({ en: "Order notifications", ko: "주문 알림" }),
  };

  const submit = async (values: Record<string, unknown>) => {
    setSaving(true);
    setFailed(false);
    setServerErrors({});
    try {
      const result = await save({
        storeName: String(values.storeName ?? ""),
        email: String(values.email ?? ""),
        phone: String(values.phone ?? ""),
        notifyNewOrder: Boolean(values.notifyNewOrder),
        notifyLowStock: Boolean(values.notifyLowStock),
        lowStockThreshold: Number(values.lowStockThreshold),
      });
      if (result && "errors" in result) {
        setServerErrors(result.errors);
      } else {
        toast.add({ title: sample({ en: "Saved your settings", ko: "설정을 저장했어요" }) });
      }
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell
      title={sample({ en: "Store settings", ko: "스토어 설정" })}
      description={sample({ en: "Your store's details and the notices you get about orders.", ko: "스토어 정보와 주문 알림을 바꿀 수 있어요." })}
    >
      {status === "loading" || (status === "ready" && !settings) ? (
        <SettingsLoading
          status={sample({ en: "Loading settings", ko: "설정을 불러오고 있어요" })}
          sections={[
            { legend: legends.store, fields: 3 },
            { legend: legends.notifications, fields: 3 },
          ]}
        />
      ) : status === "error" || !settings ? (
        <ListError
          title={sample({ en: "Couldn't load your settings", ko: "설정을 불러오지 못했어요" })}
          description={sample({
            en: "The connection to the server was lost. Check your network and try again.",
            ko: "서버와 연결이 끊겼어요. 네트워크를 확인하고 다시 시도해 주세요.",
          })}
          onRetry={onRetry}
        />
      ) : (
        <Form className="max-w-(--container-md)" validationMode="onBlur" errors={serverErrors} onFormSubmit={submit}>
          <SettingsSection legend={legends.store} disabled={saving}>
            <StoreDetailsFields values={settings} serverErrors={serverErrors} />
          </SettingsSection>
          <SettingsSection
            legend={legends.notifications}
            description={sample({ en: "Notices go to the contact email above.", ko: "알림은 위의 대표 이메일로 보내요." })}
            disabled={saving}
          >
            <NotificationFields values={settings} />
          </SettingsSection>
          {failed && <SaveError />}
          <SaveBar saving={saving} />
        </Form>
      )}
    </PageShell>
  );
}
