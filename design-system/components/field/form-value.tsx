import * as React from "react";
import { Field } from "@base-ui/react/field";

export interface FormValueProps {
  /** The text the form submits. */
  value: string;
  name?: string;
  /** Block submitting while `value` is empty, and report it to the Field around it. */
  required?: boolean;
  disabled?: boolean;
  /** Move focus to the control people see. The browser and Form focus this input when it is missing. */
  onFocus: () => void;
}

/**
 * What a control without a form element of its own (a date button, time segments) hands to a form: a
 * visually hidden input the browser and Base UI's Form can validate, submit and focus. Render it before the visible control.
 */
export function FormValue({ value, name, required, disabled, onFocus }: FormValueProps) {
  const id = React.useId();
  if (!name && !required) return null;
  return (
    <Field.Control
      // Field gives every control the id its label points at; that id belongs to the visible control.
      render={<input id={id} />}
      name={name}
      value={value}
      required={required}
      disabled={disabled}
      tabIndex={-1}
      aria-hidden
      className="sr-only"
      onFocus={onFocus}
    />
  );
}

/** Run `onReset` when the form around `ref` is reset, as a native control goes back to its default value. */
export function useFormReset(ref: React.RefObject<Element | null>, onReset: () => void) {
  const latest = React.useRef(onReset);
  React.useEffect(() => {
    latest.current = onReset;
  });
  React.useEffect(() => {
    const form = ref.current?.closest("form");
    const listener = (event: Event) => {
      if (!event.defaultPrevented) latest.current();
    };
    form?.addEventListener("reset", listener);
    return () => form?.removeEventListener("reset", listener);
  }, [ref]);
}
