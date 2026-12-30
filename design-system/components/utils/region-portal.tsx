import * as React from "react";

const ATTRIBUTES = ["data-color-scheme", "data-motion", "data-page-theme", "dir"];

/**
 * A popup's portal that keeps the theme of the place it opens from. A portal is a child of `<body>`, so without
 * this a menu opened in a `data-color-scheme="dark"` section, or on a page with its own theme, would follow the site. The hidden mark stays where
 * the popup is written. Its explicit region wins over a custom container, while a
 * direction set directly on the popup still wins through normal CSS inheritance.
 */
export function RegionPortal({ of: Portal, children, container }: { of: React.ElementType; children: React.ReactNode; container?: HTMLElement | ShadowRoot | React.RefObject<HTMLElement | ShadowRoot | null> | null }) {
  const mark = React.useRef<HTMLSpanElement>(null);
  const observer = React.useRef<MutationObserver | null>(null);
  const inherit = React.useCallback((portal: HTMLElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    const source = mark.current;
    if (!portal || !source) return;
    const sync = () => {
      for (const name of ATTRIBUTES) {
        const owner = source.closest(`[${name}]`);
        const value = name === "dir" && owner?.getAttribute(name) === "auto"
          ? getComputedStyle(owner).direction : owner?.getAttribute(name);
        if (value) portal.setAttribute(name, value);
        else portal.removeAttribute(name);
      }
    };
    sync();
    observer.current = new MutationObserver(sync);
    for (let node = source.parentElement; node; node = node.parentElement) {
      observer.current.observe(node, { attributes: true, attributeFilter: ATTRIBUTES });
    }
  }, []);
  return (
    <>
      <span ref={mark} hidden />
      <Portal ref={inherit} container={container}>{children}</Portal>
    </>
  );
}
