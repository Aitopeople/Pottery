import type * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DescriptionItem, DescriptionList } from "@/components/ui/description-list";
import { formatStatValue } from "@/components/ui/stat";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { sample } from "@/lib/sample";
import { PersonalValue } from "./PersonalValue";
import type { DetailField, DetailStatus } from "./types";

export interface FieldSectionProps<T> {
  /** The group's heading, two or three words: "Contact". */
  title: string;
  fields: DetailField<T>[];
  record: T;
  /** The record's states, for a `status` field. */
  statuses: DetailStatus[];
  /** With it, `personal` fields are hidden until a permitted person reveals them. */
  onReveal?: (key: string) => boolean | Promise<boolean>;
}

const isBlank = (value: unknown) => value == null || value === "";

/** One field's value, written by its kind. Nothing (null, undefined, "") is left to DescriptionItem's dash. */
function fieldValue<T>(field: DetailField<T>, record: T, statuses: DetailStatus[], onReveal?: FieldSectionProps<T>["onReveal"]): React.ReactNode {
  if (field.cell) return field.cell(record);
  const value = record[field.key] as unknown;
  if (isBlank(value)) return null;
  if (field.personal && onReveal) {
    const text = String(value);
    return <PersonalValue term={field.term} value={text} masked={field.personal.mask(text)} onReveal={() => onReveal(field.key)} />;
  }
  switch (field.kind) {
    case "id":
      return <span className="font-mono">{String(value)}</span>;
    case "date":
      return <time dateTime={(value as Date).toISOString()}>{formatDate(value as Date)}</time>;
    case "datetime":
      return <time dateTime={(value as Date).toISOString()}>{formatDateTime(value as Date)}</time>;
    case "money":
      return <span className="tabular-nums">{formatMoney(value as number)}</span>;
    case "number":
      return <span className="tabular-nums">{formatStatValue(value as number, "number")}</span>;
    case "boolean": {
      const words = field.yesNo ?? sample({ en: { yes: "Yes", no: "No" }, ko: { yes: "예", no: "아니요" } });
      return value ? words.yes : words.no;
    }
    case "status": {
      const status = statuses.find((s) => s.value === value);
      return status ? <Badge tone={status.tone}>{status.label}</Badge> : String(value);
    }
    default:
      return String(value);
  }
}

/**
 * One group of the record's fields, read rather than edited: a Card with a heading and a DescriptionList, one
 * column or two by the space it gets. Every field is written by its kind, so dates, money and personal data
 * follow the same rules on every page.
 */
export function FieldSection<T>({ title, fields, record, statuses, onReveal }: FieldSectionProps<T>) {
  return (
    <Card variant="flat">
      <CardHeader>
        <CardTitle headingLevel={2}>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <DescriptionList labels={sample({ en: undefined, ko: { empty: "없음" } })}>
          {fields.map((field) => (
            <DescriptionItem key={field.key} term={field.term} span={field.span ?? "auto"}>
              {fieldValue(field, record, statuses, onReveal)}
            </DescriptionItem>
          ))}
        </DescriptionList>
      </CardContent>
    </Card>
  );
}
