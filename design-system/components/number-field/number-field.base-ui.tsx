import { Minus, Plus } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = {
  decrement: "Decrease",
  increment: "Increase",
  /** How screen readers call the control, after its name. */
  role: "Number field",
};
const koreanLabels: typeof defaultLabels = { decrement: "줄이기", increment: "늘리기", role: "숫자 입력" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface NumberFieldProps extends Omit<React.ComponentProps<typeof BaseNumberField.Root>, "className" | "children"> {
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
  "aria-label"?: string;
  /** Observe editing text independently of the localized numeric value. */
  inputProps?: Omit<React.ComponentProps<typeof BaseNumberField.Input>, "value" | "defaultValue" | "className">;
}

export function NumberField({ inputProps, labels, className, "aria-label": ariaLabel, ...props }: NumberFieldProps) {
  const l = useLabels(allLabels, labels);
  return (
    <BaseNumberField.Root data-slot="number-field" {...props}>
      <BaseNumberField.Group className={cn("cn-group", className)}>
        <BaseNumberField.Decrement className="cn-button" aria-label={l.decrement}>
          <PotteryIcon name="subtract" glyph={Minus} size="sm" className="shrink-0" />
        </BaseNumberField.Decrement>
        <BaseNumberField.Input className="cn-input" aria-label={ariaLabel} aria-roledescription={l.role} {...inputProps} />
        <BaseNumberField.Increment className="cn-button" aria-label={l.increment}>
          <PotteryIcon name="add" glyph={Plus} size="sm" className="shrink-0" />
        </BaseNumberField.Increment>
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  );
}
