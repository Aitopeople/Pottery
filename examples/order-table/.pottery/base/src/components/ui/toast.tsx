import * as React from "react";
import { Toast } from "@base-ui/react/toast";

/** Wrap the app once. Toasts render in a fixed viewport at the bottom right. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <Toast.Provider>
      {children}
      <Toast.Portal>
        <Toast.Viewport className="fixed right-md bottom-md z-50 flex w-[22rem] flex-col gap-xs">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function ToastList() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast} data-slot="toast" className="rounded-md bg-surface-inverse p-md text-fg-inverse shadow-lg transition-[opacity,translate] data-ending-style:translate-y-[0.5rem] data-ending-style:opacity-0 data-starting-style:translate-y-[0.5rem] data-starting-style:opacity-0">
      <Toast.Content className="flex items-start justify-between gap-sm">
        <div>
          <Toast.Title className="text-body-sm font-semibold" />
          <Toast.Description className="mt-3xs text-body-sm opacity-80" />
        </div>
        <Toast.Close className="rounded-sm px-2xs text-body-sm opacity-70 hover:opacity-100" aria-label="닫기">
          ✕
        </Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}

/** toast.add({ title, description }) */
export const useToast = Toast.useToastManager;
