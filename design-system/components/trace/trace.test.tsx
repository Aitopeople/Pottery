import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Trace, type TraceStep } from "@/components/ui/trace";

const steps: TraceStep[] = [
  { title: "주문 목록 조회", status: "done", duration: "0.4s", detail: "GET /orders?status=delayed → 4건" },
  { title: "물류센터 출고 기록 확인", status: "done", duration: "1.2s" },
  { title: "안내 문자 발송 실패", status: "error", detail: "SMS 게이트웨이 응답 없음" },
];

describe("Trace keyboard", () => {
  it("tabs between steps with details and skips the others", async () => {
    const user = userEvent.setup();
    render(<Trace steps={steps} />);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /주문 목록 조회/ }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /안내 문자 발송 실패/ }));
  });

  it("opens a step with Enter, closes it with Space, and keeps one step open at a time", async () => {
    const user = userEvent.setup();
    render(<Trace steps={steps} />);
    const first = screen.getByRole("button", { name: /주문 목록 조회/ });
    const last = screen.getByRole("button", { name: /안내 문자 발송 실패/ });
    expect(first.getAttribute("aria-expanded")).toBe("false");

    await user.tab();
    await user.keyboard("{Enter}");
    expect(first.getAttribute("aria-expanded")).toBe("true");
    expect(screen.queryByText("GET /orders?status=delayed → 4건")).not.toBeNull();
    expect(document.activeElement).toBe(first);

    await user.keyboard(" ");
    expect(first.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("GET /orders?status=delayed → 4건")).toBeNull();

    await user.keyboard("{Enter}");
    await user.tab();
    await user.keyboard("{Enter}");
    expect(last.getAttribute("aria-expanded")).toBe("true");
    expect(first.getAttribute("aria-expanded")).toBe("false");
  });

  it("names each step's status for screen readers and links an open step to its detail", async () => {
    const user = userEvent.setup();
    render(<Trace steps={[...steps, { title: "담당자 알림", status: "pending" }]} labels={{ error: "실패", pending: "대기" }} />);
    const first = screen.getByRole("button", { name: "주문 목록 조회, Done 0.4s" });
    expect(screen.getByRole("button", { name: "안내 문자 발송 실패, 실패" })).toBeTruthy();
    // Steps without detail are plain text, not disabled buttons.
    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(screen.getByText("물류센터 출고 기록 확인").textContent).toBe("물류센터 출고 기록 확인, Done");
    expect(screen.getByText("담당자 알림").textContent).toBe("담당자 알림, 대기");

    expect(first.hasAttribute("aria-controls")).toBe(false);
    await user.click(first);
    const detail = screen.getByText("GET /orders?status=delayed → 4건");
    expect(first.getAttribute("aria-controls")).toBe(detail.id);
  });


  it("starts with one step open through defaultOpen", () => {
    render(<Trace steps={steps} defaultOpen={2} />);
    expect(screen.getByRole("button", { name: /안내 문자 발송 실패/ }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("SMS 게이트웨이 응답 없음")).toBeTruthy();
  });
});
