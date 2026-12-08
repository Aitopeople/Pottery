# Avatar

사람이나 조직을 이미지로 나타내고, 이미지가 없거나 불러오지 못하면 이니셜을 보여 준다.

## 사용

- 목록, 댓글, 담당자, 계정 메뉴에서 이름 옆에 쓴다.
- `name`은 항상 넘긴다. 이미지의 `alt`가 되고 이니셜의 바탕이 된다.
- 상품이나 파일 썸네일에는 쓰지 않는다. `<img>`와 AspectRatio를 쓴다. 상태 표시에도 쓰지 않는다. Badge를 쓴다.
- 아바타를 눌러 프로필이나 메뉴를 연다면 Button(또는 메뉴 트리거)으로 감싸고 그 컨트롤에 이름을 준다. Avatar 자체는 상호작용하지 않는다.

## 변형

- `sm` · `md` · `lg` — `size`로 정하는 크기. 기본은 `md` → `Sizes`

## 상태

- `default` — `src`가 없거나, 이미지를 불러오는 중이거나, 불러오지 못했다. `color.surface.muted` 위에 이니셜 → `Initials`
- `image` — `src`를 불러왔다. 이미지가 원을 채운다 → `WithImage`
- 이니셜은 한글 이름이면 앞 두 글자, 그 밖의 이름이면 첫 글자를 대문자로 쓴다.

## 접근성

- 역할: Base UI Avatar, `name`이 이름인 `<span role="img">`다. 안의 `<img>`(빈 `alt`)나 이니셜은 스크린 리더에서 숨기므로 어느 쪽이 보이든 전체 이름이 읽힌다. `decorative`를 주면 아바타 전체를 숨긴다(`aria-hidden`).
- 키보드: 없음. Avatar는 포커스를 받지 않는다.
- 포커스: 없음. 감싸는 Button이나 링크가 포커스 링을 보여 준다.
- 이름: 이니셜이 아니라 `name`. 아바타 옆에 이름이 이미 보이면(Item, Message) 두 번 읽히지 않게 `decorative`를 준다 → `Decorative`. 아바타가 컨트롤 안에 있으면 그 컨트롤에 이름을 준다.

## 간격

- 크기는 `spacing.control-sm`(`sm`), `spacing.control-md`(`md`), `spacing.2xl`(`lg`)이라 같은 크기의 컨트롤과 높이가 맞는다.
- 글자는 크기별로 `text.label-sm`, `text.body-sm`, `text.body-md`.
- 모서리는 `radius.max`(원).

```pottery-rules
{
  "Avatar": { "size": "spacing.control-md", "border-radius": "radius.max" }
}
```
