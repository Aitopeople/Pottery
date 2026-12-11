import { sample, sampleLocale } from "@/lib/sample";
import type { WizardContent, WizardDraft, WizardIdentity } from "./parts/types";

/*
 * The example domain: a seller setting up payouts (who the business is, the account it is paid into, how often it
 * is paid, then a review before applying). This is the only file that knows it. To make the page yours, rewrite
 * this file: what the task sets up and what happens once it is sent, its steps with their fields, rules and
 * messages, what the values start with, and how a value reads on the review. A step, rule or message the brief
 * does not give is asked about or marked as an assumption, never copied from here.
 */

export interface PayoutSetup {
  /** The business's registered name. */
  legalName: string;
  /** `""` until one is chosen. */
  businessType: string;
  /** Where notices about payouts go. */
  contactEmail: string;
  /** Digits only. Korean sellers give their business registration number; the English example has no such field. */
  businessNumber: string;
  /** `""` until one is chosen. */
  bank: string;
  /** Digits, hyphens allowed. */
  accountNumber: string;
  accountHolder: string;
  /** `weekly`, `twice-monthly` or `monthly`. */
  frequency: string;
  /** What the bank statement shows for each payout; optional. */
  statementName: string;
}

/** The values the page is built for. */
export type Values = PayoutSetup;

// Addresses and numbers are not text to translate: chosen by language, never pseudo-translated.
const korean = sampleLocale() === "ko";
const email = korean ? "jeongsan@gaon-studio.example" : "payouts@alder-studio.example";
const accountNumber = korean ? "110-482-907731" : "40091827731";

/** A Korean seller gives a business registration number with its details: the part shows only in the Korean example. */
const identity: WizardIdentity<PayoutSetup>[] = sample({
  en: [],
  ko: [
    {
      step: "business",
      section: "business",
      name: "businessNumber",
      label: "사업자등록번호",
      required: true,
      errors: { valueMissing: "사업자등록번호를 입력해 주세요", invalid: "올바른 사업자등록번호가 아니에요. 사업자등록증과 맞는지 확인해 주세요" },
    },
  ],
});

