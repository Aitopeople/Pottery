# Address field

AddressField searches for and selects an address. It manages pending requests, retry, keyboard navigation and focus. The caller supplies the lookup and decides whether to collect another line.

## Usage

- Use it for a list of address matches. Use a Select for a region alone. A provider that draws its own search widget needs its own integration.
- Editing the query removes stale results and retry actions. Late replies cannot replace a newer search.
- Give the field an `id` for ErrorSummary. It follows the current control. Pass `invalid` and `error` for a form error.

## Caller decisions

- Supply `onSearch(query)` returning matches with `address` and optional `postcode` and `extra`. Use `extra` to distinguish similar addresses. Keep provider credentials on the server. Adapt hints and labels to what users can search.
- Control `value` with `{ postcode, address, detail }`. On selection, `onChange` receives the new value and the selected result. A missing postcode becomes an empty string. Picking a new address clears the previous detail.
- Set `required` for the search. By default the detail input follows it. Set `detail="optional"` or `detail="required"` independently, or use `detail="hidden"` to finish at selection. The form owns validation and submission.

## Examples

### Connecting a provider

Each example is a sketch for the product's server; check the provider's current documentation, terms and quotas.

```ts
// Kakao Local API: address search (REST key, server side)
async function searchKakao(query: string): Promise<AddressResult[]> {
  const res = await fetch(`https://dapi.kakao.com/v2/local/search/address.json?query=${encodeURIComponent(query)}`, {
    headers: { Authorization: `KakaoAK ${process.env.KAKAO_REST_KEY}` },
  });
  const { documents } = await res.json();
  return documents
    .filter((d: any) => d.road_address)
    .map((d: any) => ({ postcode: d.road_address.zone_no, address: d.road_address.address_name, extra: [d.address?.address_name, d.road_address.building_name].filter(Boolean).join(", ") }));
}

// juso.go.kr: Korea's road-name address API (approval key, server side)
async function searchJuso(query: string): Promise<AddressResult[]> {
  const url = `https://business.juso.go.kr/addrlink/addrLinkApi.do?confmKey=${process.env.JUSO_KEY}&keyword=${encodeURIComponent(query)}&currentPage=1&countPerPage=10&resultType=json`;
  const { results } = await (await fetch(url)).json();
  return (results.juso ?? []).map((j: any) => ({ postcode: j.zipNo, address: j.roadAddr, extra: [j.jibunAddr, j.bdNm].filter(Boolean).join(", ") }));
}

// Google Places API (New): autocomplete, then the picked place's components (server side)
async function searchGoogle(query: string): Promise<AddressResult[]> {
  const res = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": process.env.GOOGLE_KEY! },
    body: JSON.stringify({ input: query, includedPrimaryTypes: ["street_address", "premise"] }),
  });
  const { suggestions = [] } = await res.json();
  return Promise.all(
    suggestions.slice(0, 5).map(async (s: any) => {
      const place = await (await fetch(`https://places.googleapis.com/v1/places/${s.placePrediction.placeId}`, {
        headers: { "X-Goog-Api-Key": process.env.GOOGLE_KEY!, "X-Goog-FieldMask": "formattedAddress,addressComponents" },
      })).json();
      const postcode = place.addressComponents?.find((c: any) => c.types.includes("postal_code"))?.longText ?? "";
      return { postcode, address: place.formattedAddress, extra: s.placePrediction.structuredFormat?.secondaryText?.text };
    }),
  );
}
```

## Variants

- `invalid` — `invalid` and `error`: the error under the control that needs input next, its border in `color.danger.fg` → `Invalid`
- `filled` — a complete value: the picked address in a box with Change address, and the detail typed after it → `Filled`
- `selection-only` — `detail="hidden"` finishes at selection, including results without a postcode → `SelectionOnly`
- `optional-detail` — a required address with optional detail → `OptionalDetail`

## Narrow screens

Keep the chosen address and detail entry in reading order. Return focus after lookup even if the keyboard reduced the usable height.

## States

- `default` — nothing picked: a search box, a Search button and the hint → `Default`
- `results` — the matches as a list under the box, with postcode and `extra` when available → `Results`
- `searching` — `onSearch` has not answered: "Searching…" under the box → `Searching`
- `no-results` — nothing matched: what to try instead, in `color.danger.fg` → `NoResults`
- `empty-query` — Search pressed with an empty box: what to type; `onSearch` is not called → `EmptyQuery`
- `search-failed` — `onSearch` rejected: says so, with Try again → `SearchFailed`
- `SearchRetried` keeps the query and returns focus to the search box. Down Arrow reaches the first match. Duplicate submissions of the same query are blocked while searching.
- `picked` — a result picked: the address fills in and focus moves to the detail box when shown → `Picked`
- `changing` — Change address goes back to the search, with Keep current address → `Changing`
- `disabled` — `disabled`: every control in the fieldset is disabled → `Disabled`
- Hover tints a result `color.surface.muted`.

## Accessibility

- Role: a `fieldset` named by its legend (`label`, default "Address"). The search box is a `searchbox` labelled `labels.search` (visually hidden, the legend and hint are visible); results are a list of buttons named `labels.resultsList`.
- Keyboard: Enter in the search box searches and never submits the surrounding form; the Enter that ends an IME composition (Korean, Japanese) only confirms the composition. ↓ moves from the box into the results, ↑ and ↓ move between them (↑ from the first goes back to the box), Enter or Space picks.
- After selection, focus and the field ID move to the detail input, or to Change address if detail is hidden. In the latter case `aria-describedby` associates the button with any form error. Change address focuses search. Keep current address returns focus to Change address.
- A `role="status"` line, in the same place in both steps, announces searching, the count of results, no results, a failure and the address picked.
- Built-in text: English or Korean, by the PotteryProvider's or the page's language ("Search for an address", the hints, the results and the errors). Pass `labels` with only the entries to change; `results` and `selected` are functions that place the count and the address.

## Spacing

- `spacing.sm` between the steps of the field (search, status, results); `spacing.2xs` between a label, its control and its hint; `spacing.xs` between the search box and its button.
- Results sit in a `radius.md` box with a `color.line.default` border and dividers; each result has `spacing.sm` by `spacing.xs` padding, its address `text.body-sm` and `extra` `text.label-sm` in `color.fg.subtle`. Coarse pointers get a minimum result height of `spacing.touch`.
- The picked address sits in a `radius.md` box on `color.surface.subtle` with the same padding.

```pottery-rules
{
  "AddressField": { "gap": "spacing.sm" }
}
```
