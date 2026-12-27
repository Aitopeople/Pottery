import { useCallback, useEffect, useRef, useState } from "react";
import type { PropValue, Selection } from "./api.ts";

export type Override = { src: string; props: Record<string, PropValue | Record<string, string | number> | undefined>; saved?: boolean };

/**
 * Inspect-mode state shared by the screens that show a preview: the selected usage, its live edits and
 * errors. Whenever the selection moves away from a usage — the panel's ×, Esc or the overlay's × in the
 * preview, a click on another usage, or the usage unmounting — unsaved edits to it are dropped, so the
 * preview never keeps changes no panel shows.
 */
export function useInspect() {
  const [inspecting, setInspecting] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [override, setOverride] = useState<Override | null>(null);
  const [inspectError, setInspectError] = useState<string>();
  const current = useRef<Selection | null>(null);

  const dropUnsaved = (src: string) => setOverride((o) => (o && o.src === src && !o.saved && Object.keys(o.props).length ? { src, props: {} } : o));

  const onSelect = useCallback((s: Selection | null) => {
    const prev = current.current;
    if (prev && prev.src !== s?.src) dropUnsaved(prev.src);
    current.current = s;
    setSelection(s);
    setInspectError(undefined);
  }, []);

  // Keep the instance count and live values fresh without resetting the panel.
  const onSelectionProps = useCallback((s: Selection) => {
    if (current.current?.src !== s.src) return;
    current.current = s;
    setSelection(s);
  }, []);

  const closeSelection = useCallback(() => onSelect(null), [onSelect]);

  /** A new story or page: the old tree is gone, and so are its selection and edits. */
  const reset = useCallback(() => {
    current.current = null;
    setSelection(null);
    setOverride(null);
  }, []);

  return {
    inspecting,
    setInspecting,
    selection,
    override,
    setOverride,
    inspectError,
    setInspectError,
    onSelect,
    onSelectionProps,
    closeSelection,
    reset,
  };
}

/** The id after `#screen/` in the address; a malformed escape must not take the whole app down. */
export function idFromHash(): string {
  try {
    return decodeURIComponent(location.hash.split("?")[0].split("/").slice(1).join("/"));
  } catch {
    return "";
  }
}

/** A link to another item on the same screen changes the hash without remounting the screen. */
export function usePreviewLink(items: { id: string }[], open: (id: string) => void) {
  useEffect(() => {
    const follow = () => {
      const id = idFromHash();
      if (items.some(item => item.id === id)) open(id);
    };
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [items, open]);
}
