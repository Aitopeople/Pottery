import * as React from "react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupInput } from "@/components/ui/input-group";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn, isComposing } from "@/lib/utils";

const defaultLabels = { show: "Show password", capsLock: "Caps Lock is on", met: "Met", unmet: "Not yet" };
const koreanLabels: typeof defaultLabels = { show: "비밀번호 보기", capsLock: "Caps Lock이 켜져 있어요", met: "충족", unmet: "아직" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface PasswordRule {
  /** A stable key for the rule. */
  id: string;
  /** What the rule asks for, as people read it: "At least 12 characters". */
  label: string;
  /** Whether a value meets the rule. Called with the value as typed, never trimmed. */
  test: (value: string) => boolean;
}

type InputProps = React.ComponentProps<typeof InputGroupInput>;

export interface PasswordFieldProps extends Omit<InputProps, "value" | "defaultValue" | "onChange" | "onValueChange" | "type" | "autoComplete" | "render" | "children"> {
  /** The password as typed. The field never trims or rewrites it. */
  value: string;
  onChange: (value: string) => void;
  /** Required, because password managers go by it: `current-password` to sign in, `new-password` to set one. */
  autoComplete: "current-password" | "new-password";
  /**
   * What a new password has to meet. Listed under the field before anything is typed, each rule saying in
   * words whether it is met. The list never marks the field invalid: the page decides that, on blur or submit.
   */
  rules?: PasswordRule[];
  /** The button that shows the characters. `false` leaves it out. */
  revealable?: boolean;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  /** For the root, which holds the input's frame, the Caps Lock notice and the rules. */
  className?: string;
}

function EyeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
      <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" />
      <circle cx="8" cy="8" r="2" />
    </svg>
  );
}

function RuleMark({ met }: { met: boolean }) {
  return (
    // One line high, so the mark sits on the middle of the rule's first line at any text size.
    <span aria-hidden className={cn("flex h-lh shrink-0 items-center", met && "text-success-fg")}>
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        {met ? <path d="M3 7.5l2.5 2.5L11 4.5" /> : <circle cx="7" cy="7" r="4.25" />}
      </svg>
    </span>
  );
}

/**
 * A password input: hidden as typed, with a button that shows the characters, a notice while Caps Lock is on,
 * and an optional list of the rules a new password has to meet. It goes in a Field as Input does. It never
 * trims the value, blocks pasting or guesses strength.
 */
export function PasswordField({
  value,
  onChange,
  autoComplete,
  rules,
  revealable = true,
  labels,
  className,
  ref,
  onKeyDown,
  onKeyUp,
  onPointerDown,
  onBlur,
  "aria-describedby": describedBy,
  ...props
}: PasswordFieldProps) {
  const l = useLabels(allLabels, labels);
  const [revealed, setRevealed] = React.useState(false);
  // Revoking the ability to reveal also ends the current reveal, before the next paint.
  if (!revealable && revealed) setRevealed(false);
  const [capsLock, setCapsLock] = React.useState(false);
  const [inputDisabled, setInputDisabled] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const caret = React.useRef<[number | null, number | null] | null>(null);
  const rulesId = React.useId();
  const hasRules = rules != null && rules.length > 0;

  const setInput = (node: HTMLInputElement | null) => {
    inputRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  // A disabled Field disables the input through its context, so the button follows what the input became.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- reads the element after every render; the same answer renders nothing
  React.useLayoutEffect(() => setInputDisabled(inputRef.current?.disabled ?? false));

  // Changing an input's type can move the caret (Safari puts it at the start): put it back.
  React.useLayoutEffect(() => {
    const input = inputRef.current;
    if (caret.current && input && document.activeElement === input) input.setSelectionRange(caret.current[0], caret.current[1]);
    caret.current = null;
  }, [revealed]);

  // Sent while shown, a password is a text field to the browser, which may keep it in its form history.
  // So it is hidden again as its form submits, on the element first: the state update lands too late.
  React.useEffect(() => {
    const form = inputRef.current?.form;
    if (!revealed || !form) return;
    const hide = () => {
      if (inputRef.current) inputRef.current.type = "password";
      setRevealed(false);
    };
    form.addEventListener("submit", hide);
    return () => form.removeEventListener("submit", hide);
  }, [revealed]);

  const toggle = () => {
    const input = inputRef.current;
    caret.current = input && document.activeElement === input ? [input.selectionStart, input.selectionEnd] : null;
    setRevealed((shown) => !shown);
  };

  const readCapsLock = (event: { getModifierState: (key: "CapsLock") => boolean }) => setCapsLock(event.getModifierState("CapsLock"));

  return (
    <div data-slot="password-field" data-revealed={revealed ? "" : undefined} className={cn("flex min-w-0 flex-col gap-2xs", className)}>
      <InputGroup>
        <InputGroupInput
          {...props}
          ref={setInput}
          type={revealed ? "text" : "password"}
          value={value}
          onValueChange={(next) => onChange(next)}
          autoComplete={autoComplete}
          // Shown, it is a text field: the browser must not capitalize, correct or spell-check a password.
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby={[describedBy, hasRules ? rulesId : undefined].filter(Boolean).join(" ") || undefined}
          onKeyDown={(event) => {
            readCapsLock(event);
            // Shown, an input method can compose in it: the Enter that commits a composition only commits it.
            if (event.key === "Enter" && isComposing(event)) return;
            onKeyDown?.(event);
          }}
          onKeyUp={(event) => {
            readCapsLock(event);
            onKeyUp?.(event);
          }}
          onPointerDown={(event) => {
            readCapsLock(event);
            onPointerDown?.(event);
          }}
          onBlur={(event) => {
            setCapsLock(false);
            onBlur?.(event);
          }}
        />
        {revealable && (
          <Button
            iconOnly
            variant="ghost"
            size="sm"
            aria-label={l.show}
            aria-pressed={revealed}
            disabled={inputDisabled}
            // A press with the pointer leaves focus where it is, so typing goes on in the input.
            onMouseDown={(event) => event.preventDefault()}
            onClick={toggle}
            className="mr-3xs"
          >
            <EyeIcon />
          </Button>
        )}
      </InputGroup>
      {/* Always in the document, so the notice is announced when it fills in. */}
      <p role="status" data-slot="password-field-status" className={cn("text-label-sm text-warning-fg", !capsLock && "sr-only")}>
        {capsLock ? l.capsLock : null}
      </p>
      {hasRules && (
        <ul id={rulesId} data-slot="password-field-rules" className="flex flex-col gap-3xs">
          {rules.map((rule) => {
            const met = rule.test(value);
            return (
              <li key={rule.id} data-met={met ? "" : undefined} className="flex items-start gap-xs text-label-sm text-fg-subtle">
                <RuleMark met={met} />
                <span className="min-w-0 wrap-anywhere">{rule.label}</span>
                <span className={cn("max-w-full wrap-anywhere font-medium", met && "text-success-fg")}>{met ? l.met : l.unmet}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
