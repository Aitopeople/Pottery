import type { ComponentType } from "react";
import { ToastProvider } from "@/components/ui/toast";
import { sample } from "@/lib/sample";
import { SettingsPage, type SaveSettings } from "./page";
import type { StoreSettings } from "./parts/StoreSettingsFields";

/** The app's ToastProvider, which the saved notice needs. A product wraps the app in it once. */
const withToasts = (Story: ComponentType) => (
  <ToastProvider labels={sample({ en: undefined, ko: { close: "닫기", viewport: "알림" } })}>
    <Story />
  </ToastProvider>
);

/** Stand-in services: one that answers, one that never answers, one that fails, one that refuses the email. */
const saves: Record<"ok" | "never" | "fails" | "emailTaken", SaveSettings> = {
  ok: () => Promise.resolve(),
  never: () => new Promise(() => {}),
  fails: () => Promise.reject(new Error("offline")),
  emailTaken: () =>
    Promise.resolve({
      errors: {
        email: sample({
          en: "Another store already uses this email. Enter a different one",
          ko: "다른 스토어가 이미 쓰는 이메일이에요. 다른 이메일을 입력해 주세요",
        }),
      },
    }),
};

const settings: StoreSettings = {
  storeName: sample({ en: "Hanbit Coffee Roasters, Seongsu", ko: "한빛커피로스터스 성수점" }),
  email: "orders@hanbitcoffee.kr",
  phone: "02-6952-1048",
  notifyNewOrder: true,
  notifyLowStock: false,
  lowStockThreshold: 5,
};

export default {
  title: "Templates/Settings page",
  component: SettingsPage,
  decorators: [withToasts],
  args: { settings, save: saves.ok },
};

export const Default = {};

/** The saved values are on their way: the real legends over Skeleton fields, and no save button yet. */
export const Loading = { args: { settings: undefined, status: "loading" } };

/** The saved values could not be loaded: what happened, and Try again. */
export const LoadError = { args: { settings: undefined, status: "error" } };

/** The longest values a store can have: a 40-character name, a long address. */
export const LongText = {
  args: {
    settings: {
      ...settings,
      storeName: sample({ en: "Hanbit Specialty Coffee Roasters Seongsu", ko: "한빛스페셜티커피로스터스성수본점과서울숲직영매장" }),
      email: "customer.service.and.settlement@hanbitspecialtycoffee-roasters.co.kr",
    },
  },
};

/** An email typed without its @ is flagged when focus leaves the field, under the field and tied to it. */
export const Invalid = {
  flow: () => [{ fill: { label: sample({ en: "Contact email", ko: "대표 이메일" }), value: "orders.hanbitcoffee.kr" } }, { press: "Tab" }],
};

/** Saving takes a while: the button says so and keeps focus, and every field is locked with its value. */
export const Pending = {
  args: { save: saves.never },
  flow: () => [
    { fill: { label: sample({ en: "Store name", ko: "스토어 이름" }), value: sample({ en: "Hanbit Coffee Roasters, Seoul Forest", ko: "한빛커피로스터스 서울숲점" }) } },
    { click: { role: "button", name: sample({ en: "Save changes", ko: "변경 사항 저장" }) } },
    { waitFor: { role: "button", name: sample({ en: "Saving…", ko: "저장하는 중…" }) } },
  ],
};

/** Saving failed: the error says what happened, and the new store name is still in its field. */
export const SaveFailed = {
  args: { save: saves.fails },
  flow: () => [
    { fill: { label: sample({ en: "Store name", ko: "스토어 이름" }), value: sample({ en: "Hanbit Coffee Roasters, Seoul Forest", ko: "한빛커피로스터스 서울숲점" }) } },
    { click: { role: "button", name: sample({ en: "Save changes", ko: "변경 사항 저장" }) } },
    { waitFor: { role: "alert", name: sample({ en: "Couldn't save your changes", ko: "변경 사항을 저장하지 못했어요" }) } },
  ],
};

/** The server refused the email: its message shows under that field, and focus moves there. */
export const ServerFieldError = {
  args: { save: saves.emailTaken },
  flow: () => [
    { click: { role: "button", name: sample({ en: "Save changes", ko: "변경 사항 저장" }) } },
    { waitFor: { role: "textbox", name: sample({ en: "Contact email", ko: "대표 이메일" }) } },
  ],
};

/** Saved: a toast says so, and the form stays as it is, ready for the next change. */
export const Saved = {
  flow: () => [
    { click: { role: "button", name: sample({ en: "Save changes", ko: "변경 사항 저장" }) } },
    { waitFor: { role: "dialog", name: sample({ en: "Saved your settings", ko: "설정을 저장했어요" }) } },
  ],
};
