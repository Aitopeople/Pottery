import * as React from "react";
import { Input as BaseInput } from "@base-ui/react/input";
import { cn, isComposing } from "@/lib/utils";

export interface InputProps extends Omit<React.ComponentProps<typeof BaseInput>, "className"> {
  /** Use caller styles and keep the native control behavior. */
  unstyled?: boolean;
  /** Visual size. Native size remains a character count. */
  controlSize?: "sm" | "md" | "lg";
  className?: string;
}

export function Input({ unstyled = false, controlSize = "md", className, onKeyDown, ...props }: InputProps) {
  return (
    <BaseInput
      data-slot="input"
      data-size={controlSize}
      className={unstyled ? className : cn("cn-root", className)}
      // The Enter that commits a Korean (or any IME) composition only commits it: an Enter handler
      // passed here would otherwise run on it and search or submit half-typed text.
      onKeyDown={(event) => {
        if (event.key === "Enter" && isComposing(event)) return;
        onKeyDown?.(event);
      }}
      {...props}
    />
  );
}
