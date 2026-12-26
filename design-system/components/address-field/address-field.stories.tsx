import * as React from "react";
import { AddressField, type AddressResult, type AddressValue } from "@/components/ui/address-field";
import { sample } from "@/lib/sample";

export default { title: "Forms/Address field", component: AddressField };

// English is written out (the built-in text) so the pseudo-translation check covers the built-in labels too.
const labels = () =>
  sample({
    en: {
      legend: "Address",
      search: "Search for an address",
      searchHint: "Street, building or postcode",
      searchButton: "Search",
      searching: "Searching…",
      results: (n: number) => (n === 1 ? "1 address found" : `${n} addresses found`),
      resultsList: "Addresses found",
      noResults: "No addresses found. Check the spelling, or search by street name or postcode.",
      emptyQuery: "Enter a street, building or postcode to search.",
      failed: "Couldn't search for addresses. Try again.",
      retry: "Try again",
      cancel: "Keep current address",
      postcode: "Postcode",
      change: "Change address",
      detail: "Detail address",
      detailHint: "Apartment, unit or floor",
      selected: (address: string) => `Selected ${address}`,
    },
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

// Fake results. A product's onSearch calls its provider instead; the spec shows Kakao, juso.go.kr and Google Places.
const addresses = (): AddressResult[] =>
  sample({
    en: [
      { postcode: "94103", address: "1450 Market Street, San Francisco, CA", extra: "Mid-Market" },
      { postcode: "94105", address: "1 Market Street, San Francisco, CA", extra: "Financial District" },
      { postcode: "98101", address: "1450 Market Place, Seattle, WA", extra: "Downtown" },
    ],
    ko: [
      { postcode: "06236", address: "서울특별시 강남구 테헤란로 152", extra: "역삼동 737, 강남파이낸스센터" },
      { postcode: "06164", address: "서울특별시 강남구 테헤란로 521", extra: "삼성동 159, 파르나스타워" },
      { postcode: "13529", address: "경기도 성남시 분당구 판교역로 166", extra: "백현동 532, 판교 아이스퀘어" },
    ],
  });

const query = () => sample({ en: "Market", ko: "테헤란로" });
const searchFor = () => sample({ en: "Search for an address", ko: "주소 검색" });
const searchButton = () => sample({ en: "Search", ko: "검색" });

// Matches without accents and brackets, so the pseudo-translated query still finds the pseudo-translated rows.
const plain = (text: string) => text.normalize("NFD").replace(/[\p{M}[\]·]/gu, "").trim().toLowerCase();
const finds = (q: string) => Promise.resolve(addresses().filter((a) => plain(`${a.postcode} ${a.address} ${a.extra}`).includes(plain(q))));
const neverAnswers = () => new Promise<AddressResult[]>(() => undefined);
const fails = () => Promise.reject(new Error("Address service timed out"));

const blank: AddressValue = { postcode: "", address: "", detail: "" };

function Demo({ initial = blank, onSearch = finds, ...props }: { initial?: AddressValue } & Partial<React.ComponentProps<typeof AddressField>>) {
  const [value, setValue] = React.useState(initial);
  return (
    <div className="max-w-[32rem]">
      <AddressField id="office-address" value={value} onChange={setValue} onSearch={onSearch} labels={labels()} {...props} />
    </div>
  );
}

const picked = (): AddressValue => ({ postcode: addresses()[0].postcode, address: addresses()[0].address, detail: "" });

/** Nothing picked yet: a search box and its hint. */
export const Default = {
  args: { label: labels().legend, required: false, disabled: false, invalid: false },
  render: (args: React.ComponentProps<typeof Demo>) => <Demo {...args} />,
};

/** Searching shows the matches; ↓ moves from the box into the list. */
export const Results = {
  tags: ["reflow"],
  render: () => <Demo />,
  flow: () => [
    { fill: { label: searchFor(), value: query() } },
    { click: { role: "button", name: searchButton() } },
    { waitFor: { role: "list", name: sample({ en: "Addresses found", ko: "찾은 주소" }) } },
  ],
};

/** Local fixture. Neither the query nor the address goes to a third party. */
export const LocalSearch = {
  ...Results,
  tags: ["data-loading", "reflow"],
  render: () => <Demo onSearch={async q => {
    const response = await fetch(new URL("./address-sample.json", import.meta.url), { cache: "no-store" });
    if (!response.ok) throw new Error("Address sample unavailable");
    const rows = sample(await response.json() as { en: AddressResult[]; ko: AddressResult[] });
    return rows.filter(row => plain(row.address).includes(plain(q)));
  }} />,
};

/** The provider has not answered yet. */
export const Searching = {
  render: () => <Demo onSearch={neverAnswers} />,
  flow: () => [{ fill: { label: searchFor(), value: query() } }, { click: { role: "button", name: searchButton() } }],
};

/** Nothing matched: what to try instead. */
export const NoResults = {
  render: () => <Demo />,
  flow: () => [{ fill: { label: searchFor(), value: sample({ en: "Zzyzx Plaza", ko: "없는길 999" }) } }, { click: { role: "button", name: searchButton() } }],
};

/** Search pressed with an empty box: what to type. */
export const EmptyQuery = {
  render: () => <Demo />,
  flow: () => [{ click: { role: "button", name: searchButton() } }],
};

/** The provider failed: the person can search again. */
export const SearchFailed = {
  tags: ["reflow"],
  render: () => <Demo onSearch={fails} />,
  flow: () => [
    { fill: { label: searchFor(), value: query() } },
    { click: { role: "button", name: searchButton() } },
    { waitFor: { role: "button", name: sample({ en: "Try again", ko: "다시 시도" }) } },
  ],
};

/** A retry uses the same query. Focus stays in the search box, ready for the down arrow. */
export const SearchRetried = {
  tags: ["reflow", "density-aware"],
  render: function Retry() {
    const first = React.useRef(true);
    return <Demo onSearch={q => {
      if (!first.current) return finds(q);
      first.current = false;
      return fails();
    }} />;
  },
  flow: () => [...SearchFailed.flow(), { click: { role: "button", name: labels().retry } },
    { waitFor: { role: "list", name: labels().resultsList } }],
  keyboardFlow: () => {
    const box = { role: "searchbox", name: searchFor() };
    const retry = { role: "button", name: labels().retry };
    return [
      { press: "Tab" }, { expectFocus: box }, { press: "0" }, { press: "Enter" }, { waitFor: retry },
      { press: "Tab" }, { press: "Tab" }, { expectFocus: retry }, { press: "Enter" },
      { waitFor: { role: "list", name: labels().resultsList } }, { expectFocus: box },
      { press: "ArrowDown" }, { press: "Enter" }, { expectFocus: { role: "textbox", name: labels().detail } },
    ];
  },
};

/** Picking a result fills the address and moves focus to the detail box. */
export const Picked = {
  render: () => <Demo />,
  flow: () => [
    { fill: { label: searchFor(), value: query() } },
    { click: { role: "button", name: searchButton() } },
    { click: { role: "button", name: sample({ en: "1450 Market Street, San Francisco, CA", ko: "서울특별시 강남구 테헤란로 152" }) } },
  ],
};

/** A location search can finish at selection, even if the provider has no postcode. */
export const SelectionOnly = {
  tags: ["reflow"],
  render: () => (
    <Demo
      label={sample({ en: "Meeting point", ko: "만날 장소" })}
      labels={{ ...labels(), searchHint: sample({ en: "Street or building", ko: "도로명 또는 건물명" }) }}
      detail="hidden"
      onSearch={async () => [{ address: addresses()[0].address }]}
    />
  ),
  flow: Picked.flow,
  keyboardFlow: () => [
    { press: "Tab" }, { press: "1" }, { press: "Enter" }, { waitFor: { role: "list", name: labels().resultsList } },
    { press: "ArrowDown" }, { press: "Enter" }, { expectFocus: { role: "button", name: labels().change } },
    { press: "Enter" }, { expectFocus: { role: "searchbox", name: searchFor() } },
  ],
};

export const OptionalDetail = {
  render: () => <Demo required detail="optional" initial={picked()} />,
};

/** A complete address: the picked address, then the detail typed after it. */
export const Filled = {
  render: () => <Demo initial={{ ...picked(), detail: sample({ en: "Apt 4B", ko: "12층 1203호" }) }} />,
};

/** Changing a picked address: back to the search, with a way to keep the one already there. */
export const Changing = {
  render: () => <Demo initial={{ ...picked(), detail: sample({ en: "Apt 4B", ko: "12층 1203호" }) }} />,
  flow: () => [{ click: { role: "button", name: sample({ en: "Change address", ko: "주소 변경" }) } }],
};

/** An error from the form, under the control that needs input next. */
export const Invalid = {
  render: () => <Demo invalid error={sample({ en: "Search for an address and pick one", ko: "주소를 검색해서 골라 주세요" })} />,
};

/** `disabled`: nothing in the field can be used. */
export const Disabled = {
  render: () => <Demo initial={{ ...picked(), detail: sample({ en: "Apt 4B", ko: "12층 1203호" }) }} disabled />,
};
