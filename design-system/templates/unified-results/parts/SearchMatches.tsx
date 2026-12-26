import { ArrowUpRight, FileText, Folder, SquareCheck } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useFormat } from "@/components/ui/pottery-provider";
import type { SearchKind, SearchRecord } from "../content";

const icons = { folder: Folder, document: FileText, task: SquareCheck };
const tones = { folder: "bg-primary-subtle text-primary-fg", document: "bg-info-subtle text-info-fg", task: "bg-success-subtle text-success-fg" };

export function SearchMatches({ records, kinds, onOpen }: {
  records: readonly SearchRecord[];
  kinds: readonly SearchKind[];
  onOpen?: (entry: SearchRecord) => void;
}) {
  const f = useFormat();
  return (
    <ul className="@container divide-y divide-line-subtle">
      {records.map(record => {
        const kind = kinds.find(option => option.id === record.kind);
        const icon = kind?.icon ?? "document";
        const Icon = icons[icon];
        const row = (
          <span className="flex w-full min-w-0 items-start gap-sm py-sm text-start">
            <span className={`shrink-0 rounded-md p-xs @max-[14rem]:hidden ${tones[icon]}`}><Icon size={20} aria-hidden /></span>
            <span className="flex min-w-0 flex-1 flex-col gap-2xs wrap-anywhere">
              <span className="text-label-sm font-regular text-fg-subtle">{kind?.label ?? record.kind} · {record.path}</span>
              <span className="text-body-md font-semibold">{record.title}</span>
              <span className="text-body-sm font-regular text-fg-subtle @max-[14rem]:text-balance">{record.summary}</span>
            </span>
            <span className="sr-only">{f.text({ en: "Open", ko: "열기" })}</span>
            <ArrowUpRight size={18} className="shrink-0 text-fg-subtle rtl:-scale-x-100" aria-hidden />
          </span>
        );
        return (
          <li key={JSON.stringify([record.kind, record.id])}>
            {onOpen ? <Button variant="ghost" className="w-full" onClick={() => onOpen(record)}>{row}</Button> : (
              <Dialog>
                <DialogTrigger render={<Button variant="ghost" className="w-full" />}>{row}</DialogTrigger>
                <DialogContent>
                  <DialogTitle><span className="wrap-anywhere">{record.title}</span></DialogTitle>
                  <DialogDescription><span className="wrap-anywhere">{record.path}</span></DialogDescription>
                  <p className="mt-md wrap-anywhere">{record.summary}</p>
                  <DialogFooter><DialogClose render={<Button />}>{f.text({ en: "Close", ko: "닫기" })}</DialogClose></DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </li>
        );
      })}
    </ul>
  );
}