export const content: WizardContent<PayoutSetup> = {
  task: {
    title: sample({ en: "Set up payouts", ko: "정산 계좌 등록" }),
    description: sample({ en: "Tell us who the business is and where to pay it. It takes about 5 minutes.", ko: "사업자 정보와 정산받을 계좌를 등록해요. 5분쯤 걸려요." }),
    outcome: sample({
      en: "When you apply, we check these details within 1–2 business days and email you the result. Payouts start once the check passes.",
      ko: "신청하면 영업일 기준 1~2일 안에 정보를 확인하고 결과를 이메일로 알려 드려요. 확인이 끝나면 정산이 시작돼요.",
    }),
  },
  steps: [
    {
      id: "business",
      title: sample({ en: "Business details", ko: "사업자 정보" }),
      description: sample({ en: "As they appear on the business's registration.", ko: "사업자등록증에 적힌 대로 입력해 주세요." }),
      sections: [
        {
          id: "business",
          legend: sample({ en: "The business", ko: "사업자" }),
          fields: [
            {
              name: "legalName",
              kind: "text",
              label: sample({ en: "Registered business name", ko: "상호" }),
              required: true,
              maxLength: 60,
              autoComplete: "organization",
              errors: {
                valueMissing: sample({ en: "Enter the registered business name", ko: "상호를 입력해 주세요" }),
                tooLong: sample({ en: "Enter a business name of 60 characters or fewer", ko: "상호를 60자 이하로 입력해 주세요" }),
              },
            },
            {
              name: "businessType",
              kind: "select",
              label: sample({ en: "Business type", ko: "사업자 유형" }),
              placeholder: sample({ en: "Choose a type", ko: "유형 선택" }),
              required: true,
              options: sample({
                en: [
                  { value: "sole", label: "Sole proprietor" },
                  { value: "company", label: "Company" },
                ],
                ko: [
                  { value: "sole", label: "개인사업자" },
                  { value: "company", label: "법인사업자" },
                ],
              }),
              errors: { valueMissing: sample({ en: "Choose the business type", ko: "사업자 유형을 골라 주세요" }) },
            },
            {
              name: "contactEmail",
              kind: "text",
              label: sample({ en: "Email for payout notices", ko: "정산 알림 받을 이메일" }),
              description: sample({ en: "We send the result of the check and each payout's statement here.", ko: "확인 결과와 정산 내역을 이 주소로 보내요." }),
              required: true,
              maxLength: 254,
              pattern: "[^\\s@]+@[^\\s@]+\\.[^\\s@]+",
              autoComplete: "email",
              errors: {
                valueMissing: sample({ en: "Enter an email address for payout notices", ko: "정산 알림 받을 이메일을 입력해 주세요" }),
                patternMismatch: sample({ en: "Enter an email address like name@example.com", ko: "name@example.com처럼 이메일 주소를 입력해 주세요" }),
              },
            },
          ],
        },
      ],
    },
    {
      id: "account",
      title: sample({ en: "Payout account", ko: "정산 계좌" }),
      description: sample({ en: "Payouts are paid into this account. It has to be in the business's name.", ko: "정산금이 이 계좌로 들어와요. 사업자 명의의 계좌여야 해요." }),
      sections: [
        {
          id: "bank",
          legend: sample({ en: "Bank account", ko: "입금 계좌" }),
          fields: [
            {
              name: "bank",
              kind: "select",
              label: sample({ en: "Bank", ko: "은행" }),
              placeholder: sample({ en: "Choose a bank", ko: "은행 선택" }),
              required: true,
              options: sample({
                en: [
                  { value: "alder", label: "Alder Bank" },
                  { value: "birch", label: "Birch Savings" },
                  { value: "cedar", label: "Cedar Trust" },
                  { value: "linden", label: "Linden Credit Union" },
                ],
                ko: [
                  { value: "alder", label: "가람은행" },
                  { value: "birch", label: "나래은행" },
                  { value: "cedar", label: "다온은행" },
                  { value: "linden", label: "새벽저축은행" },
                ],
              }),
              errors: { valueMissing: sample({ en: "Choose the bank", ko: "은행을 골라 주세요" }) },
            },
            {
              name: "accountNumber",
              kind: "text",
              label: sample({ en: "Account number", ko: "계좌번호" }),
              description: sample({ en: "Digits only; hyphens are fine.", ko: "숫자만 입력해요. 하이픈은 있어도 괜찮아요." }),
              required: true,
              maxLength: 20,
              pattern: "[0-9][0-9\\-]{5,19}",
              autoComplete: "off",
              errors: {
                valueMissing: sample({ en: "Enter the account number", ko: "계좌번호를 입력해 주세요" }),
                patternMismatch: sample({ en: "Enter the account number in digits, at least 6", ko: "계좌번호를 숫자로 6자리 이상 입력해 주세요" }),
              },
            },
            {
              name: "accountHolder",
              kind: "text",
              label: sample({ en: "Account holder", ko: "예금주" }),
              description: sample({ en: "The name the bank has for the account, usually the business name.", ko: "은행에 등록된 계좌 주인의 이름이에요. 보통 상호와 같아요." }),
              required: true,
              maxLength: 60,
              errors: { valueMissing: sample({ en: "Enter the account holder's name", ko: "예금주를 입력해 주세요" }) },
            },
          ],
        },
      ],
    },
    {
      id: "schedule",
      title: sample({ en: "Payout schedule", ko: "정산 주기" }),
      sections: [
        {
          id: "timing",
          legend: sample({ en: "When you're paid", ko: "지급 시기" }),
          fields: [
            {
              name: "frequency",
              kind: "select",
              label: sample({ en: "How often", ko: "지급 주기" }),
              description: sample({ en: "Sales up to the day before are paid on each payout day.", ko: "지급일 전날까지의 판매 금액을 지급일마다 보내 드려요." }),
              placeholder: sample({ en: "Choose how often", ko: "주기 선택" }),
              required: true,
              options: sample({
                en: [
                  { value: "weekly", label: "Every week, on Wednesday" },
                  { value: "twice-monthly", label: "Twice a month, on the 1st and the 16th" },
                  { value: "monthly", label: "Once a month, on the 1st" },
                ],
                ko: [
                  { value: "weekly", label: "매주 수요일" },
                  { value: "twice-monthly", label: "매월 1일과 16일" },
                  { value: "monthly", label: "매월 1일" },
                ],
              }),
              errors: { valueMissing: sample({ en: "Choose how often you're paid", ko: "지급 주기를 골라 주세요" }) },
            },
            {
              name: "statementName",
              kind: "text",
              label: sample({ en: "Name on bank statements", ko: "통장 표시 이름" }),
              description: sample({ en: "What your bank statement shows for each payout. Up to 12 letters, digits or spaces.", ko: "통장에 찍히는 입금자 이름이에요. 한글, 영문, 숫자로 12자까지 써요." }),
              maxLength: 12,
              pattern: korean ? "[가-힣A-Za-z0-9 ]+" : "[A-Za-z0-9 ]+",
              autoComplete: "off",
              errors: {
                tooLong: sample({ en: "Use 12 characters or fewer", ko: "12자 이하로 입력해 주세요" }),
                patternMismatch: sample({ en: "Use only letters, digits and spaces", ko: "한글, 영문, 숫자, 띄어쓰기만 입력해 주세요" }),
              },
            },
          ],
        },
      ],
    },
  ],
  initialValues: {
    legalName: "",
    businessType: "",
    contactEmail: "",
    businessNumber: "",
    bank: "",
    accountNumber: "",
    accountHolder: "",
    frequency: "monthly",
    statementName: "",
  },
  draft: { resumeAt: "first-unfinished" },
  review: {
    title: sample({ en: "Review", ko: "확인" }),
    description: sample({ en: "Check everything once more. Edit takes you to the step, and back here after.", ko: "모든 내용을 한 번 더 확인해 주세요. 수정을 누르면 그 단계로 갔다가 여기로 돌아와요." }),
    show: {
      // The review shows enough to recognise the account, not the whole number.
      accountNumber: (value) => {
        const digits = String(value).replace(/\D/g, "");
        return sample({ en: `Ending in ${digits.slice(-4)}`, ko: `끝자리 ${digits.slice(-4)}` });
      },
    },
  },
  submit: { label: sample({ en: "Apply for payouts", ko: "정산 신청하기" }), pending: sample({ en: "Applying…", ko: "신청하는 중…" }) },
  done: {
    title: sample({ en: "Payout application received", ko: "정산 신청을 받았어요" }),
    description: sample({
      en: "We'll check the details within 1–2 business days and email you the result.",
      ko: "영업일 기준 1~2일 안에 정보를 확인하고 결과를 이메일로 알려 드려요.",
    }),
    next: sample({
      en: ["Your first payout follows the schedule you chose, once the check passes.", "Until then, sales keep coming in as usual."],
      ko: ["확인이 끝나면 고른 주기에 맞춰 첫 정산금이 들어와요.", "그동안에도 판매는 평소처럼 이어져요."],
    }),
    action: sample({ en: "Back to the dashboard", ko: "대시보드로 돌아가기" }),
  },
  identity,
};

