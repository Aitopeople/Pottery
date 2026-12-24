# 그림 자리

페이지만의 그림 하나를 그리는 자리다. 사물, 장면, 움직이는 장치처럼 효과 카탈로그에 레이어가 없는 것을 그린다. 무엇을 그릴지는 정하지 않는다. 페이지에 캔버스를 둘 때 꼭 챙겨야 하는 일만 맡는다.

```tsx
const draw = ({ context: gl, color, signal }: ArtTools<WebGL2RenderingContext>): Artwork<{ fired: boolean }> => {
  // 컴파일하고, 올리고, { signal }로 입력을 듣는다
  return { frame: ({ time, delta, still, values }) => { /* 그리기 */ return onItsWay; }, dispose };
};

<ArtStage context="webgl2" draw={draw} values={{ fired }} label="물레 위의 항아리" fallback={<JarStill />} className="h-[36rem]" />
```

## 나눠 맡는 일

| 그림 자리 | 그림 |
| --- | --- |
| 컨텍스트를 만들고, 잃으면 내려놓고, 돌아오면 다시 시작한다 | 컴파일하고 올리고 그린다 |
| 캔버스를 기기 픽셀에 맞춘다(2배, 4K 한 장까지). 크기가 바뀌면 다시 그린다 | `width`, `height`, `scale`을 읽는다 |
| 화면에 보이고, 탭이 열려 있고, 멈추지 않았고, 동작 줄이기가 꺼져 있을 때만 시계를 돌린다 | `time`과 `delta`를 읽는다 |
| 첫 프레임 전, GPU가 없을 때, 오류 뒤에 `fallback`을 보인다 | 시작할 수 없으면 오류를 던진다 |
| 그림의 이름과 일시정지 토글을 맡는다 | 없음 |

## Props

| Prop | 값 | 기본값 | 하는 일 |
| --- | --- | --- | --- |
| `context` | `"webgl2"`, `"2d"` | | 그림이 받을 컨텍스트 |
| `draw` | `(tools) => { frame, dispose? }` | | 컨텍스트마다 한 번 그림을 만든다. 컴포넌트 밖이나 `useCallback`에 둔다 |
| `values` | 무엇이든 | | 그림이 페이지에서 읽는 값. 바뀌면 다시 그리고, 새로 만들지는 않는다 |
| `label` 또는 `decorative` | 텍스트 또는 `true` | | 그림의 이름. 새로 알려 주는 것이 없는 장식이면 `decorative` |
| `fallback` | 노드 | | 같은 그림의 정지 화면. 인라인 SVG나 프로젝트 안의 이미지 |
| `loops` | 불리언 | `true` | 스스로 움직인다. `false`면 무언가 바뀔 때만 그린다 |
| `pauseControl` | 불리언 | `true` | 일시정지 토글을 보인다(WCAG 2.2.2) |
| `pauseLabels` | `{ pause, play }` | 영어/한국어 | 토글의 이름과 멈춘 동안의 툴팁 |
| `onLiveChange` | `(live) => void` | | 그림이 떠 있는지 알린다. 그림이 있어야 쓸모 있는 버튼을 숨길 때 쓴다 |

`tools.color("--color-primary")`는 토큰을 지금 테마의 숫자로 읽는다. `tools.redraw()`는 포인터가 무언가를 옮긴 뒤 프레임 하나를 부탁한다. 사람이 시작한 변화가 아직 끝나지 않았으면 `frame`에서 `true`를 돌려준다. 그러면 그림을 멈춘 상태에서도 그 변화는 끝까지 간다.

## 동작

| 조건 | 일어나는 일 |
| --- | --- |
| 화면 밖, 숨은 탭, 토글 누름 | 그 프레임에서 시계가 멈춘다 |
| 동작 줄이기 | `still: true`로 한 장을 그린다. 완성된 모습을 그린다. 값이 바뀌면 바로 다시 그린다 |
| 컨텍스트가 없거나 잃었거나 그리다 오류가 남 | 대체 그림. 오류는 콘솔에 남긴다 |
| 서버와 하이드레이션 렌더 | 대체 그림 |

## 키보드

`Tab`으로 일시정지 토글에 가고 `Enter`나 `Space`로 바꾼다. 끌어서 돌리는 그림은 덤이다. 꼭 필요한 조작은 페이지의 버튼이나 스위치로도 할 수 있게 한다.

## 쓸 때

- 랜딩, 제품 소개, 캠페인 페이지의 주인공이 그 페이지만의 이미지일 때(`pottery-direction` D7, `pottery-immersive` I11).
- 옆에 있는 조작에 답하는 그림.

## 쓰지 않을 때

- 빛, 질감, 무늬로 된 배경. 비용을 재 둔 효과가 카탈로그에 있다.
- 앱 화면, 또는 한 뷰포트에 두 번. 페이지에 허용된 WebGL 컨텍스트 두 개 중 하나로 센다.
- 인라인 SVG로도 똑같이 그릴 수 있는 그림.
- 페이지 어디에도 없는 글을 그림에만 넣을 때.

## 메타데이터

`surface: marketing`, `weight: heavy`, `loops: true`, `needs: []`.
