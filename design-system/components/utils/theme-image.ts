import { useEffect, useRef, useState } from "react";

/** Optional art direction. A document or section preference takes precedence over the OS. */
export function useThemeImage(src?: string, darkSrc?: string) {
  const ref = useRef<HTMLImageElement>(null);
  const [dark, setDark] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  useEffect(() => {
    const image = ref.current;
    const view = image?.ownerDocument.defaultView;
    if (!darkSrc || !image || !view) return;
    const system = view.matchMedia?.("(prefers-color-scheme: dark)");
    const parent = image.parentElement;
    const update = () => {
      const mode = parent?.closest("[data-color-scheme]")?.getAttribute("data-color-scheme");
      setDark(mode === "dark" || (mode !== "light" && !!system?.matches));
    };
    const observer = new view.MutationObserver(update);
    for (let node = parent; node; node = node.parentElement) {
      observer.observe(node, { attributes: true, attributeFilter: ["data-color-scheme"] });
    }
    system?.addEventListener?.("change", update);
    update();
    return () => {
      observer.disconnect();
      system?.removeEventListener?.("change", update);
    };
  }, [src, darkSrc]);

  const url = dark && darkSrc && !failed.includes(darkSrc) ? darkSrc : src;
  return {
    ref,
    src: url && !failed.includes(url) ? url : undefined,
    onError: () => { if (url) setFailed(old => [...old, url]); },
  };
}
