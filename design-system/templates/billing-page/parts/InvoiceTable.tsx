import { Download } from "lucide-react";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { Pagination } from "@/components/ui/pagination";
import { formatDate, formatRange } from "@/lib/format";
import { sample } from "@/lib/sample";
import { ResponsiveRecords } from "../../list-page/parts/ResponsiveRecords";
import type { Invoice, InvoiceStatus } from "./types";
import { downloadLabel, invoiceStatusLabels, money, sectionTitles } from "./words";

export interface InvoiceTableProps {
  invoices: Invoice[];
  currency: string;
  /** `loading` and `error` are the invoices' own: the rest of the page shows meanwhile. */
  status?: "ready" | "loading" | "error";
  /** In place of the table when the invoices could not be loaded: ListError, with its Try again. */
  error?: ReactNode;
  /** With no invoices: what goes here instead of an empty table (a free plan, a first period). */
  empty: { title: string; description: string; action?: ReactNode };
  /** Return a promise to keep this invoice busy until the provider starts the download. */
  onDownload?: (invoice: Invoice) => void | Promise<void>;
  pageSize?: number;
}

const tones: Record<InvoiceStatus, NonNullable<BadgeProps["tone"]>> = { paid: "success", open: "warning", failed: "danger", refunded: "neutral" };

/**
 * The last clause: what was charged. A row per invoice, newest first: when it was issued, its number, the
 * period it covers, the amount and whether it was paid, in words. A failed one stays in its row as Failed
 * until it is paid. Only the invoices load or fail here; the plan and usage above stay.
 */
export function InvoiceTable({ invoices, currency, status = "ready", error, empty, onDownload, pageSize = 6 }: InvoiceTableProps) {
  const title = sectionTitles().invoices;
  const labels = invoiceStatusLabels();
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(invoices.length / pageSize));
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);
  const rows = invoices.slice((page - 1) * pageSize, page * pageSize);
  // Hold requests here so changing pages or switching layouts never restarts a download.
  const active = useRef(new Set<string>());
  const [downloads, setDownloads] = useState(new Map<string, "pending" | "failed" | "started">());
  // A new permission grant must never inherit a stale result, even for the same id.
  const allowed = !!onDownload && status === "ready";
  useLayoutEffect(() => {
    if (!allowed) setDownloads(new Map());
    return () => { active.current = new Set(); };
  }, [allowed]);
  async function download(invoice: Invoice) {
    const batch = active.current;
    if (!onDownload || !allowed || batch.has(invoice.id)) return;
    batch.add(invoice.id);
    const update = (state: "pending" | "failed" | "started") =>
      setDownloads(previous => new Map(previous).set(invoice.id, state));
    update("pending");
    try {
      await onDownload(invoice);
      if (batch === active.current) update("started");
    } catch {
      if (batch === active.current) update("failed");
    } finally {
      batch.delete(invoice.id);
    }
  }

  return (
    <Card variant="flat">
      <CardHeader>
        <CardTitle headingLevel={2}>{title}</CardTitle>
      </CardHeader>
      {status === "error" ? (
        error
      ) : status === "ready" && invoices.length === 0 ? (
        <Empty headingLevel={3} title={empty.title} description={empty.description} action={empty.action} />
      ) : (
        <>
          <ResponsiveRecords
            label={title}
            primaryKeys={["number", "period", "amount", "status", "download"]}
            loadingLabel={sample({ en: "Loading invoices", ko: "청구서를 불러오고 있어요" })}
            onSortChange={() => {}}
            getRowId={(i) => i.id}
            getRowLabel={(i) => i.number}
            rows={status === "loading" ? [] : rows}
            sort={null}
            loading={status === "loading"}
            loadingRows={3}
            columns={[
              { key: "issuedAt", minWidth: 156, header: sample({ en: "Date", ko: "발행일" }), cell: (i) => <span className="wrap-anywhere">{formatDate(i.issuedAt, "long")}</span> },
              { key: "number", header: sample({ en: "Number", ko: "번호" }), cell: (i) => <span className="wrap-anywhere tabular-nums">{i.number}</span> },
              { key: "period", minWidth: 196, header: sample({ en: "Period", ko: "기간" }), cell: (i) => <span className="wrap-anywhere">{formatRange(i.period.start, i.period.end)}</span> },
              {
                key: "amount",
                header: sample({ en: "Amount", ko: "금액" }),
                align: "right",
                cell: (i) => <span className="wrap-anywhere tabular-nums">{money(i.amount, currency)}</span>,
              },
              { key: "status", header: sample({ en: "Status", ko: "상태" }), cell: (i) => <Badge tone={tones[i.status]}>{labels[i.status]}</Badge> },
              ...(onDownload
                ? [
                    {
                      key: "download",
                      width: 160,
                      header: <span className="sr-only">{sample({ en: "Download", ko: "내려받기" })}</span>,
                      align: "right" as const,
                      cell: (i: Invoice) => {
                        const state = downloads.get(i.id);
                        return (
                          <div className="flex min-w-0 flex-col items-end gap-2xs text-body-sm wrap-anywhere">
                            <Button variant="ghost" size="sm" loading={state === "pending"}
                              aria-label={downloadLabel(i.number)} onClick={() => void download(i)}>
                              <Download size={16} aria-hidden />{sample({ en: "Download", ko: "내려받기" })}
                            </Button>
                            {state === "failed" && <span role="alert" className="text-danger-fg">{sample({
                              en: `Couldn't download ${i.number}. Choose Download to try again.`,
                              ko: `${i.number} 청구서를 받지 못했어요. 내려받기를 다시 눌러 주세요.`,
                            })}</span>}
                            <span role="status" className="empty:sr-only text-fg-subtle">
                              {state === "pending" ? sample({ en: `Preparing ${i.number}…`, ko: `${i.number} 준비 중…` })
                                : state === "started" ? sample({ en: `Download started for ${i.number}.`, ko: `${i.number} 내려받기를 시작했어요.` }) : ""}
                            </span>
                          </div>
                        );
                      },
                    },
                  ]
                : []),
            ]}
          />
          {status === "ready" && pageCount > 1 && (
            <Pagination
              page={page}
              pageCount={pageCount}
              onPageChange={setPage}
              labels={sample({ en: { navigation: "Invoice pages" }, ko: { navigation: "청구서 페이지", previous: "이전", next: "다음", previousPage: "이전 페이지", nextPage: "다음 페이지" } })}
            />
          )}
        </>
      )}
    </Card>
  );
}
