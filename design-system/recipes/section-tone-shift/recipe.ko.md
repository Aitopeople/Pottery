# 구획 톤 전환

두 구획의 경계가 뷰포트를 지날 때 배경 토큰과(있다면) 이펙트 팔레트가 첫 구획의 것에서 다음 구획의 것으로
바뀐다.

```tsx
<SectionToneShift
  id="tones"
  scheme="dark"
  first={<section>…</section>}
  second={<section>…</section>}
  effect={(mix) => <EffectCanvas scene="tones" className="absolute inset-0"><Field mix={mix} /></EffectCanvas>}
/>
```

## 동작 방식

지나가는 장면(`mode="pass"`)이 두 구획을 감싼다. 그 뒤에 자리를 차지하지 않는 뷰포트 높이의 sticky 배경이
있다. 배경에는 첫 표면이 있고, 그 위에 다음 구획의 표면(`scheme`)이 있다. 이 표면의 불투명도는 경계가
뷰포트 높이의 65 %에서 35 %로 움직이는 동안 0 → 1이 된다(`toneRange`, 리사이즈 때 잰다). 다음 구획에는
`data-color-scheme={scheme}`가 있어 글자와 이펙트 토큰이 그 스킴의 것이다. `effect`는 같은 구간의
`scroll` 바인딩을 받아 한 팔레트를 다른 팔레트로 섞는다.

## Props

| Prop | 기본값 | 하는 일 |
| --- | --- | --- |
| `id` | | 장면 id |
| `first`, `second` | | 두 구획 |
| `scheme` | `dark` | 둘째 구획의 컬러 스킴 |
| `effect` | | `(mix) => ReactNode`. 두 구획 뒤의 이펙트. `mix`는 경계를 지나며 0 → 1 |

## 동작

| 조건 | 일어나는 일 |
| --- | --- |
| 동작 줄이기, 서버 HTML | 배경도 크로스페이드도 없다. 각 구획이 자기 표면을 칠한다. 이펙트는 보이지 않는다 |
| 키보드 | 고정되는 것이 없다. Tab과 포커스 스크롤은 브라우저의 것이다 |
| 이펙트 색 | 캔버스가 있는 페이지의 스킴으로 해석된다. 다음 팔레트에는 두 스킴 모두에서 어두운(또는 밝은) 토큰, 예컨대 팔레트 단계를 준다 |

## 메타데이터

`surface: marketing`, `weight: light`, `loops: false`, `scroll: true`, `needs: []`. 이펙트를 쓰면 heavy다.

## 쓰지 않을 때

- 배색 전환으로 계속 사용하는 컨트롤이 잘 보이지 않을 때.
- 글자를 배경 위에 바로 둘 때. 크로스페이드 동안 배경은 두 톤의 중간이라 어느 스킴의 글자든 대비를 잃는다.
  각 구획의 글자는 자기 표면 위에 둔다(스토리가 그렇게 한다).
- 페이지 전체의 테마를 바꾸려고. 그것은 컬러 스킴 설정이다. 이것은 구획 하나를 바꾼다.
