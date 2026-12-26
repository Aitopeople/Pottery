import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Bar, BarChart } from "recharts";
import { describe, expect, it } from "vitest";
import { ChartContainer } from "@/components/ui/chart";

function view(visits: number, withValues = true) {
  const data = [{ day: "월", visits }];
  return (
    <ChartContainer aria-label="방문자 수" alternative={withValues ? {
      label: "요일별 값 보기",
      content: <ul>{data.map(row => <li key={row.day}>{row.day} {row.visits}명</li>)}</ul>,
    } : undefined}>
      <BarChart data={data}><Bar dataKey="visits" isAnimationActive={false} /></BarChart>
    </ChartContainer>
  );
}

describe("ChartContainer keyboard access without a measured plot", () => {
  it("reveals the current series, keeps focus during an update and closes with Space", async () => {
    const user = userEvent.setup();
    const { rerender } = render(view(23));
    const trigger = screen.getByRole("button", { name: "요일별 값 보기" });
    expect(screen.getByRole("figure", { name: "방문자 수" })).toBeTruthy();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("list")).toBeNull();
    await user.tab();
    expect(document.activeElement).toBe(trigger);
    await user.keyboard("{Enter}");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("listitem").textContent).toBe("월 23명");
    rerender(view(45));
    expect(screen.getByRole("listitem").textContent).toBe("월 45명");
    expect(document.activeElement).toBe(trigger);
    await user.keyboard(" ");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("listitem")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("does not offer an empty action for a chart without alternative content", () => {
    render(view(23, false));
    expect(screen.getByRole("figure", { name: "방문자 수" })).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
