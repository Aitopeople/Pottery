import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ErrorBoundary } from "@/components/ui/empty-boundary";

it("retries the failed subtree without unmounting its sibling", () => {
  let broken = true;
  function View() { if (broken) throw new Error("test"); return <p>Ready</p>; }
  const log=vi.fn();
  render(<><input defaultValue="Draft"/><ErrorBoundary onError={log} fallback={retry=><button onClick={retry}>Retry</button>}><View/></ErrorBoundary></>);
  const input=screen.getByRole("textbox");
  broken=false;
  fireEvent.click(screen.getByText("Retry"));
  expect(screen.getByText("Ready")).toBeTruthy();
  expect(screen.getByRole("textbox")).toBe(input);
  expect(log).toHaveBeenCalledOnce();
});
