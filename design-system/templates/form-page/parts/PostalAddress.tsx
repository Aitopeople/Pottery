import { AddressField, type AddressResult, type AddressValue } from "@/components/ui/address-field";
import { sample } from "@/lib/sample";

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

const labels = () =>
  sample({
    en: undefined,
    ko: {
      legend: "주소",
      search: "주소 검색",
      searchHint: "도로명, 건물명 또는 우편번호",
      searchButton: "검색",
      searching: "검색하는 중…",
      results: (n: number) => `주소 ${n}개를 찾았어요`,
      resultsList: "찾은 주소",
      noResults: "찾은 주소가 없어요. 맞춤법을 확인하거나 도로명이나 우편번호로 검색해 보세요.",
      emptyQuery: "검색할 도로명, 건물명 또는 우편번호를 입력해 주세요.",
      failed: "주소를 검색하지 못했어요. 다시 시도해 주세요.",
      retry: "다시 시도",
      cancel: "지금 주소 유지",
      postcode: "우편번호",
      change: "주소 변경",
      detail: "상세 주소",
      detailHint: "동, 호수, 층",
      selected: (address: string) => `${address} 주소를 골랐어요`,
    },
  });

/**
 * An example part: a postal address found through the product's search, for the fields a Korean store
 * needs (a return address). The flow is `AddressField`'s; the provider is the product's. A page with no
 * address deletes this part and the `address` field kind.
 */
export function PostalAddress({ id, label, description, value, onChange, onSearch, required, error }: PostalAddressProps) {
  return (
    <div className="flex flex-col gap-2xs">
      <AddressField id={id} label={label} value={value} onChange={(next) => onChange(next)} onSearch={onSearch} required={required} invalid={Boolean(error)} error={error} labels={labels()} />
      {description && <p className="text-body-sm text-fg-subtle">{description}</p>}
    </div>
  );
}
