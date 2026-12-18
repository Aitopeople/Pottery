import { DescriptionItem, DescriptionList } from "@/components/ui/description-list";
import { MaskedValue } from "@/components/ui/masked-value";
import { sample } from "@/lib/sample";

export default { title: "Data display/Masked value", component: MaskedValue };

// English is written out (the built-in text) so the pseudo-translation check covers the built-in labels too.
const labels = () =>
  sample({
    en: { reveal: "Show", hide: "Hide", checking: "Checking…", hidden: "Hidden", refused: "You don't have permission to see this.", failed: "Couldn't check your permission. Try again." },
    ko: { reveal: "보기", hide: "숨기기", checking: "확인하는 중…", hidden: "가려짐", refused: "볼 수 있는 권한이 없어요.", failed: "권한을 확인하지 못했어요. 다시 시도해 주세요." },
  });

// Stand-in permission checks; a product asks its server, which may also log the view.
const allows = () => Promise.resolve(true);
const refuses = () => Promise.resolve(false);
const neverAnswers = () => new Promise<boolean>(() => undefined);
const fails = () => Promise.reject(new Error("Permission service unavailable"));

const show = () => sample({ en: "Show", ko: "보기" });

const phoneLabels = () => ({
  name: sample({ en: "Phone number", ko: "휴대폰 번호" }),
  maskedLabel: sample({ en: "Hidden, ends in 42", ko: "가려짐, 끝자리 5079" }),
});
const phone = (onReveal: () => Promise<boolean>, args = phoneLabels()) => (
  <MaskedValue
    {...args}
    value={sample({ en: "+1 415 555 0142", ko: "010-2481-5079" })}
    masked={sample({ en: "+1 415 ••• ••42", ko: "010-****-5079" })}
    onReveal={onReveal}
    labels={labels()}
  />
);

/** Hidden until asked: the masked form on screen, "Hidden, ends in 42" for screen readers. */
export const Default = {
  args: phoneLabels(),
  argTypes: { maskedLabel: { control: "text" } },
  render: (args: ReturnType<typeof phoneLabels>) => phone(allows, args),
};

/** Show was allowed: the full value, and a Hide button in its place. */
export const Revealed = {
  keyboardFlow: () => {
    const reveal = { role: "button", name: show() };
    return [
      { press: "Tab" }, { expectFocus: reveal },
      { press: "Enter" }, { expectFocus: { role: "button", name: labels().hide } },
      { press: "Enter" }, { expectFocus: reveal },
    ];
  },
  render: () => phone(allows),
  flow: () => [{ click: { role: "button", name: show() } }, { waitFor: { role: "button", name: sample({ en: "Hide", ko: "숨기기" }) } }],
};

/** The product is checking permission: the button says so and cannot be pressed twice. */
export const Checking = {
  render: () => phone(neverAnswers),
  flow: () => [{ click: { role: "button", name: show() } }, { waitFor: { role: "button", name: sample({ en: "Checking…", ko: "확인하는 중…" }) } }],
};

/** The product refused: the value stays hidden and a line says why. */
export const Refused = {
  render: () => phone(refuses),
  flow: () => [{ click: { role: "button", name: show() } }],
};

/** The check itself failed: the value stays hidden and the person can try again. */
export const Failed = {
  render: () => phone(fails),
  flow: () => [{ click: { role: "button", name: show() } }],
};

/** On a member's detail page: personal values hidden inside a DescriptionList, each revealed on its own. */
export const InDescriptionList = {
  render: () => (
    <DescriptionList labels={sample({ en: undefined, ko: { empty: "입력되지 않음" } })}>
      <DescriptionItem term={sample({ en: "Name", ko: "이름" })}>{sample({ en: "Jordan Lee", ko: "김서연" })}</DescriptionItem>
      <DescriptionItem term={sample({ en: "Phone number", ko: "휴대폰 번호" })}>{phone(allows)}</DescriptionItem>
      <DescriptionItem term={sample({ en: "Email", ko: "이메일" })}>
        <MaskedValue name={sample({ en: "Email", ko: "이메일" })} value="jordan.lee@example.com" masked="jo•••••@example.com" onReveal={allows} labels={labels()} />
      </DescriptionItem>
      <DescriptionItem term={sample({ en: "Date of birth", ko: "생년월일" })}>
        <MaskedValue name={sample({ en: "Date of birth", ko: "생년월일" })} value="1991-04-23" masked="••••-••-••" onReveal={refuses} labels={labels()} />
      </DescriptionItem>
    </DescriptionList>
  ),
};
