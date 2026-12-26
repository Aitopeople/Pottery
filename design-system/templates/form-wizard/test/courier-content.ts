import type { Format } from "@/lib/format";
import type { WizardContent, WizardDraft } from "../parts/types";

/*
 * Another task for the same page: a shop connecting a courier (eval task 19's request). The test swaps it in for
 * content.ts and plays every flow story, so the flows are shown to find their targets through `content` and never
 * through the payout example's words. Not installed with the template.
 */

export interface CourierSetup {
  carrier: string;
  alertEmail: string;
  customerCode: string;
  apiKey: string;
  senderName: string;
  origin: string;
  boxSize: string;
}
export type Values = CourierSetup;

const email = (f: Format) => f.locale === "ko" ? "baesong@brightside-goods.test" : "shipping@brightside-goods.test";

export const contentIn = (f: Format): WizardContent<CourierSetup> => ({
  task: {
    title: f.text({ en: "Connect a courier", ko: "택배사 연동" }),
    description: f.text({ en: "Choose the courier, enter your contract, and set where parcels leave from.", ko: "택배사를 고르고 계약 정보와 출고지를 정해요." }),
    outcome: f.text({ en: "Connecting checks the contract with the courier. Labels can be printed right after.", ko: "연결하면 택배사와 계약 정보를 확인해요. 바로 운송장을 출력할 수 있어요." }),
  },
  steps: [
    {
      id: "courier",
      title: f.text({ en: "Courier", ko: "택배사" }),
      sections: [
        {
          id: "courier",
          legend: f.text({ en: "Who carries the parcels", ko: "배송할 택배사" }),
          fields: [
            {
              name: "carrier",
              kind: "select",
              label: f.text({ en: "Courier", ko: "택배사" }),
              placeholder: f.text({ en: "Choose a courier", ko: "택배사 선택" }),
              required: true,
              options: [
                { value: "swift", label: f.text({ en: "Swiftline Parcel", ko: "빠른선 택배" }) },
                { value: "harbor", label: f.text({ en: "Harbor Express", ko: "항구 특송" }) },
              ],
              errors: { valueMissing: f.text({ en: "Choose a courier", ko: "택배사를 골라 주세요" }) },
            },
            {
              name: "alertEmail",
              kind: "text",
              label: f.text({ en: "Email for delivery problems", ko: "배송 문제 알림 이메일" }),
              required: true,
              pattern: "[^\\s@]+@[^\\s@]+\\.[^\\s@]+",
              errors: {
                valueMissing: f.text({ en: "Enter an email for delivery problems", ko: "배송 문제 알림 이메일을 입력해 주세요" }),
                patternMismatch: f.text({ en: "Enter an email like name@example.com", ko: "name@example.com처럼 입력해 주세요" }),
              },
            },
          ],
        },
      ],
    },
    {
      id: "contract",
      title: f.text({ en: "Contract", ko: "계약 정보" }),
      sections: [
        {
          id: "contract",
          legend: f.text({ en: "Your contract with the courier", ko: "택배사와의 계약" }),
          fields: [
            {
              name: "customerCode",
              kind: "text",
              label: f.text({ en: "Customer code", ko: "고객 코드" }),
              required: true,
              errors: { valueMissing: f.text({ en: "Enter the customer code", ko: "고객 코드를 입력해 주세요" }) },
            },
            {
              name: "apiKey",
              kind: "text",
              label: f.text({ en: "API key", ko: "API 키" }),
              required: true,
              errors: { valueMissing: f.text({ en: "Enter the API key", ko: "API 키를 입력해 주세요" }) },
            },
          ],
        },
      ],
    },
    {
      id: "origin",
      title: f.text({ en: "Origin and options", ko: "출고지와 옵션" }),
      sections: [
        {
          id: "origin",
          legend: f.text({ en: "Where parcels leave from", ko: "출고지" }),
          fields: [
            {
              name: "senderName",
              kind: "text",
              label: f.text({ en: "Sender name", ko: "보내는 사람" }),
              required: true,
              errors: { valueMissing: f.text({ en: "Enter the sender name", ko: "보내는 사람을 입력해 주세요" }) },
            },
            {
              name: "origin",
              kind: "text",
              label: f.text({ en: "Pickup address", ko: "출고지 주소" }),
              required: true,
              errors: { valueMissing: f.text({ en: "Enter the pickup address", ko: "출고지 주소를 입력해 주세요" }) },
            },
            {
              name: "boxSize",
              kind: "select",
              label: f.text({ en: "Default box", ko: "기본 상자" }),
              placeholder: f.text({ en: "Choose a box", ko: "상자 선택" }),
              required: true,
              options: [
                { value: "s", label: f.text({ en: "Small", ko: "소형" }) },
                { value: "m", label: f.text({ en: "Medium", ko: "중형" }) },
              ],
              errors: { valueMissing: f.text({ en: "Choose a default box", ko: "기본 상자를 골라 주세요" }) },
            },
          ],
        },
      ],
    },
  ],
  initialValues: { carrier: "", alertEmail: "", customerCode: "", apiKey: "", senderName: "", origin: "", boxSize: "m" },
  draft: { resumeAt: "first-unfinished" },
  review: {
    title: f.text({ en: "Review and connect", ko: "확인하고 연결" }),
    show: { apiKey: (value) => f.text({ en: `Ends in ${String(value).slice(-4)}`, ko: `끝 네 자리 ${String(value).slice(-4)}` }) },
  },
  submit: { label: f.text({ en: "Connect courier", ko: "택배사 연결하기" }), pending: f.text({ en: "Connecting…", ko: "연결하는 중…" }) },
  done: {
    title: f.text({ en: "Courier connected", ko: "택배사를 연결했어요" }),
    description: f.text({ en: "New orders can now print labels.", ko: "이제 새 주문에서 운송장을 출력할 수 있어요." }),
    next: f.text({ en: ["Print a test label from any order."], ko: ["아무 주문에서나 시험 운송장을 출력해 보세요."] }),
    action: f.text({ en: "Go to orders", ko: "주문으로 가기" }),
  },
  identity: [],
});

