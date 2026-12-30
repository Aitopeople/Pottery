import { Disclosure } from "./table-icons";
import { rowExpandingFeature, createExpandedRowModel } from "@tanstack/table-core";
import type { Control } from "./table-view";

const features: { rowExpandingFeature: typeof rowExpandingFeature; expandedRowModel: ReturnType<typeof createExpandedRowModel> } = { rowExpandingFeature, expandedRowModel: createExpandedRowModel() };
export function expansion<T>({ canExpand, ...state }: Control<string[]> & { canExpand?: (row: T) => boolean } = {}) {
  return { state, canExpand, features, Disclosure };
}
