import { Skeleton } from "@/components/ui/skeleton";
import type { ReactNode } from "react";

export function feedback(options: { loading?: boolean; loadingRows?: number; empty?: ReactNode } = {}) {
  return { ...options, Skeleton };
}
