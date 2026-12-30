import { useRef, useState, type KeyboardEvent } from "react";

/** One tab stop per group of native controls. Pass ordered, unique keys for reachable items. */
export function useChartNavigation(keys: readonly string[], options: {
  onBack?: () => void;
  onHighlight?: (key: string | null) => void;
} = {}) {
  const refs = useRef(new Map<string, HTMLElement>());
  const [last, remember] = useState<string>();
  const current = last !== undefined && keys.includes(last) ? last : keys[0];
  function focus(key: string) {
    refs.current.get(key)?.focus();
  }
  function item(key: string) {
    return {
      ref: (element: HTMLElement | null) => {
        if (element) refs.current.set(key, element);
        else refs.current.delete(key);
      },
      tabIndex: key === current ? 0 : -1,
      onFocus: () => { remember(key); options.onHighlight?.(key); },
      onBlur: () => options.onHighlight?.(null),
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
        if (event.key === "Escape" && options.onBack) {
          event.preventDefault();
          event.stopPropagation();
          options.onBack();
          return;
        }
        const i = keys.indexOf(key);
        if (i < 0) return;
        let next: number;
        switch (event.key) {
          case "Home": next = 0; break;
          case "End": next = keys.length - 1; break;
          case "ArrowUp": case "ArrowLeft": next = i - 1; break;
          case "ArrowDown": case "ArrowRight": next = i + 1; break;
          default: return;
        }
        event.preventDefault();
        if (keys[next] !== undefined) focus(keys[next]);
      },
    };
  }
  return { current, item, focus };
}
