import * as React from "react";
import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn, isComposing } from "@/lib/utils";
import { RegionPortal } from "@/lib/region-portal";

const defaultLabels = {
  open: "Show options",
  /** Name of the row of chips, with `multiple`. */
  selected: "Selected",
  /** Name of a chip's remove button, with `multiple`. */
  remove: (label: string) => `Remove ${label}`,
  /** Read after a chip's name, with `multiple`. */
  chipHint: "Press Backspace or Delete to remove",
  /** Read after the input's name when something is chosen, with `multiple`. */
  selectedCount: (count: number) => `${count} selected. From the start of the input, press Left Arrow to reach them`,
  /** Shown when no option matches, unless `emptyText` is passed. */
  empty: "No matches",
};
const koreanLabels: typeof defaultLabels = {
  open: "목록 열기",
  selected: "고른 항목",
  remove: (label) => `${label} 빼기`,
  chipHint: "Backspace나 Delete를 누르면 빠져요",
  selectedCount: (count) => `${count}개를 골랐어요. 입력 맨 앞에서 왼쪽 화살표를 누르면 고른 항목으로 가요`,
  empty: "맞는 항목이 없어요",
};
const allLabels = { en: defaultLabels, ko: koreanLabels };

export type ComboboxLabels = typeof defaultLabels;

export interface ComboboxOption {
  label: string;
  value: string;
}

interface ComboboxBaseProps {
  options: ComboboxOption[];
  placeholder?: string;
  emptyText?: string;
  /** Called with the input's text when it changes: typing, clearing, or picking. Use it to request options from a server. */
  onInputValueChange?: (text: string) => void;
  /** Set false when `options` already are the matches, e.g. from a server. By default the typed text filters their labels. */
  filter?: boolean;
  disabled?: boolean;
  /** Submits the chosen value with the form around it; with `multiple`, one entry per value. */
  name?: string;
  /** The form cannot be submitted while nothing is chosen. */
  required?: boolean;
  /** Open the popup on first render. */
  defaultOpen?: boolean;
  autoFocus?: boolean;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<ComboboxLabels>;
  renderOption?: (option: ComboboxOption) => React.ReactNode;
  unstyled?: boolean;
  classNames?: Partial<Record<"group" | "input" | "chips" | "chip" | "chipLabel" | "chipRemove" | "trigger" | "positioner" | "popup" | "empty" | "list" | "item" | "indicator", string>>;
  className?: string;
  "aria-label"?: string;
}

export interface ComboboxSingleProps extends ComboboxBaseProps {
  multiple?: false;
  /** The chosen option, or `null` for none, when controlled. */
  value?: ComboboxOption | null;
  defaultValue?: ComboboxOption | null;
  onValueChange?: (value: ComboboxOption | null) => void;
}

export interface ComboboxMultipleProps extends ComboboxBaseProps {
  /** Pick several options; each shows as a chip in the input. */
  multiple: true;
  /** The chosen options' values, in the order they were picked, when controlled. */
  value?: string[];
  /** The chosen values on first render, when uncontrolled. */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}

export type ComboboxProps = ComboboxSingleProps | ComboboxMultipleProps;

// The Enter that commits a Korean (or any IME) composition only commits it. Base UI skips keyCode 229
// only, and a composing Enter can come with `isComposing` alone, so stop its handler here too.
const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement> & { preventBaseUIHandler: () => void }) => {
  if (event.key === "Enter" && isComposing(event)) event.preventBaseUIHandler();
};

const toLabel = (o: ComboboxOption) => o.label;
const sameOption = (a: ComboboxOption, b: ComboboxOption) => a.value === b.value;

export function Combobox(props: ComboboxProps) {
  return props.multiple ? <MultipleCombobox {...props} /> : <SingleCombobox {...props} />;
}

function SingleCombobox({ options, placeholder, emptyText, labels, unstyled, classNames, className, value, onValueChange, onInputValueChange, filter = true, defaultValue, disabled, defaultOpen, autoFocus, ...props }: ComboboxSingleProps) {
  const l = useLabels(allLabels, labels);
  return (
    <BaseCombobox.Root
      items={options}
      value={value}
      defaultValue={defaultValue}
      onInputValueChange={(text, details) => {
        // Base UI fills the label before the owner accepts a pick. On a fast reopen
        // that pending label can filter out the real selection and trigger a search.
        // Controlled inputs sync from the accepted value on the next render.
        if (value !== undefined && details.reason === "item-press") {
          details.cancel();
          return;
        }
        onInputValueChange?.(text);
      }}
      filter={filter ? undefined : null}
      disabled={disabled}
      name={props.name}
      required={props.required}
      defaultOpen={defaultOpen}
      onValueChange={(v) => onValueChange?.(v as ComboboxOption | null)}
      itemToStringLabel={toLabel}
      isItemEqualToValue={sameOption}
    >
      <BaseCombobox.InputGroup data-slot="combobox" className={cn(!unstyled && "cn-group", classNames?.group, className)}>
        <BaseCombobox.Input placeholder={placeholder} aria-label={props["aria-label"]} autoFocus={autoFocus} className={cn(!unstyled && "cn-input", classNames?.input)} onKeyDown={onInputKeyDown} />
        <ComboboxTrigger unstyled={unstyled} classNames={classNames} label={l.open} />
      </BaseCombobox.InputGroup>
      <ComboboxPopup renderOption={props.renderOption} unstyled={unstyled} classNames={classNames} emptyText={emptyText ?? l.empty} />
    </BaseCombobox.Root>
  );
}

