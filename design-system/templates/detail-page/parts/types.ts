import type * as React from "react";
import type { StatFormat } from "@/components/ui/stat";

/*
 * The shape of a detail page's content (content.ts). Generic over the record, so a project's own records
 * type-check against the same shape. The parts and the page read these values; only content.ts knows the
 * example domain.
 */

/**
 * What the record is, in both languages, as `f.count` takes it. The page writes its plain sentences from
 * it ("Loading member", "회원을 불러오고 있어요"), so they need no copy of their own.
 */
export interface DetailEntity {
  en: { one: string; other: string };
  ko: { noun: string; counter: string };
}

/**
 * How a field's value is written. `id` is monospaced; `date` and `datetime` are moments, written in the
 * reader's language and the app's time zone; `day` is a calendar date (a birthday, a due date), which no time
 * zone moves; `money` and `number` are formatted, never pre-written strings; `boolean` is written in words
 * (`yesNo`); `status` is a Badge with words.
 */
export type DetailFieldKind = "text" | "id" | "day" | "date" | "datetime" | "money" | "number" | "boolean" | "status";

export interface DetailField<T> {
  /** The record's property this field shows. */
  key: keyof T & string;
  /** What the value is, as people say it: "Phone number", never `phone_no`. */
  term: string;
  kind: DetailFieldKind;
  /** A long value (an address, a note) takes the whole row in two columns. */
  span?: "full";
  /** For `boolean`: the words for true and false ("Agreed", "Not agreed"). */
  yesNo?: { yes: string; no: string };
  /**
   * Personal data. When the page is given `onReveal`, the value is hidden behind `PersonalValue` until a
   * permitted person asks to see it; `mask` writes what shows meanwhile ("010-****-5678").
   */
  personal?: { mask: (value: string) => string };
  /** Your own value, when no kind fits. Written in a .tsx file of your own, as content.ts has no JSX. */
  cell?: (record: T) => React.ReactNode;
}

/** One group of fields people read together, under a heading of two or three words. */
export interface DetailSection<T> {
  id: string;
  title: string;
  fields: DetailField<T>[];
}

/** A state the record can be in: its words, its tone (never colour alone), and what it means when that is not obvious. */
export interface DetailStatus {
  value: string;
  label: string;
  tone: "neutral" | "success" | "info" | "warning" | "danger";
  /** Shown above the sections while the record is in this state: what it means and what it blocks. */
  notice?: { title: string; description: string };
}

/** A move from one state to the next: what happens next. */
export interface DetailTransition {
  id: string;
  /** The button: the verb and what it acts on, "Suspend member". */
  label: string;
  /** The states it can start from; it is offered only then. */
  from: string[];
  /** The state the record is in afterwards. */
  to: string;
  /** `danger`: it takes something away from someone. Never the primary button; asks first. */
  tone?: "danger";
  /** Asked before the move, when it is hard to undo or reaches another person. The action repeats the verb: "Suspend account". */
  confirm?: { title: string; description: string; action: string };
  /** What the button says while it runs: "Suspending…". */
  pending: string;
  /** Said in a toast once it is done: "Suspended the member". */
  done: string;
  /** Said when it failed; the record stays as it was. */
  failed: string;
}

/** A number about the record, shown as a Stat: a raw number in the record, never a formatted string. */
export interface DetailFigure<T> {
  key: keyof T & string;
  label: string;
  format: StatFormat;
  hint?: string;
}

/** One thing that happened to the record. */
export interface DetailEvent {
  id: string;
  time: Date;
  /** Who did it: a person's name with their team, or the system. */
  actor: string;
  /** What happened, as a sentence. */
  text: string;
}

export interface DetailContent<T> {
  entity: DetailEntity;
  /** The page's h1: what people call this record (a person's name, a product's title). */
  title: (record: T) => string;
  /** The record's identifier as people read it, shown beside its status. */
  recordId: (record: T) => string;
  /** The record's property that holds its state. */
  statusField: keyof T & string;
  statuses: DetailStatus[];
  /** Every move between states; the page offers the ones that start from the record's state. */
  transitions: DetailTransition[];
  /** Up to six numbers about the record, above its fields. */
  figures?: { label: string; items: DetailFigure<T>[] };
  /** In the order people read them: what the record is first, then how to reach it, then the rest. */
  sections: DetailSection<T>[];
  /** What happened to the record, newest first. Loaded on its own; it may fail while the record loads. */
  activity?: { title: string; empty: string; events: DetailEvent[] };
  text: {
    /** The h1 while the record loads or failed to: "Member details". */
    heading: string;
    /** Back to where records are found: the list. */
    back: { label: string; href: string };
    /** No record at this address. */
    notFound: { title: string; description: string };
    /** A record this person may not see. */
    forbidden: { title: string; description: string };
  };
  /** The record the page is built for. */
  record: T;
}
