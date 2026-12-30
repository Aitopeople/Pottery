import { ChevronLeft, ChevronRight } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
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
  options?: NonNullable<Parameters<typeof useEmblaCarousel>[0]>;
  onIndexChange?: (index: number) => void;
  renderControls?: (state: {
    index: number; count: number; previous: boolean; next: boolean;
    goTo: (index: number) => void; back: () => void; forward: () => void;
  }) => React.ReactNode;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
  "aria-label"?: string;
}

export function Carousel({ children, options, loop = options?.loop ?? false, labels, className, ...props }: CarouselProps) {
  const l = useLabels(allLabels, labels);
  const f = useFormat();
  const root = React.useRef<HTMLDivElement>(null);
  const [direction, setDirection] = React.useState<"ltr" | "rtl">("ltr");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- reads what CSS made of the element after every render; the same answer renders nothing
  React.useLayoutEffect(() => {
    if (root.current) setDirection(getComputedStyle(root.current).direction === "rtl" ? "rtl" : "ltr");
  });
  const [viewportRef, api] = useEmblaCarousel({ align: "start", ...options, loop, direction });
  const [state, setState] = React.useState({ prev: false, next: false, index: 0, count: 0 });
  const previousIndex = React.useRef<number | undefined>(undefined);
  const onIndexChange = props.onIndexChange;
  React.useEffect(() => {
    if (!api) return;
    const update = () => {
      const index = api.selectedScrollSnap();
      setState({ prev: api.canScrollPrev(), next: api.canScrollNext(), index, count: api.scrollSnapList().length });
      if (previousIndex.current !== index) {
        previousIndex.current = index;
        onIndexChange?.(index);
      }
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
  }, [api, onIndexChange]);

  // Embla animates in script, so the motion tokens do not reach it.
  const jump = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!api?.rootNode().closest('[data-motion="reduce"]');

  return (
    <div ref={root} role="region" aria-roledescription={f.text({ en: "carousel", ko: "캐러셀" })} aria-label={props["aria-label"]} data-slot="carousel" className={cn("relative", className)}>
      <div ref={viewportRef} className="overflow-hidden">
        <div className="-ms-md flex">{children}</div>
      </div>
      {props.renderControls ? props.renderControls({
        index: state.index, count: state.count, previous: state.prev, next: state.next,
        goTo: index => api?.scrollTo(index, jump()), back: () => api?.scrollPrev(jump()), forward: () => api?.scrollNext(jump()),
      }) : <div className="mt-sm flex justify-end gap-xs">
        <Button iconOnly variant="ghost" size="sm" aria-label={l.previous} disabled={!state.prev} focusableWhenDisabled onClick={() => api?.scrollPrev(jump())}>
          <PotteryIcon name="left" glyph={ChevronLeft} className="rtl:-scale-x-100" />
        </Button>
        <Button iconOnly variant="ghost" size="sm" aria-label={l.next} disabled={!state.next} focusableWhenDisabled onClick={() => api?.scrollNext(jump())}>
          <PotteryIcon name="right" glyph={ChevronRight} className="rtl:-scale-x-100" />
        </Button>
      </div>}
    </div>
  );
}

export function CarouselItem({ className, ...props }: React.ComponentProps<"div">) {
  const f = useFormat();
  return <div role="group" aria-roledescription={f.text({ en: "slide", ko: "슬라이드" })} className={cn("min-w-0 shrink-0 grow-0 basis-full ps-md", className)} {...props} />;
}