function MultipleCombobox({ options, placeholder, emptyText, labels, unstyled, classNames, className, value, defaultValue, onValueChange, onInputValueChange, filter = true, disabled, defaultOpen, autoFocus, ...props }: ComboboxMultipleProps) {
  const l = useLabels(allLabels, labels);
  const [inner, setInner] = React.useState<string[]>(defaultValue ?? []);
  const values = value ?? inner;
  // A chosen value can be missing from `options`: retired, or replaced by the next server search. Keep it,
  // under the last label seen for it.
  const [seen, setSeen] = React.useState(() => ({ options, byValue: new Map(options.map((o) => [o.value, o])) }));
  if (seen.options !== options) setSeen({ options, byValue: new Map([...seen.byValue, ...options.map((o) => [o.value, o] as const)]) });
  const chosen = values.map((v) => seen.byValue.get(v) ?? { label: v, value: v });
  return (
    <BaseCombobox.Root
      multiple
      items={options}
      value={chosen}
      onValueChange={(next) => {
        const nextValues = (next as ComboboxOption[]).map((o) => o.value);
        setInner(nextValues);
        onValueChange?.(nextValues);
      }}
      onInputValueChange={(text) => onInputValueChange?.(text)}
      filter={filter ? undefined : null}
      // Picking several options is the point: keep the list open after each pick.
      onOpenChange={(open, details) => {
        if (!open && details.reason === "item-press") details.cancel();
      }}
      disabled={disabled}
      name={props.name}
      required={props.required}
      defaultOpen={defaultOpen}
      itemToStringLabel={toLabel}
      isItemEqualToValue={sameOption}
    >
      <BaseCombobox.InputGroup data-slot="combobox" data-multiple="" className={cn(!unstyled && "cn-chips-group", classNames?.group, className)}>
        <BaseCombobox.Chips className={cn(!unstyled && "cn-chips", classNames?.chips)} aria-label={chosen.length > 0 ? l.selected : undefined}>
          {chosen.map((option) => (
            <BaseCombobox.Chip key={option.value} className={cn(!unstyled && "cn-chip", classNames?.chip)} aria-description={l.chipHint}>
              <span className={cn(!unstyled && "cn-chip-label", classNames?.chipLabel)}>{option.label}</span>
              <BaseCombobox.ChipRemove className={cn(!unstyled && "cn-chip-remove", classNames?.chipRemove)} aria-label={l.remove(option.label)}>
                <svg className={unstyled ? undefined : "size-icon-sm shrink-0"} viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="m3 3 6 6M9 3 3 9" strokeLinecap="round" />
                </svg>
              </BaseCombobox.ChipRemove>
            </BaseCombobox.Chip>
          ))}
          <BaseCombobox.Input
            placeholder={chosen.length > 0 ? undefined : placeholder}
            aria-label={props["aria-label"]}
            aria-description={chosen.length > 0 ? l.selectedCount(chosen.length) : undefined}
            autoFocus={autoFocus}
            className={cn(!unstyled && "cn-chips-input", classNames?.input)}
            onKeyDown={onInputKeyDown}
          />
        </BaseCombobox.Chips>
        <ComboboxTrigger unstyled={unstyled} classNames={classNames} label={l.open} />
      </BaseCombobox.InputGroup>
      <ComboboxPopup renderOption={props.renderOption} unstyled={unstyled} classNames={classNames} emptyText={emptyText ?? l.empty} />
    </BaseCombobox.Root>
  );
}

function ComboboxTrigger({ label, unstyled, classNames }: { label: string } & Pick<ComboboxBaseProps, "unstyled" | "classNames">) {
  return (
    <BaseCombobox.Trigger className={cn(!unstyled && "cn-trigger", classNames?.trigger)} aria-label={label}>
      <svg className={unstyled ? undefined : "size-icon-md shrink-0"} viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </BaseCombobox.Trigger>
  );
}

function ComboboxPopup({ renderOption, emptyText, unstyled, classNames }: { emptyText: string } & Pick<ComboboxBaseProps, "renderOption" | "unstyled" | "classNames">) {
  return (
    <RegionPortal of={BaseCombobox.Portal}>
      <BaseCombobox.Positioner className={cn(!unstyled && "cn-positioner", classNames?.positioner)} sideOffset={4}>
        <BaseCombobox.Popup className={cn(!unstyled && "cn-popup", classNames?.popup)}>
          <BaseCombobox.Empty className={cn(!unstyled && "cn-empty", classNames?.empty)}>{emptyText}</BaseCombobox.Empty>
          <BaseCombobox.List className={cn(!unstyled && "cn-list", classNames?.list)}>
            {(option: ComboboxOption) => (
              <BaseCombobox.Item key={option.value} value={option} className={cn(!unstyled && "cn-item", classNames?.item)}>
                <BaseCombobox.ItemIndicator className={cn(!unstyled && "cn-indicator", classNames?.indicator)}>
                  <svg className={unstyled ? undefined : "size-icon-sm shrink-0"} viewBox="0 0 12 12" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.75"><path d="M2.5 6.25 5 8.5l4.5-5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </BaseCombobox.ItemIndicator>
                <span className={unstyled ? undefined : "col-start-2"}>{renderOption ? renderOption(option) : option.label}</span>
              </BaseCombobox.Item>
            )}
          </BaseCombobox.List>
        </BaseCombobox.Popup>
      </BaseCombobox.Positioner>
    </RegionPortal>
  );
}
