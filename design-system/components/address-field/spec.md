# Address field

An address in three steps: search, pick a result, then type the detail (apartment, unit, floor). It has no address provider built in: the product's `onSearch` does the lookup, with whichever service fits its country.

## Usage

- Editing the query removes the previous results and retry action immediately. A late response cannot replace a newer query or its error message.
- Use it in a form that needs a postal address: shipping, a business address, a store's location.
- Pass `onSearch(query)`, which resolves to `{ postcode, address, extra? }[]`. `address` is the line that goes on a label; `extra` helps tell results apart (the lot-number address, a building name, a district). Call the provider through your own server, so its key stays secret.
- The value is `{ postcode, address, detail }`. `onChange` gets the whole value; on a pick its second argument is the result, with `extra`, if you want to keep it.
- Give the field an `id` for ErrorSummary: it sits on the control that needs input next (the search box until an address is picked, then the detail box). Pass `invalid` and `error` for a form error.
- Don't use it for a country or region alone (a Select), or where the provider's own embedded widget is required (the Daum Postcode popup draws its own search UI and does not return results to `onSearch`).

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

## States

- `default` — nothing picked: a search box, a Search button and the hint → `Default`
- `results` — the matches as a list under the box, each with its postcode and `extra` → `Results`
- `searching` — `onSearch` has not answered: "Searching…" under the box → `Searching`
- `no-results` — nothing matched: what to try instead, in `color.danger.fg` → `NoResults`
- `empty-query` — Search pressed with an empty box: what to type; `onSearch` is not called → `EmptyQuery`
- `search-failed` — `onSearch` rejected: says so, with Try again → `SearchFailed`
- `SearchRetried` keeps the query and returns focus to the search box. Down Arrow reaches the first match. Duplicate submissions of the same query are blocked while searching.
- `picked` — a result picked: the address fills in and focus moves to the detail box → `Picked`
- `changing` — Change address goes back to the search, with Keep current address → `Changing`
- `disabled` — `disabled`: every control in the fieldset is disabled → `Disabled`
- Hover tints a result `color.surface.muted`.

## Accessibility

- Role: a `fieldset` named by its legend (`label`, default "Address"). The search box is a `searchbox` labelled `labels.search` (visually hidden, the legend and hint are visible); results are a list of buttons named `labels.resultsList`.
- Keyboard: Enter in the search box searches and never submits the surrounding form; the Enter that ends an IME composition (Korean, Japanese) only confirms the composition. ↓ moves from the box into the results, ↑ and ↓ move between them (↑ from the first goes back to the box), Enter or Space picks.
- Focus: after a pick it moves to the detail box; after Change address, to the search box; after Keep current address, back to Change address.
- A `role="status"` line, in the same place in both steps, announces searching, the count of results, no results, a failure and the address picked.
- Built-in text: English by default; pass `labels` with only the entries to change. Counts and the pick are functions: `results: (n) => \`주소 ${n}개를 찾았어요\``, `selected: (address) => \`${address} 주소를 골랐어요\``.

## Spacing

- `spacing.sm` between the steps of the field (search, status, results); `spacing.2xs` between a label, its control and its hint; `spacing.xs` between the search box and its button.
- Results sit in a `radius.md` box with a `color.line.default` border and dividers; each result has `spacing.sm` by `spacing.xs` padding, its address `text.body-sm` and `extra` `text.label-sm` in `color.fg.subtle`.
- The picked address sits in a `radius.md` box on `color.surface.subtle` with the same padding.

```pottery-rules
{
  "AddressField": { "gap": "spacing.sm" }
}
```
