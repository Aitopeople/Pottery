import * as React from "react";
import { Switch } from "@/components/ui/switch";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Switch",
  component: Switch,
  args: { "aria-label": sample({ en: "Auto-print shipping labels", ko: "자동 송장 출력" }) },
};

export const Off = {};
export const On = { args: { defaultChecked: true } };
export const Disabled = { args: { disabled: true } };

/** Focuses the switch on mount, as keyboard focus would. React applies `autoFocus` only to form controls. */
function FocusFirst({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => ref.current?.querySelector<HTMLElement>('[role="switch"]')?.focus(), []);
  return <div ref={ref}>{children}</div>;
}

export const FocusVisible = {
  render: (args: React.ComponentProps<typeof Switch>) => (
    <FocusFirst>
      <Switch {...args} />
    </FocusFirst>
  ),
};
