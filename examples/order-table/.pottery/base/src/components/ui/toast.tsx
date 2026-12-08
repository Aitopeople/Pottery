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
        <Toast.Viewport className="fixed right-md bottom-md z-50 flex w-[22rem] flex-col gap-xs">
          <ToastList labels={{ ...defaultLabels, ...labels }} />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function ToastList({ labels }: { labels: typeof defaultLabels }) {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast} data-slot="toast" className="rounded-md bg-surface-inverse p-md text-fg-inverse shadow-lg transition-[opacity,translate] data-ending-style:translate-y-[0.5rem] data-ending-style:opacity-0 data-starting-style:translate-y-[0.5rem] data-starting-style:opacity-0">
      <Toast.Content className="flex items-start justify-between gap-sm">
        <div>
          <Toast.Title className="text-body-sm font-semibold" />
          <Toast.Description className="mt-3xs text-body-sm opacity-80" />
        </div>
        <Toast.Close className="rounded-sm px-2xs text-body-sm opacity-70 hover:opacity-100" aria-label={labels.close}>
          ✕
        </Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}

/** toast.add({ title, description }) */
export const useToast = Toast.useToastManager;
