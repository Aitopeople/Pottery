import * as React from "react";
import useEmblaCarousel from "embla-carousel-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const defaultLabels = { previous: "Previous slide", next: "Next slide" };

export interface CarouselProps {
  children: React.ReactNode;
  loop?: boolean;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
  "aria-label"?: string;
}

export function Carousel({ children, loop = false, labels, className, ...props }: CarouselProps) {
  const l = { ...defaultLabels, ...labels };
  const [viewportRef, api] = useEmblaCarousel({ loop, align: "start" });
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

  return (
    <div role="region" aria-roledescription="carousel" aria-label={props["aria-label"]} data-slot="carousel" className={cn("relative", className)}>
      <div ref={viewportRef} className="overflow-hidden">
        <div className="-ml-md flex">{children}</div>
      </div>
      <div className="mt-sm flex justify-end gap-xs">
        <Button variant="secondary" size="sm" aria-label={l.previous} disabled={!state.prev} focusableWhenDisabled onClick={() => api?.scrollPrev()}>
          ←
        </Button>
        <Button variant="secondary" size="sm" aria-label={l.next} disabled={!state.next} focusableWhenDisabled onClick={() => api?.scrollNext()}>
          →
        </Button>
      </div>
    </div>
  );
}

export function CarouselItem({ className, ...props }: React.ComponentProps<"div">) {
  return <div role="group" aria-roledescription="slide" className={cn("min-w-0 shrink-0 grow-0 basis-full pl-md", className)} {...props} />;
}
