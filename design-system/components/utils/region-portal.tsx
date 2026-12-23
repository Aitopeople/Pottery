import * as React from "react";

const ATTRIBUTES = ["data-color-scheme", "data-motion"];

/**
 * A popup's portal that keeps the theme of the place it opens from. A portal is a child of `<body>`, so without
 * this a menu opened in a `data-color-scheme="dark"` section would follow the page. The hidden mark stays where
 * the popup is written; each opening reads the attributes around it.
 */
export function RegionPortal({ of: Portal, children }: { of: React.ElementType; children: React.ReactNode }) {
  const mark = React.useRef<HTMLSpanElement>(null);
  const inherit = React.useCallback((portal: HTMLElement | null) => {
    if (!portal) return;
    for (const name of ATTRIBUTES) {
      const value = mark.current?.closest(`[${name}]`)?.getAttribute(name);
      if (value) portal.setAttribute(name, value);
      else portal.removeAttribute(name);
    }
  }, []);
  return (
    <>
      <span ref={mark} hidden />
      <Portal ref={inherit}>{children}</Portal>
    </>
  );
}
