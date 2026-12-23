import * as React from "react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Textarea } from "@/components/ui/textarea";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = {
  /** Names the search landmark, and is the toggle's text when `collapsible`. */
  title: "Search filters",
  search: "Search",
  reset: "Reset",
};

const allLabels = { en: defaultLabels, ko: { title: "검색 조건", search: "검색", reset: "초기화" } };

const defaultValueLabels = {
  /** Shown under an empty input. */
  hint: "Separate values with commas, spaces or line breaks",
  count: (count: number, duplicates: number) =>
    `${count} ${count === 1 ? "value" : "values"}${duplicates ? `, ${duplicates} ${duplicates === 1 ? "duplicate" : "duplicates"} left out` : ""}`,
  tooMany: (count: number, max: number) => `${count} values entered. Search up to ${max} at a time`,
};

const koreanValueLabels: typeof defaultValueLabels = {
  hint: "쉼표, 띄어쓰기, 줄바꿈으로 나눠 입력해요",
  count: (count, duplicates) => `${count}개 입력${duplicates ? ` · 중복 ${duplicates}개 제외` : ""}`,
  tooMany: (count, max) => `${count}개를 입력했어요. 한 번에 ${max}개까지 검색할 수 있어요`,
};
const allValueLabels = { en: defaultValueLabels, ko: koreanValueLabels };

// Complete class strings only, so Tailwind can find them in the source.
const COLUMNS = {
  1: "@[48rem]/search-panel:grid-cols-[minmax(7rem,max-content)_minmax(0,1fr)]",
  2: "@[48rem]/search-panel:grid-cols-[minmax(7rem,max-content)_minmax(0,1fr)] @[64rem]/search-panel:grid-cols-[minmax(7rem,max-content)_minmax(0,1fr)_minmax(7rem,max-content)_minmax(0,1fr)]",
} as const;

/** Enter while an IME composition is open (Korean, Japanese, Chinese) commits the composition, not the form. */
const composing = (event: React.KeyboardEvent) => event.nativeEvent.isComposing || event.keyCode === 229;

export interface SearchPanelProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "onReset"> {
  variant?: "outlined" | "filled";
  /** Search pressed, or Enter in a one-line input. Receives the form's data; controlled fields can ignore it. */
  onSearch?: (data: FormData) => void;
  /** Reset pressed. Put every condition back to its default here: the panel does not hold their values. */
  onReset?: () => void;
  /** A toggle in the panel's header shows and hides the conditions. */
  collapsible?: boolean;
  /** With `collapsible`: open at first. Default `true`. */
  defaultOpen?: boolean;
  /** With `collapsible`: open, controlled. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Fields per row at panel widths of 64rem and up. A field with `wide` takes a whole row. Default 1. */
  columns?: keyof typeof COLUMNS;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
}

/**
 * The condition panel on top of a back-office list: a label column and a condition column on wide screens,
 * one column on a phone, with Search and Reset under the conditions. The page holds each condition's value.
 */
export function SearchPanel({ variant = "outlined", onSearch, onReset, collapsible, defaultOpen = true, open, onOpenChange, columns = 1, labels, className, children, ...props }: SearchPanelProps) {
  const l = useLabels(allLabels, labels);
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch?.(new FormData(event.currentTarget));
  };
  const keyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement && composing(event)) event.preventDefault();
    props.onKeyDown?.(event);
  };
  const body = (
    <>
      <div data-slot="search-panel-fields" className={cn("grid grid-cols-1", COLUMNS[columns])}>
        {children}
      </div>
      <div data-slot="search-panel-actions" className="flex flex-wrap justify-center gap-xs p-md @max-[12rem]/search-panel:px-xs @max-[8.5rem]/search-panel:px-2xs">
        <Button type="submit" className="min-w-[min(6rem,100%)] @max-[48rem]/search-panel:grow @max-[48rem]/search-panel:basis-[min(6rem,100%)]">
          {l.search}
        </Button>
        <Button type="button" variant="secondary" onClick={onReset} className="min-w-[min(6rem,100%)] @max-[48rem]/search-panel:grow @max-[48rem]/search-panel:basis-[min(6rem,100%)]">
          {l.reset}
        </Button>
      </div>
    </>
  );
  return (
    <form
      role="search"
      aria-label={l.title}
      data-slot="search-panel"
      data-variant={variant}
      noValidate
      {...props}
      onSubmit={submit}
      onKeyDown={keyDown}
      className={cn("group/search-panel @container/search-panel min-w-0 rounded-lg text-body-sm text-fg", variant === "outlined" ? "border border-line bg-surface" : "bg-surface-subtle", className)}
    >
      {collapsible ? (
        <Collapsible defaultOpen={defaultOpen} open={open} onOpenChange={onOpenChange}>
          <div data-slot="search-panel-header" className="flex items-center px-md py-sm @max-[12rem]/search-panel:px-xs @max-[8.5rem]/search-panel:px-2xs">
            <CollapsibleTrigger>{l.title}</CollapsibleTrigger>
          </div>
          {/* Closing only hides the conditions: an uncontrolled input would lose its value if it unmounted. */}
          <CollapsibleContent keepMounted>
            <div className={variant === "outlined" ? "border-t border-line" : undefined}>{body}</div>
          </CollapsibleContent>
        </Collapsible>
      ) : (
        body
      )}
    </form>
  );
}

