import * as React from "react";
import { Toast } from "@base-ui/react/toast";

const defaultLabels = { close: "Close", viewport: "Notifications" };

/**
 * Wrap the app once. Toasts render in a fixed viewport at the bottom right.
 * `labels` is built-in text, English by default; pass only the entries to change.
 */
export function ToastProvider({ children, labels }: { children: React.ReactNode; labels?: Partial<typeof defaultLabels> }) {
  const l = { ...defaultLabels, ...labels };
  return (
    <Toast.Provider>
      {children}
      <Toast.Portal>
        <Toast.Viewport className="fixed inset-x-md bottom-md z-50 ms-auto flex max-w-[22rem] flex-col gap-xs" aria-label={l.viewport}>
          <ToastList labels={l} />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function ToastList({ labels }: { labels: typeof defaultLabels }) {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast} data-slot="toast" className="rounded-md bg-surface-inverse p-md text-fg-inverse shadow-lg [transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--toast-swipe-movement-y))] transition-[opacity,transform] duration-normal ease-out data-starting-style:opacity-0 data-starting-style:[transform:translateY(calc(100%*var(--motion-slide)))] data-ending-style:opacity-0 data-ending-style:duration-fast data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)_+_100%*var(--motion-slide)))_translateY(var(--toast-swipe-movement-y))] data-ending-style:data-[swipe-direction=down]:[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)_+_100%*var(--motion-slide)))] outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
      <Toast.Content className="flex items-start justify-between gap-sm wrap-anywhere [&>div]:min-w-0">
        <div>
          <Toast.Title className="text-body-sm font-semibold" />
          <Toast.Description className="mt-3xs text-body-sm opacity-80" />
        </div>
        <Toast.Close className="flex size-control-sm shrink-0 items-center justify-center rounded-sm opacity-70 outline-hidden hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" aria-label={labels.close}>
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
