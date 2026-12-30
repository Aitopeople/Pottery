import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import * as React from "react";
import { Toast } from "@base-ui/react/toast";
import { useLabels } from "@/components/ui/pottery-provider";

const defaultLabels = { close: "Close", viewport: "Notifications" };
const koreanLabels: typeof defaultLabels = { close: "닫기", viewport: "알림" };
const allLabels = { en: defaultLabels, ko: koreanLabels };
const ToastScope = React.createContext(false);

/**
 * Wrap the app once. Toasts render in a fixed viewport at the bottom end by default.
 * `labels` is built-in text, in the current language by default; pass only the entries to change.
 */
export function ToastProvider({ children, labels, position = "bottom-end", viewportClassName, ...provider }: React.ComponentProps<typeof Toast.Provider> & {
  labels?: Partial<typeof defaultLabels>;
  position?: "top-start" | "top-end" | "top-center" | "bottom-start" | "bottom-end" | "bottom-center";
  viewportClassName?: string;
}) {
  // A standalone example can also be mounted under the project's provider.
  // Keep its viewport, labels and keyboard shortcut in a single place.
  const nested = React.useContext(ToastScope);
  const l = useLabels(allLabels, labels);
  if (nested) return <>{children}</>;
  return (
    <Toast.Provider {...provider}>
      <ToastScope.Provider value={true}>{children}</ToastScope.Provider>
      <Toast.Portal>
        <Toast.Viewport data-position={position} className={cn("cn-viewport",
          position.startsWith("top") && "top-0 bottom-auto",
          position.endsWith("start") && "ms-0 me-auto", position.endsWith("center") && "ms-auto me-auto", viewportClassName)} aria-label={l.viewport}>
          <ToastList labels={l} />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function ToastList({ labels }: { labels: typeof defaultLabels }) {
  const { toasts } = Toast.useToastManager();
  const list = React.useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = React.useState(false);
  React.useLayoutEffect(() => {
    const stack = list.current;
    const viewport = stack?.parentElement;
    if (!stack || !viewport) return;
    // Compare layout heights. The entrance transform also inflates scrollHeight.
    const measure = () => setScrolls(stack.offsetHeight > viewport.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stack);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  // Swipe dismissal captures touchmove. Let a finger pan the stack when it overflows.
  return (
    <div ref={list} className="cn-list">
      {toasts.map((toast) => (
        <Toast.Root key={toast.id} toast={toast} swipeDirection={scrolls ? [] : undefined} data-slot="toast" className="cn-root">
          <Toast.Content className="cn-content">
            <div>
              <Toast.Title className="cn-title" />
              <Toast.Description className="cn-description" />
              {/* Renders nothing without `actionProps`. */}
              <Toast.Action className="cn-action" />
            </div>
            {/* Base UI hides it from screen readers while a stack is collapsed; this list is always open. */}
            <Toast.Close className="cn-close" aria-label={labels.close} aria-hidden={false}>
              <PotteryIcon name="close" glyph={X} size="sm" />
            </Toast.Close>
          </Toast.Content>
        </Toast.Root>
      ))}
    </div>
  );
}

/** `toast.add({ title, description })`. `actionProps: { children: "Undo", onClick }` adds a button; it does not close the toast by itself. */
export const useToast = Toast.useToastManager;