/** For the stories: every step filled, the longest values, a typed value a field refuses, a change, a refusal and a saved draft. */
export const samples = {
  /** Every step filled with values that pass, as a seller would enter them. */
  complete: {
    legalName: sample({ en: "Alder Studio Ltd", ko: "가온스튜디오" }),
    businessType: "company",
    contactEmail: email,
    businessNumber: korean ? "3148700007" : "",
    bank: "alder",
    accountNumber,
    accountHolder: sample({ en: "Alder Studio Ltd", ko: "(주)가온스튜디오" }),
    frequency: "monthly",
    // Checked against a pattern, so never pseudo-translated.
    statementName: korean ? "가온스튜디오" : "ALDER STUDIO",
  } satisfies PayoutSetup,
  /** The longest values the steps take. */
  longest: {
    legalName: sample({
      en: "Alder & Linden Handmade Ceramics and Homeware Studio Ltd",
      ko: "가온앤다온핸드메이드도자기생활용품스튜디오주식회사서울성수점",
    }),
    accountHolder: sample({
      en: "Alder & Linden Handmade Ceramics and Homeware Studio Ltd",
      ko: "주식회사가온앤다온핸드메이드도자기생활용품스튜디오",
    }),
    contactEmail: korean ? "jeongsan.dameungja.teamjang@gaon-and-daon-handmade-studio.example" : "payouts.and.statements.team@alder-and-linden-ceramics-studio.example",
  } satisfies Partial<PayoutSetup>,
  /** Step names as long as a real task's can get, for the Stepper and the buttons that name them. */
  longTitles: sample({
    en: ["Business and representative details", "Bank account for incoming payouts", "Payout schedule and statement name", "Review and apply"],
    ko: ["사업자와 대표자 정보 입력하기", "정산금을 받을 은행 계좌 등록하기", "정산 주기와 통장 표시 이름 정하기", "입력한 내용 확인하고 신청하기"],
  }),
  /** An email address cut short, which the field refuses when focus leaves it. */
  invalid: { name: "contactEmail", value: "payouts@" },
  /** A value typed before leaving, or before saving for later. */
  changed: { name: "legalName", value: sample({ en: "Alder Studio Ltd", ko: "가온스튜디오" }) },
  /** The service refuses a value of the first step when the values are sent: only it can check the registry. */
  refused: {
    name: "legalName",
    message: sample({
      en: "This name doesn't match the business registry. Enter it exactly as registered",
      ko: "사업자 등록 정보의 상호와 달라요. 등록된 상호 그대로 입력해 주세요",
    }),
  },
  /** A draft saved two days before: the first step done, the account only half filled. */
  draft: {
    values: {
      legalName: sample({ en: "Alder Studio Ltd", ko: "가온스튜디오" }),
      businessType: "company",
      contactEmail: email,
      businessNumber: korean ? "3148700007" : "",
      bank: "alder",
      frequency: "monthly",
    },
    step: "schedule",
    savedAt: new Date(2026, 11, 9, 16, 20),
  } satisfies WizardDraft<PayoutSetup>,
} as const;
