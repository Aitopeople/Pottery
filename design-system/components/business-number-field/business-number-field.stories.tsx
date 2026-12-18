import * as React from "react";
import { BusinessNumberField, type BusinessVerifyResult } from "@/components/ui/business-number-field";
import { sample } from "@/lib/sample";

// A Korean field: the stories are written for Korean screens first.
export default { title: "Forms/Business number field", component: BusinessNumberField };

// English is written out (the built-in text) so the pseudo-translation check covers the built-in labels too.
const labels = () =>
  sample({
    en: {
      label: "Business registration number",
      hint: "10 digits, as on the business registration certificate",
      incomplete: "Enter all 10 digits of the business registration number.",
      checksum: "This number isn't a valid business registration number. Check it against the certificate.",
      verify: "Check status",
      verifying: "Checking the business status…",
      active: "Active business",
      suspended: "This business is temporarily closed.",
      closed: "This business has closed.",
      unregistered: "The National Tax Service has no business with this number.",
      verifyFailed: "Couldn't check the business status. Try again.",
    },
    ko: {
      label: "사업자등록번호",
      hint: "사업자등록증에 적힌 숫자 10자리",
      incomplete: "사업자등록번호 10자리를 모두 입력해 주세요.",
      checksum: "올바른 사업자등록번호가 아니에요. 사업자등록증의 번호와 같은지 확인해 주세요.",
      verify: "상태 조회",
      verifying: "사업자 상태를 조회하고 있어요…",
      active: "계속사업자예요.",
      suspended: "휴업 중인 사업자예요.",
      closed: "폐업한 사업자예요.",
      unregistered: "국세청에 등록되지 않은 번호예요.",
      verifyFailed: "사업자 상태를 조회하지 못했어요. 다시 시도해 주세요.",
    },
  });

// 123-45-67891 passes the check digit; it is not a real business.
const VALID = "1234567891";

const label = () => sample({ en: "Business registration number", ko: "사업자등록번호" });
const checkStatus = () => sample({ en: "Check status", ko: "상태 조회" });

// Stand-in lookups; a product calls the National Tax Service API through its own server.
const answers = (status: BusinessVerifyResult["status"]) => () => Promise.resolve({ status });
const neverAnswers = () => new Promise<BusinessVerifyResult>(() => undefined);
const fails = () => Promise.reject(new Error("NTS API timed out"));

function Demo({ initial = "", ...props }: { initial?: string } & Partial<React.ComponentProps<typeof BusinessNumberField>>) {
  const [value, setValue] = React.useState(initial);
  return (
    <div className="max-w-[28rem]">
      <BusinessNumberField id="business-number" value={value} onChange={setValue} labels={labels()} {...props} />
    </div>
  );
}

/** Empty: the label, the format as a placeholder, and where to find the number. */
export const Default = {
  args: { label: label(), required: false, disabled: false, invalid: false },
  render: (args: React.ComponentProps<typeof Demo>) => <Demo {...args} />,
};

/** Ten digits written as 123-45-67891; the hyphens come as the person types. */
export const Filled = { render: () => <Demo initial={VALID} /> };

/** Left with fewer than ten digits: says how many are needed, on blur. */
export const Incomplete = {
  keyboardFlow: () => {
    const field = { role: "textbox", name: label() };
    return [
      { press: "Tab" }, { press: "1" }, { press: "2" }, { press: "3" },
      { press: "4" }, { press: "5" }, { expectFocus: { ...field, value: "123-45" } },
    ];
  },
  render: () => <Demo />,
  flow: () => [{ fill: { label: label(), value: "12345" } }, { press: "Tab" }],
};

/** Ten digits that fail the check digit: a typo, caught on blur. */
export const ChecksumError = {
  render: () => <Demo />,
  flow: () => [{ fill: { label: label(), value: "1234567890" } }, { press: "Tab" }],
};

/** With `onVerify`: a Check status button, which works once the number passes the check digit. */
export const WithVerify = { render: () => <Demo initial={VALID} onVerify={answers("active")} /> };

/** The lookup found an open business. */
export const Active = {
  render: () => <Demo initial={VALID} onVerify={answers("active")} />,
  flow: () => [{ click: { role: "button", name: checkStatus() } }],
};

/** The lookup found a closed business: the product decides whether to block the form. */
export const Closed = {
  render: () => <Demo initial={VALID} onVerify={answers("closed")} />,
  flow: () => [{ click: { role: "button", name: checkStatus() } }],
};

/** The lookup has not answered yet. */
export const Verifying = {
  render: () => <Demo initial={VALID} onVerify={neverAnswers} />,
  flow: () => [{ click: { role: "button", name: checkStatus() } }],
};

/** The lookup failed: the number may still be right; the person can try again. */
export const VerifyFailed = {
  render: () => <Demo initial={VALID} onVerify={fails} />,
  flow: () => [{ click: { role: "button", name: checkStatus() } }],
};

/** An error from the form, such as a required field left empty. */
export const Invalid = {
  render: () => <Demo required invalid error={sample({ en: "Enter the business registration number", ko: "사업자등록번호를 입력해 주세요" })} />,
};

/** `disabled`: shown but not editable, as on a record that can no longer change. */
export const Disabled = { render: () => <Demo initial={VALID} disabled onVerify={answers("active")} /> };
