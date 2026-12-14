import { type ReactNode, useEffect, useState } from "react";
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
  /** Downloads one invoice (a PDF from your billing provider). Without it there is no download column. */
  onDownload?: (invoice: Invoice) => void;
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
            primaryKeys={["number", "amount", "status", "download"]}
            loadingLabel={sample({ en: "Loading invoices", ko: "청구서를 불러오고 있어요" })}
            onSortChange={() => {}}
            getRowId={(i) => i.id}
            getRowLabel={(i) => i.number}
            rows={status === "loading" ? [] : rows}
            sort={null}
            loading={status === "loading"}
            loadingRows={3}
            columns={[
              { key: "issuedAt", header: sample({ en: "Date", ko: "발행일" }), cell: (i) => <span className="whitespace-nowrap">{formatDate(i.issuedAt, "long")}</span> },
              { key: "number", header: sample({ en: "Number", ko: "번호" }), cell: (i) => <span className="whitespace-nowrap tabular-nums">{i.number}</span> },
              { key: "period", header: sample({ en: "Period", ko: "기간" }), cell: (i) => <span className="whitespace-nowrap">{formatRange(i.period.start, i.period.end)}</span> },
              {
                key: "amount",
                header: sample({ en: "Amount", ko: "금액" }),
                align: "right",
                cell: (i) => <span className="whitespace-nowrap tabular-nums">{money(i.amount, currency)}</span>,
              },
              { key: "status", header: sample({ en: "Status", ko: "상태" }), cell: (i) => <Badge tone={tones[i.status]}>{labels[i.status]}</Badge> },
              ...(onDownload
                ? [
                    {
                      key: "download",
                      header: <span className="sr-only">{sample({ en: "Download", ko: "내려받기" })}</span>,
                      align: "right" as const,
                      cell: (i: Invoice) => (
                        <Button variant="ghost" size="sm" aria-label={downloadLabel(i.number)} onClick={() => onDownload(i)}>
                          {sample({ en: "Download", ko: "내려받기" })}
                        </Button>
                      ),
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
