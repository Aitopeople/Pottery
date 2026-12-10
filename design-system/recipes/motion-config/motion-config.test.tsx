import * as React from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { MotionConfigContext } from "motion/react";
import { afterEach, describe, expect, it } from "vitest";
import { PotteryMotionConfig } from "./motion-config";

function Probe() {
  const { reducedMotion } = React.useContext(MotionConfigContext);
  return <span data-testid="probe">{reducedMotion}</span>;
}

function Scoped({ reduce }: { reduce?: boolean }) {
  const ref = React.useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} data-motion={reduce ? "reduce" : undefined}>
      <PotteryMotionConfig scope={ref}>
        <Probe />
      </PotteryMotionConfig>
    </div>
  );
}

afterEach(() => {
  delete document.documentElement.dataset.motion;
});

describe("PotteryMotionConfig", () => {
  it('passes "never" when motion is not reduced, so Motion does not read the media query a second time', () => {
    render(<Scoped />);
    expect(screen.getByTestId("probe").textContent).toBe("never");
  });

  it('passes "always" under a data-motion="reduce" ancestor of its scope', () => {
    render(<Scoped reduce />);
    expect(screen.getByTestId("probe").textContent).toBe("always");
  });

  it('follows data-motion="reduce" on <html> while mounted', async () => {
    render(
      <PotteryMotionConfig>
        <Probe />
      </PotteryMotionConfig>,
    );
    expect(screen.getByTestId("probe").textContent).toBe("never");
    act(() => {
      document.documentElement.dataset.motion = "reduce";
    });
    await waitFor(() => expect(screen.getByTestId("probe").textContent).toBe("always"));
  });

  it("renders as reduced on the server, so the first HTML is the final state", () => {
    const html = renderToString(
      <PotteryMotionConfig>
        <Probe />
      </PotteryMotionConfig>,
    );
    expect(html).toContain(">always<");
  });
});
