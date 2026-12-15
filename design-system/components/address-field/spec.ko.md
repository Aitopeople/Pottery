# Address field

AddressField는 주소를 검색하고 선택한다. 요청 대기, 재시도, 키보드 이동과 초점을 맡는다. 검색 방식과 상세 주소를 받을지는 사용처에서 정한다.

## 사용

- 주소 검색 결과를 목록으로 보여 줄 때 쓴다. 지역만 고르면 Select를 쓴다. 검색 위젯을 직접 그리는 공급자는 별도로 연결한다.
- 검색어를 고치면 이전 결과와 재시도 버튼이 사라진다. 늦게 도착한 응답이 새 검색을 덮어쓰지 않는다.
- ErrorSummary에 쓸 `id`를 주면 현재 조작 요소로 따라간다. 폼 오류는 `invalid`와 `error`로 넘긴다.

## 사용자가 정하는 내용

- `onSearch(query)`가 `address`를 포함한 검색 결과 목록을 돌려주게 한다. `postcode`와 `extra`는 선택 사항이다. 비슷한 주소를 구분할 때는 `extra`를 쓴다. 공급자 인증 정보는 서버에 둔다. 검색할 수 있는 내용에 맞춰 도움말과 이름을 바꾼다.
- `value`는 `{ postcode, address, detail }`로 관리한다. 선택하면 `onChange`에 새 값과 고른 결과를 넘긴다. 우편번호가 없으면 빈 문자열로 채운다. 새 주소를 고르면 이전 상세 주소를 지운다.
- 검색이 필수이면 `required`를 쓴다. 기본적으로 상세 입력도 이 설정을 따른다. 상세 입력은 별도로 `detail="optional"`이나 `detail="required"`로 정할 수 있다. 선택만으로 끝나면 `detail="hidden"`을 쓴다. 검증과 제출은 폼에서 맡는다.

## 예시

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
- `selection-only` — `detail="hidden"`으로 선택만으로 끝낸다. 우편번호가 없어도 된다 → `SelectionOnly`
- `optional-detail` — 주소는 필수이고 상세 입력은 선택이다 → `OptionalDetail`

## 좁은 화면

선택 주소와 상세 입력의 읽기 순서를 유지한다. 키보드로 높이가 줄어도 검색을 마친 뒤 입력 위치로 돌아간다.

## 상태

- `default` — 아직 고르지 않았다. 검색 상자, 검색 버튼, 도움말 → `Default`
- `results` — 상자 아래 목록으로 찾은 주소, 우편번호와 `extra`가 있으면 함께 표시한다 → `Results`
- `searching` — `onSearch`가 아직 답하지 않았다. 상자 아래 "검색하는 중…" → `Searching`
- `no-results` — 맞는 주소가 없다. 대신 해 볼 일을 `color.danger.fg`로 → `NoResults`
- `empty-query` — 빈 상자로 검색을 눌렀다. 무엇을 입력할지 말하고 `onSearch`는 부르지 않는다 → `EmptyQuery`
- `search-failed` — `onSearch`가 실패했다. 그렇다고 말하고 다시 시도 버튼을 준다 → `SearchFailed`
- `SearchRetried`는 검색어를 유지한 채 검색창으로 초점을 돌린다. 아래 방향키로 첫 결과에 접근한다. 검색 중에는 같은 검색어를 중복 제출할 수 없다.
- `picked` — 결과를 골랐다. 주소가 채워지고 상세 주소 상자가 있으면 그곳으로 초점이 간다 → `Picked`
- `changing` — 주소 변경을 누르면 검색으로 돌아가고, 지금 주소 유지 버튼이 있다 → `Changing`
- `disabled` — `disabled`: fieldset 안의 모든 컨트롤이 비활성화된다 → `Disabled`
- 호버하면 결과가 `color.surface.muted`로 물든다.

## 접근성

- 역할: legend(`label`, 기본 "Address")로 이름 붙은 `fieldset`이다. 검색 상자는 `labels.search`로 레이블된 `searchbox`다(레이블은 화면에서 숨기고 legend와 도움말이 보인다). 결과는 `labels.resultsList`로 이름 붙은 버튼 목록이다.
- 키보드: 검색 상자에서 Enter를 누르면 검색하고, 둘러싼 폼은 제출하지 않는다. IME 조합(한국어, 일본어)을 끝내는 Enter는 조합만 확정한다. ↓로 상자에서 결과로, ↑↓로 결과 사이를 옮기고(첫 결과에서 ↑는 상자로 돌아간다), Enter나 Space로 고른다.
- 선택 뒤 초점과 필드 ID는 상세 입력으로, 상세 입력이 없으면 주소 변경 버튼으로 옮긴다. 이때 폼 오류가 있으면 `aria-describedby`로 버튼과 연결한다. 주소 변경을 누르면 검색 상자로, 지금 주소 유지를 누르면 주소 변경 버튼으로 초점이 돌아간다.
- 두 단계에서 같은 자리에 있는 `role="status"` 줄이 검색 중, 결과 수, 결과 없음, 실패, 고른 주소를 알린다.
- 내장 문구: 영어가 기본값이다. 바꿀 항목만 `labels`로 넘긴다. 개수와 고른 주소는 함수다. `results: (n) => \`주소 ${n}개를 찾았어요\``, `selected: (address) => \`${address} 주소를 골랐어요\``.

## 간격

- 필드의 단계(검색, 상태, 결과) 사이 `spacing.sm`, 레이블과 컨트롤과 도움말 사이 `spacing.2xs`, 검색 상자와 버튼 사이 `spacing.xs`.
- 결과는 `color.line.default` 테두리와 구분선이 있는 `radius.md` 상자에 있다. 결과마다 `spacing.sm` × `spacing.xs` 안쪽 여백, 주소는 `text.body-sm`, `extra`는 `text.label-sm` `color.fg.subtle`. 터치 환경에서 결과 하나의 최소 높이는 `spacing.touch`다.
- 고른 주소는 `color.surface.subtle` 바탕의 `radius.md` 상자에 같은 안쪽 여백으로 있다.

```pottery-rules
{
  "AddressField": { "gap": "spacing.sm" }
}
```
