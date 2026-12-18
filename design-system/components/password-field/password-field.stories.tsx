import * as React from "react";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { PasswordField, type PasswordRule } from "@/components/ui/password-field";
import { sample } from "@/lib/sample";

export default { title: "Forms/Password field", component: PasswordField };

// English is written out (the built-in text) so the pseudo-translation check covers the built-in labels too.
const labels = () =>
  sample({
    en: { show: "Show password", capsLock: "Caps Lock is on", met: "Met", unmet: "Not yet" },
    ko: { show: "비밀번호 보기", capsLock: "Caps Lock이 켜져 있어요", met: "충족", unmet: "아직" },
  });

const password = () => sample({ en: "Password", ko: "비밀번호" });
const newPassword = () => sample({ en: "New password", ko: "새 비밀번호" });
const show = () => sample({ en: "Show password", ko: "비밀번호 보기" });

// The rules are the product's: these three are a stand-in.
const rules = (): PasswordRule[] => [
  { id: "length", label: sample({ en: "At least 12 characters", ko: "12자 이상" }), test: (value) => value.length >= 12 },
  { id: "number", label: sample({ en: "At least one number", ko: "숫자 1개 이상" }), test: (value) => /\d/.test(value) },
  { id: "symbol", label: sample({ en: "At least one symbol, such as ! or #", ko: "!나 # 같은 기호 1개 이상" }), test: (value) => /[^\p{L}\p{N}\s]/u.test(value) },
];

// Made-up values, not anyone's password.
const SOME = "harbor2026";
const ALL = "harbor-lights-2026!";

type DemoProps = { initial?: string; label?: string; capsLock?: boolean; error?: string } & Partial<React.ComponentProps<typeof PasswordField>>;

function Demo({ initial = "", label, capsLock = false, error, ...props }: DemoProps) {
  const [value, setValue] = React.useState(initial);
  const ref = React.useRef<HTMLInputElement>(null);
  // No browser automation can switch Caps Lock on, so this story tells the focused input it is on, as a key
  // pressed with Caps Lock on would.
  React.useEffect(() => {
    if (!capsLock) return;
    ref.current?.focus();
    ref.current?.dispatchEvent(new KeyboardEvent("keydown", { key: "CapsLock", bubbles: true, modifierCapsLock: true }));
  }, [capsLock]);
  return (
    <Field invalid={error != null} className="max-w-[24rem]">
      <FieldLabel>{label ?? password()}</FieldLabel>
      <PasswordField ref={ref} value={value} onChange={setValue} autoComplete="current-password" labels={labels()} {...props} />
      {error != null && <FieldError match>{error}</FieldError>}
    </Field>
  );
}

/** Empty: the characters will be hidden as they are typed, and the button after the input shows them. */
export const Default = {
  args: { label: password(), revealable: true, disabled: false, autoComplete: "current-password" },
  argTypes: { autoComplete: { options: ["current-password", "new-password"] } },
  render: (args: DemoProps) => <Demo {...args} />,
};

/** A typed password, hidden. */
export const Filled = {
  keyboardFlow: () => {
    const toggle = { role: "button", name: show() };
    return [
      { press: "Tab" }, { press: "Tab" }, { expectFocus: { ...toggle, pressed: false } },
      { press: "Space" }, { expectFocus: { ...toggle, pressed: true } },
      { press: "Space" }, { expectFocus: { ...toggle, pressed: false } },
    ];
  },
  render: () => <Demo initial={ALL} />,
};

/** The button is pressed: the characters show, and the button keeps its name. */
export const Revealed = {
  tags: ["reflow"],
  render: () => <Demo initial={ALL} />,
  flow: () => [{ click: { role: "button", name: show() } }],
};

/** The input has focus and Caps Lock is on: a notice under the input. */
export const CapsLock = { render: () => <Demo capsLock /> };

/** `rules`, before anything is typed: every rule listed, none met. */
export const Rules = { render: () => <Demo label={newPassword()} autoComplete="new-password" rules={rules()} /> };

/** Some rules met: each says so in words beside its mark. */
export const RulesSomeMet = { render: () => <Demo label={newPassword()} autoComplete="new-password" rules={rules()} initial={SOME} /> };

/** Every rule met. */
export const RulesAllMet = { render: () => <Demo label={newPassword()} autoComplete="new-password" rules={rules()} initial={ALL} /> };

/** `revealable={false}`: no button, where showing a password is not allowed. */
export const WithoutReveal = { render: () => <Demo initial={ALL} revealable={false} /> };

/** In an invalid Field: the page decided the value is wrong, here on submit. */
export const Invalid = { render: () => <Demo required error={sample({ en: "Enter your password.", ko: "비밀번호를 입력해 주세요." })} /> };

/** `disabled`: the input and the button are both off. */
export const Disabled = { render: () => <Demo initial={ALL} disabled /> };

/** Focus in the input: the ring goes around the whole frame. */
export const FocusVisible = { render: () => <Demo autoFocus /> };
