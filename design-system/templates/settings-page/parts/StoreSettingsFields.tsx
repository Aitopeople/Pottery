import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { sample } from "@/lib/sample";

/*
 * Example: the settings this page was written for, a store's details and its order notifications. Replace
 * them with your own Fields; keep the rules they follow:
 * - Every Field has a `name` (the saved value's key, and where a server error shows) and a visible label.
 * - Each rule the browser checks (required, type, pattern, min) has a FieldError that says how to fix it,
 *   matched to that rule; a rule only the server knows gets an unmatched FieldError while it applies. The
 *   error sits under its control and is tied to it.
 * - A description says what the setting changes or where it shows, only when the label does not.
 * - An option saved with the button is a Checkbox; a Switch applies the moment it is flipped.
 */

export interface StoreSettings {
  storeName: string;
  email: string;
  phone: string;
  notifyNewOrder: boolean;
  notifyLowStock: boolean;
  lowStockThreshold: number;
}

/** Errors the server returned for a field, by its `name`; the Form shows them in that field's FieldError. */
export type ServerErrors = Partial<Record<keyof StoreSettings, string>>;

export function StoreDetailsFields({ values, serverErrors = {} }: { values: StoreSettings; serverErrors?: ServerErrors }) {
  return (
    <>
      <Field name="storeName">
        <FieldLabel>{sample({ en: "Store name", ko: "스토어 이름" })}</FieldLabel>
        <FieldControl required maxLength={40} defaultValue={values.storeName} />
        <FieldDescription>{sample({ en: "Shown at the top of your store and on receipts. Up to 40 characters.", ko: "스토어 맨 위와 영수증에 보여요. 40자까지 쓸 수 있어요." })}</FieldDescription>
        <FieldError match="valueMissing">{sample({ en: "Enter a store name", ko: "스토어 이름을 입력해 주세요" })}</FieldError>
      </Field>
      <Field name="email">
        <FieldLabel>{sample({ en: "Contact email", ko: "대표 이메일" })}</FieldLabel>
        <FieldControl type="email" required autoComplete="email" defaultValue={values.email} />
        <FieldDescription>{sample({ en: "Order and settlement notices go to this address.", ko: "주문과 정산 알림을 이 주소로 보내요." })}</FieldDescription>
        <FieldError match="valueMissing">{sample({ en: "Enter an email address", ko: "이메일 주소를 입력해 주세요" })}</FieldError>
        <FieldError match="typeMismatch">{sample({ en: "Enter the whole address, like name@store.com", ko: "name@store.com처럼 전체 주소를 입력해 주세요" })}</FieldError>
        {/* Rules only the server knows, such as an address another store already uses. */}
        {serverErrors.email && <FieldError />}
      </Field>
      <Field name="phone">
        <FieldLabel>{sample({ en: "Customer service phone", ko: "고객센터 전화번호" })}</FieldLabel>
        <FieldControl type="tel" autoComplete="tel" pattern="[0-9\-]{9,13}" defaultValue={values.phone} />
        <FieldDescription>{sample({ en: "Optional. Shown to customers on the order page.", ko: "선택 사항이에요. 고객이 주문 페이지에서 볼 수 있어요." })}</FieldDescription>
        <FieldError match="patternMismatch">{sample({ en: "Enter digits and hyphens only, like 02-1234-5678", ko: "02-1234-5678처럼 숫자와 하이픈만 입력해 주세요" })}</FieldError>
      </Field>
    </>
  );
}

export function NotificationFields({ values }: { values: StoreSettings }) {
  return (
    <>
      <Field name="notifyNewOrder">
        <FieldLabel>
          <Checkbox defaultChecked={values.notifyNewOrder} />
          <span className="ms-xs">{sample({ en: "Email me when an order comes in", ko: "새 주문이 들어오면 이메일 받기" })}</span>
        </FieldLabel>
      </Field>
      <Field name="notifyLowStock">
        <FieldLabel>
          <Checkbox defaultChecked={values.notifyLowStock} />
          <span className="ms-xs">{sample({ en: "Email me when a product is running out", ko: "재고가 얼마 남지 않으면 이메일 받기" })}</span>
        </FieldLabel>
      </Field>
      <Field name="lowStockThreshold">
        <FieldLabel>{sample({ en: "Running out means fewer than", ko: "재고 부족 기준" })}</FieldLabel>
        <FieldControl type="number" inputMode="numeric" required min={1} max={999} defaultValue={values.lowStockThreshold} />
        <FieldDescription>{sample({ en: "Units left of one product, from 1 to 999.", ko: "상품 하나에 남은 수량이에요. 1~999 사이로 정해요." })}</FieldDescription>
        <FieldError match="valueMissing">{sample({ en: "Enter a number from 1 to 999", ko: "1~999 사이의 숫자를 입력해 주세요" })}</FieldError>
        <FieldError match="rangeUnderflow">{sample({ en: "Enter 1 or more", ko: "1 이상으로 입력해 주세요" })}</FieldError>
        <FieldError match="rangeOverflow">{sample({ en: "Enter 999 or less", ko: "999 이하로 입력해 주세요" })}</FieldError>
      </Field>
    </>
  );
}
