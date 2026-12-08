import * as React from "react";
import { Toast } from "@base-ui/react/toast";

const defaultLabels = { close: "Close" };

/**
 * Wrap the app once. Toasts render in a fixed viewport at the bottom right.
 * `labels` is built-in text, English by default; pass only the entries to change.
 */
export function ToastProvider({ children, labels }: { children: React.ReactNode; labels?: Partial<typeof defaultLabels> }) {
  return (
    <Toast.Provider>
      {children}
      <Toast.Portal>
        <Toast.Viewport className="cn-viewport">
          <ToastList labels={{ ...defaultLabels, ...labels }} />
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
          ✕
        </Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}

/** toast.add({ title, description }) */
export const useToast = Toast.useToastManager;
