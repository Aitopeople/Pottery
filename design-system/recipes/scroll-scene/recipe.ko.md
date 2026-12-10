# 스크롤 장면

페이지가 지나가는 동안 무대가 고정되어 있는 긴 구획. 장면의 진행도(0–1)가 DOM 레이어를 움직이고, 단계를
고르고, 이펙트를 움직인다. 입력은 절대 가로채지 않는다. 브라우저 스크롤, 키보드, Tab이 그대로 동작한다.
장면 레시피(`scene-expand`, `scene-stack`, `scene-horizontal`, `scene-steps`, `scene-text-scrub`,
`scene-shader`, `section-tone-shift`, `parallax-depth`)가 이것으로 만들어진다.

```tsx
<ScrollScene id="launch" onStep={(id) => track(id)}>
  <SceneStage>
    <EffectCanvas scene="launch" className="absolute inset-0">…</EffectCanvas>
    <SceneLayer range={[0, 0.4]} from={{ y: 0 }} to={{ y: "-8vh", scale: 0.9 }}>
      <h2>…</h2>
    </SceneLayer>
  </SceneStage>
  <SceneSteps>
    <SceneStep id="plan">…</SceneStep>
    <SceneStep id="ship">…</SceneStep>
  </SceneSteps>
</ScrollScene>
```

## 진행도가 전해지는 길

| 받는 곳 | 방법 | 프레임마다 읽는 것 |
| --- | --- | --- |
| DOM 레이어 | `SceneLayer`가 장면의 `view-timeline`(`--scene-<id>`)에 CSS 스크롤 애니메이션을 건다. `range`는 `contain`(고정) 또는 `cover`(지나감) 퍼센트가 된다. `transform`, `opacity`, `filter`만 | 없음 |
| DOM 레이어, 스크롤 타임라인 미지원 | 장면이 이펙트 런타임의 스크롤 값으로 루트에 `--scene-progress`를 프레임마다 한 번 쓰고, 각 레이어가 CSS에서 같은 값을 계산한다 | 런타임을 거친 `scrollY` 한 번 |
| 셰이더 | 장면이 루트를 이펙트 런타임에 등록한다(`registerScene(id, el, mode)`). `<EffectCanvas scene={id}>`가 `Ctx.progress`와 `scroll` 바인딩으로 받는다 | 런타임 안의 `scrollY` 한 번 |
| 단계 | 단계의 중심을 마운트, 리사이즈, 장면 크기 변화 때 재고, 프레임마다 스크롤 위치와 비교한다 | 런타임을 거친 `scrollY` 한 번 |

## 부품

| 부품 | Props | 하는 일 |
| --- | --- | --- |
| `ScrollScene` | `id`, `length`(`"200vh"`), `mode`(`pin` \| `pass`), `onStep(id, index)` | 루트. `data-step`, `data-layout`(`scene` \| `list`), `data-mode`를 달고 이펙트 런타임에 등록한다 |
| `SceneStage` | | `position: sticky; top: 0; height: 100svh` |
| `SceneLayer` | `range`(`[0, 1]`), `from`, `to`, `rest`(`to`), `as` | 자식을 움직인다. `x`, `y`(px 또는 CSS 길이), `scale`, `rotate`(도), `opacity`, `blur`, `brightness`, `saturate`. 양 끝 중 하나라도 적은 묶음만 애니메이션한다 |
| `SceneSteps` / `SceneStep` | `id` | 무대를 지나 스크롤되는 단계 콘텐츠. 단계가 장면 길이를 정한다. 현재 단계는 중심이 무대 중심을 마지막으로 지난 단계다(`data-current`) |
| `useScene()` | | 장면의 id, 배치, 단계, 현재 단계, 각 단계가 현재가 되는 진행도, `scrollToProgress` |
| `scrollToSceneProgress(root, p)` | | 페이지를 장면의 진행도로 스크롤한다. 레시피의 포커스 처리용 |

`mode="pass"`에는 무대가 없다. 진행도는 장면이 아래에서 들어올 때부터 위로 나갈 때까지이며, 지나가면서
움직이는 구획(`parallax-depth`, `section-tone-shift`)에 쓴다.

## 동작

| 조건 | 일어나는 일 |
| --- | --- |
| 동작 줄이기(그리고 서버 HTML) | `data-layout="list"`. 무대 고정이 풀리고, 무대의 직계 레이어는 차례로 흐르고, 모든 레이어는 `rest` 상태(`from`이라고 하지 않으면 `to`)에 놓이고, 단계는 평범한 목록으로 이어지고, `data-step`은 마지막 단계다. 캔버스는 끝 정지 프레임을 보인다(런타임이 `Ctx.progress`와 `scroll` 바인딩을 1로 둔다) |
| 단계 안 요소에 키보드 포커스 | 그 단계의 중심이 무대 중심에 오도록 페이지를 스크롤한다. 무대가 포커스된 것을 보여 준다. 포인터 포커스는 스크롤하지 않는다 |
| `animation-timeline` 미지원 | 레이어가 `--scene-progress`를 따른다. 프레임마다 스타일 쓰기 한 번 |
| 입력 | 수동(passive) `scroll`, `resize` 리스너 하나. wheel, touch, 키 리스너도 스냅도 없다 |

## 메타데이터

`surface: marketing`, `weight: heavy`, `loops: false`, `scroll: true`, `needs: []`.

## 쓰지 않을 때

- 앱 화면. 고정 무대는 페이지에서 읽는 사람의 자리를 붙든다. 앱에서 그 자리는 쓰러 온 목록, 폼, 표다.
  앱 화면은 상태 변화 모션만 쓴다(Drift `scene-in-app`).
- 놓치면 안 되는 내용. 장면의 모든 것은 문서에 있고 보조 기술에 닿지만, 빠르게 스크롤하는 사람에게
  단계는 잠깐 보인다. 핵심은 단계 글에 둔다.
- `clip-path`, 색, 크기 등 `transform`, `opacity`, `filter`가 아닌 것을 움직이려고. 그것들은 프레임마다
  다시 칠하거나 다시 배치한다. 무대 전체를 여는 리빌은 `reveal` 이펙트다.
- 두 번 연달아. 고정 장면 둘이 붙어 있으면 스크롤되지 않는 페이지처럼 읽힌다.
