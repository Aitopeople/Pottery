import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it } from "vitest";
import { ToastProvider } from "@/components/ui/toast";
import { FormPage } from "./page";

afterEach(() => {
  cleanup();
  document.documentElement.lang = "";
});

it("writes Korean text, errors and dates on a product's Korean page", async () => {
  document.documentElement.lang = "ko";
  const { rerender } = render(<ToastProvider><FormPage save={async () => {}} /></ToastProvider>);
  await userEvent.setup().click(screen.getByRole("button", { name: "상품 등록하기" }));
  const text = () => document.body.textContent!;
  for (const ko of ["가격과 재고", "(선택)", "날짜 선택", "반품지 주소", "입력한 내용을 확인해 주세요", "상품명을 입력해 주세요", "취소"]) expect(text()).toContain(ko);
  const record = {
    id: "p-1", name: "리넨 셔츠", category: "clothing", sku: "", description: "가볍고 시원한 리넨 셔츠예요. 찬물에 세탁해 주세요.", price: 29_000, stock: 1,
    taxFree: false, saleDate: "2026-12-15", saleTime: "10:00", returnAddress: { postcode: "", address: "", detail: "" },
  };
  rerender(<ToastProvider><FormPage key="edit" record={record} save={async () => {}} /></ToastProvider>);
  expect(screen.getByRole("heading", { level: 1, name: "상품 수정" })).toBeTruthy();
  expect(text()).toContain("2026. 12. 15.");
  expect(text().match(/\b(Product|Price|Stock|Category|Choose|optional|Cancel|Save|Enter|Dec|AM|PM)\b/g)).toBeNull();
});
