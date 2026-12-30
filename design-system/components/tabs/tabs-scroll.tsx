import * as React from "react";

/** Keep auxiliary controls outside the tablist. The caller owns the actual tabs and their order. */
export function TabsScroll({ children, previous, next, className }: {
  children: React.ReactNode;
  previous: string;
  next: string;
  className?: string;
}) {
  const root = React.useRef<HTMLDivElement>(null);
  const [edges, setEdges] = React.useState({ start: false, end: false });
  const list = () => root.current?.querySelector<HTMLElement>('[role="tablist"]');
  React.useEffect(() => {
    const el = list();
    if (!el) return;
    const update = () => {
      const offset = Math.abs(el.scrollLeft);
      const start = offset > 1;
      const end = offset + el.clientWidth < el.scrollWidth - 1;
      setEdges(old => old.start === start && old.end === end ? old : { start, end });
    };
    update();
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    resize?.observe(el);
    for (const tab of el.children) resize?.observe(tab);
    el.addEventListener("scroll", update);
    return () => { resize?.disconnect(); el.removeEventListener("scroll", update); };
  }, [children]);
  const move = (by: number) => {
    const el = list();
    if (el) el.scrollBy({left: by * el.clientWidth * (getComputedStyle(el).direction === "rtl" ? -1 : 1)});
  };
  const visible = edges.start || edges.end;
  return <div ref={root} className={className ?? "flex min-w-0 items-center gap-xs"}>
    {visible && <button type="button" className="min-h-control-md shrink-0 text-body-sm aria-disabled:opacity-50" aria-disabled={!edges.start} onClick={() => edges.start && move(-1)}>{previous}</button>}
    <div className="min-w-0 grow">{children}</div>
    {visible && <button type="button" className="min-h-control-md shrink-0 text-body-sm aria-disabled:opacity-50" aria-disabled={!edges.end} onClick={() => edges.end && move(1)}>{next}</button>}
  </div>;
}
