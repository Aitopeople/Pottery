import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { useTabDismiss } from "@/components/ui/tabs-dismiss";
import { useRef } from "react";

it("restores focus only after a committed removal and skips disabled tabs", () => {
  const request = vi.fn();
  function View({ids}:{ids:string[]}) {
    const fallback = useRef<HTMLButtonElement>(null);
    const {tabProps} = useTabDismiss(ids.map(id=>({id,disabled:id==="b"})), ids[0] ?? null, request, fallback);
    return <><button ref={fallback}>New</button>{ids.map(id=><button key={id} {...tabProps(id)}>{id}</button>)}</>;
  }
  const v = render(<View ids={["a","b","c"]}/>);
  const a = screen.getByText("a");
  a.focus();
  fireEvent.keyDown(a,{key:"Delete"});
  expect(request).toHaveBeenCalledWith("a","c");
  expect(document.activeElement).toBe(a);
  v.rerender(<View ids={["c"]}/>);
  expect(document.activeElement).toBe(screen.getByText("c"));
  v.rerender(<View ids={[]}/>);
  expect(document.activeElement).toBe(screen.getByText("New"));
});
