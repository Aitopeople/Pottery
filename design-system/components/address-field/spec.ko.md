# Address field

3단계 주소 입력. 검색하고, 결과를 고르고, 상세 주소(동, 호수, 층)를 입력한다. 주소 공급자를 내장하지 않는다. 제품의 `onSearch`가 그 나라에 맞는 서비스로 찾는다.

## 사용

- 검색어를 고치면 이전 결과와 재시도 버튼을 바로 지운다. 이전 검색의 응답이 늦게 와도 새 검색어나 오류 메시지를 덮어쓰지 않는다.
- 우편 주소가 필요한 폼에 쓴다. 배송지, 사업장 주소, 매장 위치 같은 것이다.
- `{ postcode, address, extra? }[]`로 끝나는 `onSearch(query)`를 넘긴다. `address`는 송장에 들어갈 한 줄이고, `extra`는 결과를 구별하는 데 돕는다(지번 주소, 건물명, 지역). 키가 드러나지 않도록 공급자는 제품의 서버를 거쳐 부른다.
- 값은 `{ postcode, address, detail }`이다. `onChange`는 값 전체를 받는다. 결과를 고를 때는 두 번째 인수로 고른 결과(`extra` 포함)를 받으니, 남기려면 쓴다.
- ErrorSummary용으로 `id`를 준다. 다음에 입력할 컨트롤에 붙는다(주소를 고르기 전에는 검색 상자, 고른 뒤에는 상세 주소 상자). 폼 오류는 `invalid`와 `error`로 넘긴다.
- 나라나 지역만 고를 때(Select), 공급자가 자기 위젯을 그대로 써야 할 때(다음 우편번호 팝업은 검색 화면을 직접 그리고 결과를 `onSearch`로 돌려주지 않는다)는 쓰지 않는다.

### 공급자 연결

예시는 제품 서버용 밑그림이다. 공급자의 최신 문서, 약관, 할당량을 확인한다.

```ts
// 카카오 로컬 API: 주소 검색 (REST 키, 서버에서)
async function searchKakao(query: string): Promise<AddressResult[]> {
  const res = await fetch(`https://dapi.kakao.com/v2/local/search/address.json?query=${encodeURIComponent(query)}`, {
    headers: { Authorization: `KakaoAK ${process.env.KAKAO_REST_KEY}` },
  });
  const { documents } = await res.json();
  return documents
    .filter((d: any) => d.road_address)
    .map((d: any) => ({ postcode: d.road_address.zone_no, address: d.road_address.address_name, extra: [d.address?.address_name, d.road_address.building_name].filter(Boolean).join(", ") }));
}

// juso.go.kr: 도로명주소 검색 API (승인키, 서버에서)
async function searchJuso(query: string): Promise<AddressResult[]> {
  const url = `https://business.juso.go.kr/addrlink/addrLinkApi.do?confmKey=${process.env.JUSO_KEY}&keyword=${encodeURIComponent(query)}&currentPage=1&countPerPage=10&resultType=json`;
  const { results } = await (await fetch(url)).json();
  return (results.juso ?? []).map((j: any) => ({ postcode: j.zipNo, address: j.roadAddr, extra: [j.jibunAddr, j.bdNm].filter(Boolean).join(", ") }));
}

// Google Places API (New): 자동완성 후 고른 장소의 구성 요소 (서버에서)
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

## 변형

- `invalid` — `invalid`와 `error`: 다음에 입력할 컨트롤 아래에 오류, 테두리는 `color.danger.fg` → `Invalid`
- `filled` — 완성된 값. 고른 주소가 주소 변경 버튼과 함께 상자에 있고, 그 뒤에 입력한 상세 주소 → `Filled`

## 상태

- `default` — 아직 고르지 않았다. 검색 상자, 검색 버튼, 도움말 → `Default`
- `results` — 상자 아래 목록으로 찾은 주소, 각각 우편번호와 `extra`와 함께 → `Results`
- `searching` — `onSearch`가 아직 답하지 않았다. 상자 아래 "검색하는 중…" → `Searching`
- `no-results` — 맞는 주소가 없다. 대신 해 볼 일을 `color.danger.fg`로 → `NoResults`
- `empty-query` — 빈 상자로 검색을 눌렀다. 무엇을 입력할지 말하고 `onSearch`는 부르지 않는다 → `EmptyQuery`
- `search-failed` — `onSearch`가 실패했다. 그렇다고 말하고 다시 시도 버튼을 준다 → `SearchFailed`
- `SearchRetried`는 검색어를 유지한 채 검색창으로 초점을 돌린다. 아래 방향키로 첫 결과에 접근한다. 검색 중에는 같은 검색어를 중복 제출할 수 없다.
- `picked` — 결과를 골랐다. 주소가 채워지고 포커스가 상세 주소 상자로 간다 → `Picked`
- `changing` — 주소 변경을 누르면 검색으로 돌아가고, 지금 주소 유지 버튼이 있다 → `Changing`
- `disabled` — `disabled`: fieldset 안의 모든 컨트롤이 비활성화된다 → `Disabled`
- 호버하면 결과가 `color.surface.muted`로 물든다.

## 접근성

- 역할: legend(`label`, 기본 "Address")로 이름 붙은 `fieldset`이다. 검색 상자는 `labels.search`로 레이블된 `searchbox`다(레이블은 화면에서 숨기고 legend와 도움말이 보인다). 결과는 `labels.resultsList`로 이름 붙은 버튼 목록이다.
- 키보드: 검색 상자에서 Enter를 누르면 검색하고, 둘러싼 폼은 제출하지 않는다. IME 조합(한국어, 일본어)을 끝내는 Enter는 조합만 확정한다. ↓로 상자에서 결과로, ↑↓로 결과 사이를 옮기고(첫 결과에서 ↑는 상자로 돌아간다), Enter나 Space로 고른다.
- 포커스: 고르면 상세 주소 상자로, 주소 변경을 누르면 검색 상자로, 지금 주소 유지를 누르면 주소 변경 버튼으로 돌아간다.
- 두 단계에서 같은 자리에 있는 `role="status"` 줄이 검색 중, 결과 수, 결과 없음, 실패, 고른 주소를 알린다.
- 내장 문구: 영어가 기본값이다. 바꿀 항목만 `labels`로 넘긴다. 개수와 고른 주소는 함수다. `results: (n) => \`주소 ${n}개를 찾았어요\``, `selected: (address) => \`${address} 주소를 골랐어요\``.

## 간격

- 필드의 단계(검색, 상태, 결과) 사이 `spacing.sm`, 레이블과 컨트롤과 도움말 사이 `spacing.2xs`, 검색 상자와 버튼 사이 `spacing.xs`.
- 결과는 `color.line.default` 테두리와 구분선이 있는 `radius.md` 상자에 있다. 결과마다 `spacing.sm` × `spacing.xs` 안쪽 여백, 주소는 `text.body-sm`, `extra`는 `text.label-sm` `color.fg.subtle`.
- 고른 주소는 `color.surface.subtle` 바탕의 `radius.md` 상자에 같은 안쪽 여백으로 있다.

```pottery-rules
{
  "AddressField": { "gap": "spacing.sm" }
}
```
