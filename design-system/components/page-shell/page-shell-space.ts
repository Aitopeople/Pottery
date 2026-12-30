import * as React from "react";

/** Observe any title, command group or panel without imposing a breakpoint. */
export function useHeaderSpace() {
  const [node, ref] = React.useState<HTMLElement | null>(null);
  const [space, set] = React.useState({ width: 0, clippedX: false, clippedY: false });
  React.useLayoutEffect(() => {
    if (!node) return;
    const measure = () => {
      const width = node.clientWidth;
      const clippedX = node.scrollWidth > width;
      const clippedY = node.scrollHeight > node.clientHeight;
      set(prev => prev.width === width && prev.clippedX === clippedX && prev.clippedY === clippedY
        ? prev : { width, clippedX, clippedY });
    };
    const observer = new ResizeObserver(measure);
    const observe = () => {
      observer.disconnect();
      observer.observe(node);
      for (const el of node.children) observer.observe(el);
      measure();
    };
    observe();
    const mutations = new MutationObserver(observe);
    mutations.observe(node, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class","style"] });
    const fonts = node.ownerDocument.fonts;
    fonts?.addEventListener("loadingdone", measure);
    return () => {
      mutations.disconnect();
      observer.disconnect();
      fonts?.removeEventListener("loadingdone", measure);
    };
  }, [node]);
  return { ref, ...space };
}
