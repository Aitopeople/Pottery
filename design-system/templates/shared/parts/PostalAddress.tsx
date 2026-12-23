import { AddressField, type AddressResult, type AddressValue } from "@/components/ui/address-field";

export interface PostalAddressProps {
  /** On the control that needs input next; the error summary links here. */
  id: string;
  /** The address's role, as the legend: "Return address". */
  label: string;
  /** What the address is used for, when the legend does not say it. */
  description?: string;
  value: AddressValue;
  onChange: (value: AddressValue) => void;
  /** The product's address provider (Kakao, juso.go.kr, Google Places …): the template ships none. */
  onSearch: (query: string) => Promise<AddressResult[]>;
  required?: boolean;
  error?: string;
}

/**
 * An example part: a postal address found through the product's search, for the fields a Korean store
 * needs (a return address). The flow is `AddressField`'s; the provider is the product's. A page with no
 * address deletes this part and the `address` field kind.
 */
export function PostalAddress({ id, label, description, value, onChange, onSearch, required, error }: PostalAddressProps) {
  return (
    <div className="flex flex-col gap-2xs">
      <AddressField id={id} label={label} value={value} onChange={(next) => onChange(next)} onSearch={onSearch} required={required} invalid={Boolean(error)} error={error} />
      {description && <p className="text-body-sm text-fg-subtle">{description}</p>}
    </div>
  );
}