export const samplesIn = (f: Format) => ({
  complete: {
    carrier: "swift",
    alertEmail: email(f),
    customerCode: "BSG-20931",
    apiKey: "sk_test_9f2c41aa77d0",
    senderName: f.text({ en: "Brightside Goods", ko: "브라이트사이드" }),
    origin: f.text({ en: "12 Dock Road, Unit 4", ko: "성수이로 113 3층" }),
    boxSize: "m",
  } satisfies CourierSetup,
  longest: {
    senderName: f.text({ en: "Brightside Goods warehouse and returns desk, east wing", ko: "브라이트사이드굿즈물류센터동관반품데스크" }),
  } satisfies Partial<CourierSetup>,
  longTitles: f.text({
    en: ["Courier and delivery problem alerts", "Contract code and API key from the courier", "Pickup address and default box", "Review everything and connect"],
    ko: ["택배사와 배송 문제 알림", "택배사에서 받은 계약 코드와 API 키", "출고지 주소와 기본 상자", "모두 확인하고 연결하기"],
  }),
  invalid: { name: "alertEmail", value: "shipping@" },
  changed: { name: "alertEmail", value: email(f) },
  refused: {
    name: "customerCode",
    message: f.text({ en: "The courier doesn't know this customer code. Check it against your contract", ko: "택배사에 없는 고객 코드예요. 계약서와 맞는지 확인해 주세요" }),
  },
  draft: {
    values: { carrier: "swift", alertEmail: email(f), customerCode: "BSG-20931" },
    step: "origin",
    savedAt: new Date(2027, 2, 1, 9, 0),
  } satisfies WizardDraft<CourierSetup>,
}) as const;
