import type * as React from "react";
import { Button } from "@/components/ui/button";
import { useFormat } from "@/components/ui/pottery-provider";

export interface SaveBarProps {
  /** True while saving: the button says so and stays focused, and does not submit twice. */
  saving: boolean;
  /** What the button does, when it is not "Save changes": "Register product" on a page that makes a record. */
  label?: string;
  /** What the button says while saving, when it is not "Saving…". */
  savingLabel?: string;
  /** A secondary action after the button, such as Cancel on a form page. Never a second save. */
  children?: React.ReactNode;
}

/**
 * The page's one primary button, at the left under the last section. It is never disabled because the form
 * is incomplete: pressing it shows what is missing. While saving it stays focusable, so focus is not lost.
 */
export function SaveBar({ saving, label, savingLabel, children }: SaveBarProps) {
  const f = useFormat();
  return (
    <div className="flex flex-wrap items-center gap-xs border-t border-line-subtle pt-md md:justify-end">
      <Button type="submit" disabled={saving} focusableWhenDisabled>
        {saving ? (savingLabel ?? f.text({ en: "Saving…", ko: "저장하는 중…" })) : (label ?? f.text({ en: "Save changes", ko: "변경 사항 저장" }))}
      </Button>
      {children}
    </div>
  );
}
