import * as React from "react";
import { DirectionProvider } from "@base-ui/react/direction-provider";

export function Direction({ dir = "ltr", children }: { dir?: "ltr" | "rtl"; children: React.ReactNode }) {
  return (
    <DirectionProvider direction={dir}>
      <div dir={dir} data-slot="direction">
        {children}
      </div>
    </DirectionProvider>
  );
}
