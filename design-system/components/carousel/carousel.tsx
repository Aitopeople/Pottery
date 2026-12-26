import * as React from "react";
import useEmblaCarousel from "embla-carousel-react";
import { Button } from "@/components/ui/button";
import { useFormat, useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = { previous: "Previous slide", next: "Next slide" };
const koreanLabels: typeof defaultLabels = { previous: "이전", next: "다음" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface CarouselProps {
  children: React.ReactNode;
  loop?: boolean;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
  "aria-label"?: string;
}

export function Carousel({ children, loop = false, labels, className, ...props }: CarouselProps) {
  const l = useLabels(allLabels, labels);
  const f = useFormat();
  const root = React.useRef<HTMLDivElement>(null);
  const [direction, setDirection] = React.useState<"ltr" | "rtl">("ltr");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- reads what CSS made of the element after every render; the same answer renders nothing
  React.useLayoutEffect(() => {
    if (root.current) setDirection(getComputedStyle(root.current).direction === "rtl" ? "rtl" : "ltr");
  });
  const [viewportRef, api] = useEmblaCarousel({ loop, align: "start", direction });
  const [state, setState] = React.useState({ prev: false, next: false });
  React.useEffect(() => {
    if (!api) return;
    const update = () => {
      setState({ prev: api.canScrollPrev(), next: api.canScrollNext() });
      // Slides out of view are inert: out of the tab order and hidden from screen readers. Until Embla has
      // measured which slides are in view (an empty list), every slide stays reachable.
      const inView = new Set(api.slidesInView());
      api.slideNodes().forEach((node, i) => node.toggleAttribute("inert", inView.size > 0 && !inView.has(i)));
    };
    update();
    api.on("select", update).on("reInit", update).on("slidesInView", update);
    return () => {
      api.off("select", update).off("reInit", update).off("slidesInView", update);
    };
  }, [api]);

  // Embla animates in script, so the motion tokens do not reach it.
  const jump = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!root.current?.closest('[data-motion="reduce"]');

  return (
    <div ref={root} role="region" aria-roledescription={f.text({ en: "carousel", ko: "캐러셀" })} aria-label={props["aria-label"]} data-slot="carousel" className={cn("relative", className)}>
      <div ref={viewportRef} className="overflow-hidden">
        <div className="-ms-md flex">{children}</div>
      </div>
      <div className="mt-sm flex justify-end gap-xs">
        <Button iconOnly variant="secondary" size="sm" aria-label={l.previous} disabled={!state.prev} focusableWhenDisabled onClick={() => api?.scrollPrev(jump())}>
          <svg className="rtl:-scale-x-100" width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M10 3.5 5.5 8l4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Button>
        <Button iconOnly variant="secondary" size="sm" aria-label={l.next} disabled={!state.next} focusableWhenDisabled onClick={() => api?.scrollNext(jump())}>
          <svg className="rtl:-scale-x-100" width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="m6 3.5 4.5 4.5L6 12.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Button>
      </div>
    </div>
  );
}

export function CarouselItem({ className, ...props }: React.ComponentProps<"div">) {
  const f = useFormat();
  return <div role="group" aria-roledescription={f.text({ en: "slide", ko: "슬라이드" })} className={cn("min-w-0 shrink-0 grow-0 basis-full ps-md", className)} {...props} />;
}