interface FieldContext {
  controlId: string;
  register: (id: string | undefined) => void;
}

const SearchFieldContext = React.createContext<FieldContext | null>(null);

export interface SearchFieldProps extends React.ComponentProps<"div"> {
  /** The condition's name, in the label column. */
  label: React.ReactNode;
  /** The id of the field's one control, to make the label its label. MultiValueInput takes the label on its own. */
  htmlFor?: string;
  /** With `columns={2}`: take the whole row. */
  wide?: boolean;
}

/**
 * One condition: its label and its controls. With one control (`htmlFor`, or a MultiValueInput) the label is
 * that control's label. With several (a basis, two dates and presets) the field is a group named by the label,
 * so they read as one; name each of those controls too.
 */
export function SearchField({ label, htmlFor, wide, className, children, ...props }: SearchFieldProps) {
  const id = React.useId();
  const labelId = `${id}-label`;
  const [registered, setRegistered] = React.useState<string | undefined>(undefined);
  const context = React.useMemo(() => ({ controlId: htmlFor ?? `${id}-control`, register: setRegistered }), [htmlFor, id]);
  const control = htmlFor ?? registered;
  return (
    <SearchFieldContext.Provider value={context}>
      <div
        role={control ? undefined : "group"}
        aria-labelledby={control ? undefined : labelId}
        data-slot="search-field"
        className={cn(
          "flex min-w-0 flex-col gap-xs border-b border-line group-data-[variant=filled]/search-panel:border-b-0 px-md py-sm @max-[12rem]/search-panel:px-xs @max-[8.5rem]/search-panel:px-2xs @[48rem]/search-panel:col-span-2 @[48rem]/search-panel:grid @[48rem]/search-panel:grid-cols-subgrid @[48rem]/search-panel:gap-0 @[48rem]/search-panel:p-0",
          wide && "col-span-full",
          className,
        )}
        {...props}
      >
        <label id={labelId} htmlFor={control} className="min-w-0 font-medium wrap-anywhere text-fg @[48rem]/search-panel:max-w-[12rem] @[48rem]/search-panel:flex @[48rem]/search-panel:items-center @[48rem]/search-panel:bg-surface-subtle @[48rem]/search-panel:px-md @[48rem]/search-panel:py-sm">
          {label}
        </label>
        <div className={cn("flex min-w-0 flex-wrap items-center gap-xs *:max-w-full @[48rem]/search-panel:px-md @[48rem]/search-panel:py-sm", wide && "@[48rem]/search-panel:col-[2/-1]")}>{children}</div>
      </div>
    </SearchFieldContext.Provider>
  );
}

/** The values in a pasted or typed list: split at commas, spaces, tabs and line breaks, blanks and repeats left out. */
export function splitValues(text: string): { values: string[]; duplicates: number } {
  const all = text.split(/[\s,，、]+/).filter(Boolean);
  const values = [...new Set(all)];
  return { values, duplicates: all.length - values.length };
}

const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i]);

export interface MultiValueInputProps extends Omit<React.ComponentProps<typeof Textarea>, "value" | "defaultValue" | "onChange"> {
  /** The values read, controlled. Setting it from outside (a reset) rewrites the text, one value per line. */
  value?: string[];
  defaultValue?: string[];
  onChange?: (values: string[]) => void;
  /** The most values one search takes. Past it the count turns into an error and the input is `aria-invalid`. */
  max?: number;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultValueLabels>;
}

/**
 * Many values in one input, such as order numbers pasted from a spreadsheet: separated by commas, spaces or
 * line breaks. It says how many it read, and how many repeats it left out.
 */
export function MultiValueInput({ value, defaultValue, onChange, max, labels, id, name, rows = 3, className, "aria-describedby": describedBy, ...props }: MultiValueInputProps) {
  const l = useLabels(allValueLabels, labels);
  const field = React.useContext(SearchFieldContext);
  const countId = React.useId();
  const controlId = id ?? field?.controlId;
  const [text, setText] = React.useState(() => (value ?? defaultValue ?? []).join("\n"));
  const parsed = splitValues(text);

  // A value set from outside that is not what the text reads (a reset) replaces the text.
  const [lastValue, setLastValue] = React.useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    if (value && !sameList(value, parsed.values)) setText(value.join("\n"));
  }

  React.useLayoutEffect(() => {
    if (!field || id) return;
    field.register(field.controlId);
    return () => field.register(undefined);
  }, [field, id]);

  const count = parsed.values.length;
  const tooMany = max !== undefined && count > max;
  return (
    <div data-slot="multi-value-input" className={cn("flex w-full min-w-0 flex-col gap-2xs", className)}>
      <Textarea
        id={controlId}
        rows={rows}
        value={text}
        aria-invalid={tooMany || undefined}
        aria-describedby={cn(describedBy, countId) || undefined}
        onChange={(event) => {
          const next = splitValues(event.target.value);
          setText(event.target.value);
          if (!sameList(next.values, parsed.values)) onChange?.(next.values);
        }}
        {...props}
      />
      <p id={countId} aria-live="polite" className={cn("text-label-sm", tooMany ? "text-danger-fg" : "text-fg-subtle")}>
        {count === 0 ? l.hint : tooMany ? l.tooMany(count, max!) : l.count(count, parsed.duplicates)}
      </p>
      {name && parsed.values.map((v) => <input key={v} type="hidden" name={name} value={v} />)}
    </div>
  );
}
