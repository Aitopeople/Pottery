import { expansion } from "./table-expansion";

export function tree<T>(getSubRows: (row: T) => T[] | undefined) {
  return { getSubRows, expansion: expansion<T>() };
}
