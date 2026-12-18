import * as React from "react";
import { sample } from "@/lib/sample";
import { RouteTransition, routeTransition } from "./route-transition";

export default {
  title: "Recipes/Route transition",
  tags: ["immersive"],
};

type PageId = "overview" | "orders" | "settings";

const pages = (): Record<PageId, { label: string; title: string; body: string }> =>
  sample({
    en: {
      overview: { label: "Overview", title: "Overview", body: "Orders, revenue and returns for this week at a glance." },
      orders: { label: "Orders", title: "Orders", body: "128 orders are waiting to ship. The oldest came in yesterday at 9:12." },
      settings: { label: "Settings", title: "Settings", body: "Shipping regions, tax and the people who can see this store." },
    },
    ko: {
      overview: { label: "개요", title: "개요", body: "이번 주의 주문, 매출, 반품을 한눈에 본다." },
      orders: { label: "주문", title: "주문", body: "배송을 기다리는 주문이 128건이다. 가장 오래된 주문은 어제 9시 12분에 들어왔다." },
      settings: { label: "설정", title: "설정", body: "배송 지역, 세금, 이 스토어를 볼 수 있는 사람을 정한다." },
    },
  });

const IDS: PageId[] = ["overview", "orders", "settings"];

/**
 * A small app shell: a side navigation of links and a page frame. A link navigates the way a router does,
 * inside `startTransition`, so React runs the view transition; `helper` navigates with `routeTransition()`
 * instead, the path for React before 19.3.
 */
function Shell(props: { helper?: boolean }) {
  const [page, setPage] = React.useState<PageId>("overview");
  const copy = pages();
  const go = (next: PageId) => {
    if (props.helper) void routeTransition(() => setPage(next));
    else React.startTransition(() => setPage(next));
  };
  const content = (
    <>
      <h1 className="text-heading-lg font-bold text-fg">{copy[page].title}</h1>
      <p className="text-body-md text-fg-subtle">{copy[page].body}</p>
    </>
  );
  return (
    <div className="flex w-full max-w-(--container-md) gap-xl">
      <nav aria-label={sample({ en: "Store", ko: "스토어" })} className="flex w-1/3 flex-col gap-3xs">
        {IDS.map((id) => (
          <a tabIndex={0}
            key={id}
            href={`#${id}`}
            aria-current={id === page ? "page" : undefined}
            onClick={(e) => {
              e.preventDefault();
              go(id);
            }}
            className="flex h-control-md items-center rounded-md px-sm text-body-sm font-medium text-fg-subtle outline-focus hover:bg-surface-subtle hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 aria-[current=page]:bg-surface-muted aria-[current=page]:text-fg"
          >
            {copy[id].label}
          </a>
        ))}
      </nav>
      <main className="flex flex-1 flex-col gap-sm">
        {props.helper ? (
          <div data-route={page} className="flex flex-col gap-sm">
            {content}
          </div>
        ) : (
          <RouteTransition routeKey={page} className="flex flex-col gap-sm">
            {content}
          </RouteTransition>
        )}
      </main>
    </div>
  );
}

const orders = () => pages().orders.label;

export const Default = { render: () => <Shell /> };

/** After a click on Orders: the Orders page has faded in, and focus is on its heading. */
export const Navigate = {
  render: () => <Shell />,
  flow: () => [{ click: { role: "link", name: orders() } }],
};

/** The same from the keyboard: Tab to Orders, Enter. Focus lands on the new heading, not back at the top. */
export const Keyboard = {
  render: () => <Shell />,
  keyboardFlow: () => [
    { press: "Tab" }, { expectFocus: { role: "link", name: pages().overview.label } },
    { press: "Tab" }, { expectFocus: { role: "link", name: orders() } },
    { press: "Enter" }, { waitFor: { role: "heading", name: orders() } },
    { expectFocus: { role: "heading", name: orders() } },
  ],
  flow: () => [{ press: "Tab" }, { press: "Tab" }, { press: "Enter" }],
};

/** `routeTransition()`, for React before 19.3: the whole page cross-fades, and focus moves the same way. */
export const Helper = {
  render: () => <Shell helper />,
  flow: () => [{ click: { role: "link", name: orders() } }],
};

/**
 * Sets `data-motion="reduce"` on `<html>` while it is shown: the transition's pseudo-elements inherit from
 * `<html>` only, so that is where reduced motion has to be. The page cross-fades without rising.
 */
function ReduceOnRoot({ children }: { children: React.ReactNode }) {
  React.useLayoutEffect(() => {
    const root = document.documentElement;
    const before = root.getAttribute("data-motion");
    root.setAttribute("data-motion", "reduce");
    return () => {
      if (before === null) root.removeAttribute("data-motion");
      else root.setAttribute("data-motion", before);
    };
  }, []);
  return <div data-motion="reduce">{children}</div>;
}

/** Under reduced motion the new page cross-fades in place, and focus still moves to its heading. */
export const ReducedMotion = {
  render: () => (
    <ReduceOnRoot>
      <Shell />
    </ReduceOnRoot>
  ),
  flow: () => [{ click: { role: "link", name: orders() } }],
};
