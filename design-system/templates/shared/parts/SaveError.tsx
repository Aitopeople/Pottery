import { useId } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useFormat } from "@/components/ui/pottery-provider";

export interface SaveErrorProps {
  /** The failed action, if this form was submitting instead of saving changes. */
  title?: string;
  /** Why it failed, when it is known, and what to do. The default covers a lost connection. */
  description?: string;
}

/**
 * Shown above the save button when saving failed. It says that nothing was lost: every value the person
 * typed is still in the form, and the same button tries again. It is announced as it appears (role alert).
 */
export function SaveError({ title, description }: SaveErrorProps) {
  const f = useFormat();
  const titleId = useId();
  return (
    <Alert tone="danger" aria-labelledby={titleId}>
      <AlertTitle id={titleId}>{title ?? f.text({ en: "Couldn't save your changes", ko: "변경 사항을 저장하지 못했어요" })}</AlertTitle>
      <AlertDescription>
        {description ??
          f.text({
            en: "The connection to the server was lost. What you entered is still here, so try saving again.",
            ko: "서버와 연결이 끊겼어요. 입력한 내용은 그대로 있으니 다시 저장해 주세요.",
          })}
      </AlertDescription>
    </Alert>
  );
}
