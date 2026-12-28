# 장면: 셰이더

장면 진행도가 셰이더를 바로 움직이는 고정 무대. 오로라의 높이, 물결, 램프의 오프셋 같은 이펙트 값이 장면에
건 `scroll` 바인딩을 받고, 런타임은 프레임마다 `scrollY`를 한 번 읽는다.

```tsx
<ShaderScene id="glow" grain={0.05} layers={<Aurora height={sceneBinding("glow", [0.2, 1])} />}>
  <SceneLayer …><div className="rounded-lg bg-surface p-lg">…</div></SceneLayer>
</ShaderScene>
```

## 동작 방식

`sceneBinding(id, to, from?, ease?)`는 `{ bind: "scroll", scene: id, from, to, ease }`다. 캔버스가 장면을
따르므로 `Ctx.progress`도 장면 진행도다. `time` 바인딩이나 그레인이 없으면 캔버스는 페이지가 스크롤될 때만
그린다.

## Props

| Prop | 기본값 | 하는 일 |
| --- | --- | --- |
| `id` | | 장면 id |
| `layers` | | 값이 `sceneBinding(id, …)`을 받는 이펙트 레이어 |
| `label` | | 이펙트의 이름(`role="img"`). 장식이면 비운다 |
| `grain` | 0 | 이펙트 위 필름 그레인(0–0.3). 그레인은 스스로 움직이므로 캔버스가 일시정지 컨트롤을 보인다 |
| `length` | `"250vh"` | 장면을 지나는 스크롤 길이 |
| `children` | | 이펙트 위 무대에 놓이는 것 |

## 동작

| 조건 | 일어나는 일 |
| --- | --- |
| 동작 줄이기, 서버 HTML | 고정 무대 없음. 캔버스는 끝 정지 프레임(모든 scroll 바인딩이 `to[1]`) |
| 이펙트 위 글자 | verify가 필름스트립의 모든 프레임에서 확인한다(`text-over-effect`). 글자는 표면 위에 둔다 |
| 키보드 | 키보드 스크롤이 셰이더를 움직인다. 그레인이 있으면 일시정지 컨트롤이 탭 순서에 있다 |

## 메타데이터

`surface: marketing`, `weight: heavy`, `loops: false`, `scroll: true`, `needs: []`. `grain`을 쓰면 캔버스가
스스로 움직인다.

## 쓰지 않을 때

- 그래픽 컨텍스트를 잃으면 핵심 정보가 사라질 때.
- 이펙트의 변화가 의미를 지닐 때(차트, 상태). 셰이더는 장식이고 동작 줄이기에서는 끝만 보인다.
- 색이나 컴파일 시점 선택을 스크롤로 움직이려고. 숫자와 벡터 prop만 바인딩된다.
