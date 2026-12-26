import * as React from "react";
import { render } from "@testing-library/react";

/** Runs after React has changed the page and before any passive effect: what the browser may paint first. */
function Commit({ onCommit, children }: { onCommit: (text: string) => void; children: React.ReactNode }) {
  React.useLayoutEffect(() => { onCommit(document.body.textContent ?? ""); });
  return children;
}

/** Renders `ui`. `show(next)` renders `next` and answers with the page's text at the first commit. */
export function renderCommits(ui: React.ReactNode) {
  let seen: string[] = [];
  const page = (children: React.ReactNode) => <Commit onCommit={(text) => seen.push(text)}>{children}</Commit>;
  const view = render(page(ui));
  return {
    ...view,
    show(next: React.ReactNode): string {
      seen = [];
      view.rerender(page(next));
      return seen[0];
    },
  };
}
