import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it } from "vitest";
import { ToastProvider } from "@/components/ui/toast";
import { SettingsPage } from "./page";

afterEach(() => {
  cleanup();
  document.documentElement.lang = "";
});

it("writes a product's Korean page in Korean, the messages after a refused save too", async () => {
  document.documentElement.lang = "ko";
  const user = userEvent.setup();
  render(<ToastProvider><SettingsPage /></ToastProvider>);
  const name = screen.getByRole("textbox", { name: /작업 공간 이름/ });
  await user.clear(name);
  await user.click(screen.getByRole("button", { name: "변경 사항 저장" }));
  const text = document.body.textContent!;
  for (const ko of ["작업 공간 설정", "대표 이메일", "작업 공간 이름을 입력해 주세요"]) expect(text).toContain(ko);
  expect(text.match(/\b(Workspace|Settings?|Save|Email|Enter|Contact|Notifications?|Optional|Required|changes?)\b/gi)).toBeNull();
});
