import * as React from "react";
import { Toast } from "@base-ui/react/toast";

const defaultLabels = { close: "Close", viewport: "Notifications" };
const ToastScope = React.createContext(false);

/**
 * Wrap the app once. Toasts render in a fixed viewport at the bottom right.
 * `labels` is built-in text, English by default; pass only the entries to change.
 */
export function ToastProvider({ children, labels }: { children: React.ReactNode; labels?: Partial<typeof defaultLabels> }) {
  // A standalone example can also be mounted under the project's provider.
  // Keep its viewport, labels and keyboard shortcut in a single place.
  if (React.useContext(ToastScope)) return <>{children}</>;
  const l = { ...defaultLabels, ...labels };
  return (
    <Toast.Provider>
      <ToastScope.Provider value={true}>{children}</ToastScope.Provider>
      <Toast.Portal>
        <Toast.Viewport className="cn-viewport" aria-label={l.viewport}>
          <ToastList labels={l} />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function ToastList({ labels }: { labels: typeof defaultLabels }) {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast} data-slot="toast" className="cn-root">
      <Toast.Content className="cn-content">
        <div>
          <Toast.Title className="cn-title" />
          <Toast.Description className="cn-description" />
        </div>
        <Toast.Close className="cn-close" aria-label={labels.close}>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="m3 3 6 6M9 3l-6 6" strokeLinecap="round" />
          </svg>
        </Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}

/** toast.add({ title, description }) */
export const useToast = Toast.useToastManager;
