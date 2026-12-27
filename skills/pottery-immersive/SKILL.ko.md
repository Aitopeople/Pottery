<!-- 사람이 읽는 한국어판이다. 에이전트는 SKILL.md를 읽는다. 규칙 id, 섹션 수, 표의 행 수는 SKILL.md와 같아야 한다(스킬 lint가 확인한다). -->

# 몰입형 화면

> 아이디어에 맞는 매체를 고르고 실제 쓴 자원을 측정한다.

필요하면 [조합 예시](references/looks.ko.md)를 본다.

```tsx
<EffectCanvas poster="still">
  <FlowField />
  <Swirl amount={0.15} />
  <Grain amount={0.06} />
</EffectCanvas>
```

## 규칙

- **I1** 반복 업무에 드는 부담을 본다. `scene-in-app`에는 가벼운 대안을 제시하고 억제 전 `pottery-review` R2를 따른다.
- **I2** 레이어가 겹쳐도 과업이 보이게 한다. `ScrollScene`은 기본 스크롤을 쓰고 조작부는 캔버스 밖에 둔다.
- **I3** 생성, 왜곡, 색, 마스크, 마감, 상호작용을 형제 레이어로 조합한다. `visible={false}`로 숨긴다. [목록](references/catalog.ko.md)에서 필요한 prop만 찾거나 [직접 만든 효과](references/custom-effects.ko.md)를 본다.
- **I4** 프로젝트에서 강제하지 않는 한 `effect-page-budget`은 권장사항이다. 프로젝트의 `effectBudget`과 실제 프레임 비용을 대조한다.
- **I5** 실제 글을 처음부터 DOM에 보이게 둔다. 두 테마 전체에서 `text-over-effect`를 보고 필요하면 토큰 표면이나 가림막을 쓴다.
- **I6** 목록, `defineEffect`, 직접 만든 렌더러나 사용권이 맞는 라이브러리를 쓴다. 자원을 해제하고 키보드 스크롤과 동작 줄이기 및 대체 화면을 지원한다. 모든 엔진에 `pottery-motion` M9을 적용한다.
- **I7** 테마에 따라 바뀌는 색은 토큰을 우선한다. 에셋은 로컬에서 불러온다.
- **I8** 스토리에 `immersive`를 붙인다. `pottery verify`의 `filmstrip.png`를 보고 외부 라이브러리는 직접 확인한다.
- **I9** [실제 확인](references/live-checks.ko.md)에 따라 에셋 실패, 낮은 창, 동작 줄이기, 키보드와 터치 양방향을 시험한다.
- **I11** SVG나 `ArtStage`(`pottery add art-stage`)로 자유롭게 그린다. 동적 그림은 동등한 대체 내용을 둔다. 일반 SVG는 WebGL 컨텍스트를 쓰지 않는다.

## 마치기 전에

| 확인할 점 | 고치는 법 |
| --- | --- |
| 스크롤 갇힘 | 다음 행동에 닿도록 고친다. |
