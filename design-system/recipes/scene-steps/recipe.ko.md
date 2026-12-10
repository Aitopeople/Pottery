# 장면: 단계

고정된 비주얼과 그 옆을 지나 스크롤되는 단계 글. 단계마다 비주얼 이펙트 값의 프리셋을 고르고, 한 단계에서
다음 단계로 스크롤하는 동안 그 사이를 보간한다.

```tsx
function Visual() {
  return (
    <EffectCanvas scene="how" className="absolute inset-0">
      <Rings rings={useStepBinding([2, 6, 10])} mix={useStepBinding([0, 1, 0.3])} />
    </EffectCanvas>
  );
}

<StepScene id="how" visual={<Visual />} onStep={(id) => track(id)}>
  <SceneStep id="connect"><StepCard>…</StepCard></SceneStep>
  <SceneStep id="sort"><StepCard>…</StepCard></SceneStep>
  <SceneStep id="close"><StepCard>…</StepCard></SceneStep>
</StepScene>
```

## 동작 방식

`useStepBinding(values)`는 현재 단계의 값에서 다음 단계의 값으로 가는 `scroll` 바인딩을 준다. 구간은 두
단계가 현재가 되는 진행도 사이다(`useScene().stepProgress`). 현재 단계가 바뀌면 바인딩이 다음 쌍으로
넘어가므로 값이 끊기지 않는다. React는 단계가 바뀔 때만 다시 그리고, 그 사이는 런타임이 프레임마다
보간한다. 비주얼은 넓은 화면에서 무대 오른쪽 5분의 3을, 좁은 화면에서는 단계 뒤로 무대 전체를 채운다.

## Props

| 부품 | Prop | 하는 일 |
| --- | --- | --- |
| `StepScene` | `id`, `visual`, `children`, `onStep(id, index)` | 장면. 고정된 비주얼과 `SceneStep`들 |
| `StepCard` | `article` props | 단계 글을 담는 표면 카드. 글자가 비주얼 위에 놓이지 않는다 |
| `useStepBinding(values)` | 단계마다 숫자 하나 | `bindable`에 `scroll`이 있는 이펙트 prop의 바인딩 |
| `stepBinding(scene, values, index, progress)` | | 같은 것을 순수 함수로 |

## 동작

| 조건 | 일어나는 일 |
| --- | --- |
| 동작 줄이기, 서버 HTML | 비주얼이 마지막 단계의 프리셋에 머물고, 단계는 목록으로 이어진다 |
| 단계 안에 키보드 포커스 | 그 단계를 무대 중심으로 가져온다. 현재 단계가 되고 비주얼이 그 프리셋을 보인다 |

## 메타데이터

`surface: marketing`, `weight: heavy`, `loops: false`, `scroll: true`, `needs: []`.

## 쓰지 않을 때

- 앱 화면, 그리고 무언가를 하면서 따라 하는 안내. 모든 단계를 한꺼번에 봐야 한다.
- 단계 글에 없는 정보를 비주얼이 담을 때. 빠르게 스크롤하거나 스크린 리더를 쓰는 사람은 글만 얻는다.
- 바인딩할 수 없는 prop(색, 컴파일 시점 선택). 단계가 보간할 수 없다.
