# 시차 깊이

구획이 뷰포트를 지나는 동안 장식 DOM 레이어 셋이 서로 다른 속도로 움직인다. 글과 컨트롤은 움직이지 않는다.

```tsx
<ParallaxDepth id="depth" back={<Shape />} middle={<Shape />} front={<Shape />}>
  <h2>…</h2>
</ParallaxDepth>
```

## 동작 방식

지나가는 장면(`mode="pass"`)이다. 진행도는 구획이 아래에서 들어올 때 0, 위로 나갈 때 1이다. 레이어마다
`translateY`를 `+travel/2`에서 `−travel/2`로 움직이는 `SceneLayer`이고(뒤 6vh, 가운데 14vh, 앞 24vh), 각각
`--motion-parallax`를 곱한다. 레이어는 `aria-hidden`이고 포인터 입력을 받지 않는다. 콘텐츠는 가운데와 앞
레이어 사이에 있고 레이어 안에 들어가지 않는다.

## Props

| Prop | 하는 일 |
| --- | --- |
| `id` | 장면 id |
| `back`, `middle`, `front` | 장식 레이어. 먼 것부터. 정보를 담지 않는 도형과 이미지 |
| `children` | 콘텐츠. 글과 컨트롤. 움직이지 않는다 |

## 동작

| 조건 | 일어나는 일 |
| --- | --- |
| 동작 줄이기 | `--motion-parallax`가 0이다. 모든 레이어가 그려진 자리에서 쉰다 |
| 키보드 | 포커스를 받을 수 있는 것은 움직이지 않는다. 브라우저의 포커스 스크롤이 여느 페이지처럼 동작한다 |

## 메타데이터

`surface: marketing`, `weight: light`, `loops: false`, `scroll: true`, `needs: []`.

## 쓰지 않을 때

- 앱 화면.
- 레이어에 의미 있는 것을 둘 때. 콘텐츠가 가리키는 레이블, 차트, 이미지는 보조 기술에서 숨겨지고 글에서
  멀어진다.
- 읽어야 하는 글 아래. 콘텐츠 위를 지나는 앞 레이어는 대비를 낮춘다. 앞 도형은 글에서 떨어뜨린다.
