import * as React from "react";

const ATTRIBUTES = ["data-color-scheme", "data-motion", "data-page-theme"];

/**
 * A popup's portal that keeps the theme of the place it opens from. A portal is a child of `<body>`, so without
 * this a menu opened in a `data-color-scheme="dark"` section, or on a page with its own theme, would follow the site. The hidden mark stays where
 * the popup is written; each opening reads the attributes around it.
 */
export function RegionPortal({ of: Portal, children, container }: { of: React.ElementType; children: React.ReactNode; container?: HTMLElement | ShadowRoot | React.RefObject<HTMLElement | ShadowRoot | null> | null }) {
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
      <Portal ref={inherit} container={container}>{children}</Portal>
    </>
  );
}
