import { BusinessNumberField, type BusinessVerifyResult, isValidBusinessNumber } from "@/components/ui/business-number-field";
import { useFormat } from "@/components/ui/pottery-provider";
import type { WizardIdentity } from "./types";

export interface BusinessIdentityProps<V> {
  identity: WizardIdentity<V>;
  /** On the input; the error summary links here. */
  id: string;
  /** The digits only. */
  value: string;
  onChange: (digits: string) => void;
  /** The message from the page's check (on Next) or from the service; the field's own check on blur comes first. */
  error?: string;
  disabled?: boolean;
  /** Looks the business's status up with the product's provider. Without it there is no Check status button. */
  verify?: (digits: string) => Promise<BusinessVerifyResult>;
}

/** The value's message, if any, the way the step checks it on Next: missing, then refused by the check digit. */
export function checkIdentity<V>(identity: WizardIdentity<V>, raw: unknown): string | undefined {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (!digits) return identity.required ? identity.errors.valueMissing : undefined;
  return isValidBusinessNumber(digits) ? undefined : identity.errors.invalid;
}

/**
 * A Korean business registration number in the step that asks who the business is: ten digits shown as
 * 000-00-00000, the check digit tested when focus leaves, and the business's status looked up with the
 * product's provider (`verify`), never a named service. The example's content gives it only in Korean
 * (`f.text({ en: [], ko: [...] })`), so an English page has none; a product without one deletes this part.
 */
export function BusinessIdentity<V>({ identity, id, value, onChange, error, disabled, verify }: BusinessIdentityProps<V>) {
  const f = useFormat();
  return (
    <BusinessNumberField
      id={id}
      name={identity.name}
      label={identity.label}
      value={value}
      onChange={onChange}
      onVerify={verify}
      error={error}
      invalid={Boolean(error)}
      required={identity.required}
      disabled={disabled}
      labels={f.text({
        en: undefined,
        ko: {
          hint: "사업자등록증에 적힌 10자리 숫자예요",
          incomplete: "사업자등록번호 10자리를 모두 입력해 주세요",
          checksum: "올바른 사업자등록번호가 아니에요. 사업자등록증과 맞는지 확인해 주세요",
          verify: "상태 조회",
          verifying: "사업자 상태를 조회하고 있어요…",
          active: "계속 사업 중인 사업자예요",
          suspended: "휴업 중인 사업자예요",
          closed: "폐업한 사업자예요",
          unregistered: "국세청에 등록되지 않은 번호예요",
          verifyFailed: "사업자 상태를 조회하지 못했어요. 다시 시도해 주세요",
        },
      })}
    />
  );
}
