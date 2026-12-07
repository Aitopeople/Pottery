import * as React from "react";
import { Toast } from "@base-ui/react/toast";

/** Wrap the app once. Toasts render in a fixed viewport at the bottom right. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <Toast.Provider>
      {children}
      <Toast.Portal>
        <Toast.Viewport className="cn-viewport">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function ToastList() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast} data-slot="toast" className="cn-root">
      <Toast.Content className="cn-content">
        <div>
          <Toast.Title className="cn-title" />
          <Toast.Description className="cn-description" />
        </div>
        <Toast.Close className="cn-close" aria-label="닫기">
          ✕
        </Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}

/** toast.add({ title, description }) */
export const useToast = Toast.useToastManager;
