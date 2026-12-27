import * as React from "react";
import { Field } from "@base-ui/react/field";
import { cn, isComposing } from "@/lib/utils";

// WebKit can size an empty, auto-growing field to the placeholder lines alone,
// omitting the inset and border. Measure only the hint, never mirror the value.
function keepHintVisible(el: HTMLTextAreaElement) {
  const minimum = el.style.minHeight;
  let adjusted: string | undefined;
  let last = "";
  let frame = 0;
  const measure = () => {
    if (!el.clientHeight) return;
    if (!el.matches(":placeholder-shown")) {
      if (adjusted) el.style.minHeight = minimum;
      adjusted = undefined;
      last = "";
      return;
    }
    const style = getComputedStyle(el);
    const key = [el.clientWidth, style.font, style.lineHeight, style.padding].join("|");
    if (last === key) return;
    last = key;
    el.style.minHeight = minimum;
    adjusted = undefined;
    if (el.scrollHeight > el.clientHeight + 1) {
      const inset = parseFloat(style.paddingBottom) + el.offsetHeight - el.clientHeight;
      adjusted = `${el.scrollHeight + inset}px`;
      el.style.minHeight = adjusted;
    }
  };
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  };
  const fonts = el.ownerDocument.fonts;
  const refresh = () => { last = ""; schedule(); };
  const observer = new ResizeObserver(schedule);
  observer.observe(el);
  el.addEventListener("input", schedule);
  fonts?.addEventListener("loadingdone", refresh);
  measure();
  return () => {
    observer.disconnect();
    el.removeEventListener("input", schedule);
    fonts?.removeEventListener("loadingdone", refresh);
    cancelAnimationFrame(frame);
    if (adjusted && el.style.minHeight === adjusted) el.style.minHeight = minimum;
  };
}

export function Textarea({ unstyled, className, onKeyDown, autoGrow = false, rows, style, ref, ...props }: React.ComponentProps<"textarea"> & {
  /** Grow with the value and placeholder. Keep rows as the minimum, even when text wraps. */
  unstyled?: boolean;
  autoGrow?: boolean;
}) {
  const input = React.useRef<HTMLTextAreaElement>(null);
  const count = rows && rows > 0 ? rows : 2;
  const minHeight = `max(5rem, calc(${count}lh + 2 * var(--spacing-xs) + 2px))`;
  React.useImperativeHandle(ref, () => input.current!, []);
  React.useLayoutEffect(() => {
    if (autoGrow && props.placeholder && input.current) return keepHintVisible(input.current);
  }, [autoGrow, props.placeholder, rows, style?.minHeight]);
  // Field.Control takes the label, help text, error and disabled state of a Field around it. Its types are an input's.
  const control = props as unknown as React.ComponentProps<typeof Field.Control>;
  return (
    <Field.Control
      render={<textarea rows={rows} />}
      ref={input}
      data-slot="textarea"
      style={autoGrow ? { minHeight, ...style } : style}
      className={cn(autoGrow && "field-sizing-content", !unstyled && "min-h-[5rem] w-full min-w-0 rounded-md border border-line-strong bg-surface [&[readonly]:enabled]:bg-surface-subtle [&[readonly]:enabled]:border-dashed px-sm text-body-sm pointer-coarse:text-entry text-fg transition-colors placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-focus data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-disabled data-invalid:border-danger-fg aria-[invalid=true]:border-danger-fg py-xs disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-fg-disabled", className)}
      // A message box that sends on Enter must not send while a Korean (or any IME) composition is
      // open: the Enter that commits the last syllable does not reach the handler passed here.
      onKeyDown={(event) => {
        if (event.key === "Enter" && isComposing(event)) return;
        (onKeyDown as React.KeyboardEventHandler<HTMLElement> | undefined)?.(event);
      }}
      {...control}
      // A name passed here wins over the Field's label.
      {...(props["aria-label"] ? { "aria-labelledby": props["aria-labelledby"] } : undefined)}
    />
  );
}
