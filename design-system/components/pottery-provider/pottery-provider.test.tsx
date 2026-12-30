import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { PotteryProvider, useFormat, useLabels } from "@/components/ui/pottery-provider";
import { Stat } from "@/components/ui/stat";
import { TimeField } from "@/components/ui/time-field";
import { Timeline, TimelineItem } from "@/components/ui/timeline";

// 01:30 on the 23rd in Seoul, still the 22nd in UTC.
const paidAt = Date.UTC(2026, 11, 22, 16, 30);
const screenOf = (
  <>
    <Stat label="매출" value={48200000} previous={48200000} format="currency" />
    <Timeline label="기록">
      <TimelineItem time={paidAt}>결제</TimelineItem>
    </Timeline>
    <TimeField aria-label="시각" defaultValue="14:30" />
    <DateRangePicker aria-label="기간" defaultValue={{ from: new Date(2026, 11, 1), to: new Date(2026, 11, 9) }} />
  </>
);

/** The markup a server sends: it has no page to read a language from. */
function serverHtml(node: React.ReactNode): string {
  const lang = document.documentElement.lang;
  document.documentElement.lang = "";
  try {
    return renderToString(node);
  } finally {
    document.documentElement.lang = lang;
  }
}

async function hydrate(node: React.ReactNode) {
  const host = document.createElement("div");
  host.innerHTML = serverHtml(node);
  document.body.append(host);
  const first = host.textContent ?? "";
  const onRecoverableError = vi.fn();
  const root = await act(async () => hydrateRoot(host, node, { onRecoverableError }));
  const text = host.textContent ?? "";
  await act(async () => root.unmount());
  host.remove();
  return { first, text, errors: onRecoverableError.mock.calls.length };
}

afterEach(() => {
  document.documentElement.lang = "";
  vi.unstubAllGlobals();
});

it("writes the same money, time and labels on the server and in the browser", async () => {
  document.documentElement.lang = "ko";
  const { first, text, errors } = await hydrate(
    <PotteryProvider locale="ko" timeZone="Asia/Seoul">
      {screenOf}
    </PotteryProvider>,
  );
  expect(errors).toBe(0);
  expect(first).toBe(text);
  expect(first).toContain("48,200,000원");
  expect(first).toContain("12월 23일 (수) 오전 1:30");
  expect(first).toContain("변화 없음");
  expect(first).toContain("2026. 12. 1. ~ 2026. 12. 9.");
});

it("follows the page's language without a provider, after hydrating what the server sent", async () => {
  document.documentElement.lang = "ko";
  const { first, text, errors } = await hydrate(screenOf);
  expect(errors).toBe(0);
  expect(first).toContain("₩48,200,000");
  expect(first).toContain("Tue, Dec 22, 4:30");
  expect(text).toContain("48,200,000원");
});

it("changes only what a nested provider is given, and lets a prop win", () => {
  const Now = ({ timeZone }: { timeZone?: string }) => <p>{useFormat({ timeZone }).dateTime(paidAt)}</p>;
  render(
    <PotteryProvider locale="ko" timeZone="Asia/Seoul">
      <PotteryProvider timeZone="America/New_York">
        <Now />
        <Now timeZone="UTC" />
      </PotteryProvider>
    </PotteryProvider>,
  );
  expect(screen.getByText("12월 22일 (화) 오전 11:30")).toBeTruthy();
  expect(screen.getByText("12월 22일 (화) 오후 4:30")).toBeTruthy();
});

it("never moves a calendar date to another day", () => {
  const Day = () => <p>{useFormat().day(new Date(2026, 11, 9))}</p>;
  for (const timeZone of ["Pacific/Kiritimati", "UTC", "Pacific/Pago_Pago"]) {
    const { unmount } = render(
      <PotteryProvider locale="ko" timeZone={timeZone}>
        <Day />
      </PotteryProvider>,
    );
    expect(screen.getByText("2026년 12월 9일")).toBeTruthy();
    unmount();
  }
});

it("writes in the preview's language over the provider's", () => {
  vi.stubGlobal("__POTTERY_LOCALE__", "en");
  render(
    <PotteryProvider locale="ko">
      <Stat label="Revenue" value={1000} format="currency" />
    </PotteryProvider>,
  );
  expect(screen.getByText("₩1,000")).toBeTruthy();
});

it("keeps a built-in label when the caller's entry is undefined", () => {
  const Label = () => <p>{useLabels({ en: { close: "Close" }, ko: { close: "닫기" } }, { close: undefined }).close}</p>;
  render(<Label />);
  expect(screen.getByText("Close")).toBeTruthy();
});

it("updates inherited document language while an explicit subtree stays fixed", async () => {
  function Word() { return <span>{useLabels({ en: { word: "Save" }, ko: { word: "저장" } }).word}</span>; }
  document.documentElement.lang = "en";
  render(<><Word /><PotteryProvider locale="en"><Word /></PotteryProvider></>);
  expect(screen.getAllByText("Save")).toHaveLength(2);
  await act(async () => { document.documentElement.lang = "ko"; });
  expect(screen.getAllByText("Save")).toHaveLength(1);
  expect(screen.getByText("저장")).toBeTruthy();
});
