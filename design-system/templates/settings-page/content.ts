import { sample } from "@/lib/sample";
import type { SettingsContent } from "./parts/types";

/*
 * The example domain: an online store's details and the order notices it gets. This is the only file
 * that knows it. To make the page yours, rewrite this file with your own settings: whose they are, the
 * groups, each field with its rules and help, and the saved values. A value the brief does not give is
 * asked about or marked as an assumption, never copied from here.
 */

export interface StoreSettings {
  storeName: string;
  email: string;
  phone: string;
  notifyNewOrder: boolean;
  notifyLowStock: boolean;
  lowStockThreshold: number;
}

/** The saved values the page is built for. */
export type Values = StoreSettings;

export const content: SettingsContent<StoreSettings> = {
  title: sample({ en: "Store settings", ko: "스토어 설정" }),
  description: sample({ en: "Your store's details and the notices you get about orders.", ko: "스토어 정보와 주문 알림을 바꿀 수 있어요." }),
  sections: [
    {
      id: "store",
      legend: sample({ en: "Store details", ko: "스토어 정보" }),
      fields: [
        {
          name: "storeName",
          kind: "text",
          label: sample({ en: "Store name", ko: "스토어 이름" }),
          description: sample({ en: "Shown at the top of your store and on receipts. Up to 40 characters.", ko: "스토어 맨 위와 영수증에 보여요. 40자까지 쓸 수 있어요." }),
          required: true,
          maxLength: 40,
          errors: { valueMissing: sample({ en: "Enter a store name", ko: "스토어 이름을 입력해 주세요" }) },
        },
        {
          name: "email",
          kind: "email",
          label: sample({ en: "Contact email", ko: "대표 이메일" }),
          description: sample({ en: "Order and settlement notices go to this address.", ko: "주문과 정산 알림을 이 주소로 보내요." }),
          required: true,
          autoComplete: "email",
          errors: {
            valueMissing: sample({ en: "Enter an email address", ko: "이메일 주소를 입력해 주세요" }),
            typeMismatch: sample({ en: "Enter the whole address, like name@store.com", ko: "name@store.com처럼 전체 주소를 입력해 주세요" }),
          },
        },
        {
          name: "phone",
          kind: "tel",
          label: sample({ en: "Customer service phone", ko: "고객센터 전화번호" }),
          description: sample({ en: "Optional. Shown to customers on the order page.", ko: "선택 사항이에요. 고객이 주문 페이지에서 볼 수 있어요." }),
          autoComplete: "tel",
          pattern: "[0-9\\-]{9,13}",
          errors: { patternMismatch: sample({ en: "Enter digits and hyphens only, like 02-1234-5678", ko: "02-1234-5678처럼 숫자와 하이픈만 입력해 주세요" }) },
        },
      ],
    },
    {
      id: "notifications",
      legend: sample({ en: "Order notifications", ko: "주문 알림" }),
      description: sample({ en: "Notices go to the contact email above.", ko: "알림은 위의 대표 이메일로 보내요." }),
      fields: [
        { name: "notifyNewOrder", kind: "checkbox", label: sample({ en: "Email me when an order comes in", ko: "새 주문이 들어오면 이메일 받기" }) },
        { name: "notifyLowStock", kind: "checkbox", label: sample({ en: "Email me when a product is running out", ko: "재고가 얼마 남지 않으면 이메일 받기" }) },
        {
          name: "lowStockThreshold",
          kind: "number",
          label: sample({ en: "Running out means fewer than", ko: "재고 부족 기준" }),
          description: sample({ en: "Units left of one product, from 1 to 999.", ko: "상품 하나에 남은 수량이에요. 1~999 사이로 정해요." }),
          required: true,
          min: 1,
          max: 999,
          errors: {
            valueMissing: sample({ en: "Enter a number from 1 to 999", ko: "1~999 사이의 숫자를 입력해 주세요" }),
            rangeUnderflow: sample({ en: "Enter 1 or more", ko: "1 이상으로 입력해 주세요" }),
            rangeOverflow: sample({ en: "Enter 999 or less", ko: "999 이하로 입력해 주세요" }),
          },
        },
      ],
    },
  ],
  values: {
    storeName: sample({ en: "Hanbit Coffee Roasters, Seongsu", ko: "한빛커피로스터스 성수점" }),
    email: "orders@hanbitcoffee.kr",
    phone: "02-6952-1048",
    notifyNewOrder: true,
    notifyLowStock: false,
    lowStockThreshold: 5,
  },
};

/** For the stories: the worst real values, a typed value a field refuses, a change, and a value only the server refuses. */
export const samples = {
  /** The longest values a store can have: a 40-character name, a long address. */
  longest: {
    storeName: sample({ en: "Hanbit Specialty Coffee Roasters Seongsu", ko: "한빛스페셜티커피로스터스성수본점과서울숲직영매장" }),
    email: "customer.service.and.settlement@hanbitspecialtycoffee-roasters.co.kr",
  } satisfies Partial<StoreSettings>,
  /** An email typed without its @. */
  invalid: { name: "email", value: "orders.hanbitcoffee.kr" },
  /** A new store name, typed before saving. */
  changed: { name: "storeName", value: sample({ en: "Hanbit Coffee Roasters, Seoul Forest", ko: "한빛커피로스터스 서울숲점" }) },
  /** Another store already uses this email. */
  refused: {
    name: "email",
    message: sample({
      en: "Another store already uses this email. Enter a different one",
      ko: "다른 스토어가 이미 쓰는 이메일이에요. 다른 이메일을 입력해 주세요",
    }),
  },
} as const;
