<!-- 사람이 읽는 한국어판이다. 에이전트는 SKILL.md를 읽는다. 규칙 id, 섹션 수, 표의 행 수는 SKILL.md와 같아야 한다(스킬 lint가 확인한다). -->

# 모션

> 모션은 자리를 벌어야 한다: 무엇이 어디서 왔는지 보여 주거나 사람이 한 일을 확인해 주지 못하면 넣지 않는다.

쓰는 때: Pottery 프로젝트에서 전환이나 애니메이션을 더하거나 고치거나 검토할 때, 또는 무언가가 움직여야 하는지부터 정할 때. 빈도와 목적으로 정하고, 모션 토큰으로 만들고, 느리게 재생하고 감소된 모션에서 확인한다.

디자인 시스템 컴포넌트는 이미 스펙의 모션 섹션대로 움직인다. 이 스킬은 그 바깥에 더하는 모션, 그리고 더할지 말지를 다룬다. 감소된 모션이 필요하다는 규칙은 `pottery-a11y`(A7)의 것이고, 이 스킬은 그것을 어떻게 지키는지를 말한다.

## 규칙

- **M1** 빈도부터 본다. 사람이 하루에 수백 번 하는 일(타이핑, 키보드로 목록 이동, 행 선택, 필터 켜고 끄기)에는 모션을 넣지 않거나, 넣어도 `duration-instant` 피드백까지만 둔다.
- **M2** 모든 모션에는 할 일이 하나 있다: 방향 알려 주기(들어오고 나가기), 확인(누름), 연속성(이미 화면에 있는 것이 새 자리로 이동). 할 일이 없는 모션은 장식이다. 넣지 않는다.
- **M3** 시간과 이징은 토큰이고, 설명대로 무엇이 움직이는지로 고른다. `duration-instant`는 직접 피드백, `duration-fast`는 작은 팝업, `duration-normal`은 크기가 바뀌거나 움직이는 패널, `duration-slow`는 큰 표면이며 그보다 길게 하지 않는다. `ease-out`은 들어오고 나가기와 피드백, `ease-in-out`은 화면 안에서 이동, `ease-in`은 거의 쓰지 않는다. 나갈 때는 들어올 때보다 짧은 시간을 쓴다.
- **M4** opacity, scale, translate를 움직인다. width, height, top, left, margin은 주변 레이아웃을 움직인다. `transition-[opacity,scale]`처럼 속성을 적는다(Drift `transition-all`). 예외가 하나 있어 기울임을 허용한다. marketing 표면의 장식 카드는 포인터 쪽으로 기울여도 된다(어떤 표면인지는 `pottery-immersive` I1이 말한다). fine 포인터에서만 하고 감소된 모션에서는 끈다. 텍스트와 컨트롤은 기울이지 않는다.
- **M5** Base UI의 `data-starting-style`, `data-ending-style`과 모션 토큰으로 들어오고 나간다. 커지며 들어올 때는 `scale-(--motion-scale-enter)`(0에서 시작하지 않는다), 기준 요소 쪽에서 들어올 때는 `translate-y-(--motion-offset-enter)`, 표면 전체가 미끄러질 때는 `--motion-slide`, 누르는 동안은 `scale-(--motion-scale-press)`.
- **M6** 감소된 모션은 토큰 안에 있다. `prefers-reduced-motion`이나 조상 요소의 `data-motion="reduce"` 아래에서는 scale, offset, slide 토큰이 움직임을 멈춘다. 토큰으로 쓰면 저절로 따르니, 감소된 모션 미디어 쿼리를 직접 쓰지 않는다.
- **M7** `pottery info`의 `project.packages.motion`이 null이 아니고 코드가 이미 그것으로 움직이면, 그 코드가 하는 방식을 따르되 시간과 이징은 토큰과 맞춘다(`pottery find --value`가 숫자를 토큰으로 바꿔 준다). 한 요소를 두 방식으로 함께 움직이지 않는다.
- **M8** 애니메이션을 타이머로 기다리지 않는다. Base UI의 열림 상태나 `transitionend`, `animationend`에 반응한다.
- **M9** 2초 이상 이어지거나 반복되는 애니메이션은 드물게 쓰고, 사용자가 멈추거나 건너뛸 수 있다. 불러오기가 끝나면 멈추는 로딩 표시는 예외다. 인터페이스 모션은 `duration-slow` 안에 머문다.
- **M10** 동작 줄이기에서 호버와 누름을 비교한다. 확대·축소가 멈춰도 면 색이나 안쪽 선으로 누름이 보여야 한다. 선택·처리 중·비활성을 따로 본다. 강제 색상에서는 그림자가 사라져도 시스템 외곽선이 보이는지 확인한다.

## 확인

10% 속도로(DevTools의 Animations 패널) 처음부터 끝까지 본다. 튀는 곳, 최종 상태가 번쩍 보이는 곳, 주변 레이아웃을 밀어내는 곳이 없어야 한다. 그다음 `pottery verify`의 `motion:reduce` 스크린샷을 본다. 요소가 제자리에 있고, 미끄러지거나 커지며 들어오지 않아야 한다.

## 마치기 전에

| 찾을 것 | 고치는 법 |
| --- | --- |
| `transition-all` | 바뀌는 속성만 적는다 (M4) |
| 클래스, style, CSS의 `duration-[`, `ease-[`, `ms` 숫자, `cubic-bezier(` | 시간이나 이징 토큰 (M3) |
| `width`, `height`, `top`, `left`, `margin`의 전환 | opacity, scale, translate, 또는 모션 없음 (M4) |
| 앱 화면, 터치, 감소된 모션, 또는 텍스트와 컨트롤에 걸린 포인터 기울임(`rotateX(`, `rotateY(`, `perspective(`) | 지운다. marketing 표면의 장식 카드만 fine 포인터에서 기운다 (M4) |
| `scale-0`, `scale-[0` | `scale-(--motion-scale-enter)` (M5) |
| `@media (prefers-reduced-motion`, `motion-reduce:` | 지우고 토큰을 쓴다 (M6) |
| 애니메이션 길이와 같은 지연의 `setTimeout` | Base UI 상태나 `transitionend` (M8) |
| 키 입력이나 행마다 쓰이는 것의 `animate-` 클래스나 전환 | 지운다 (M1) |
| 멈춤이나 건너뛰기 없는 반복 애니메이션이나 2초 이상의 애니메이션 | 조작을 더하거나 줄인다 (M9) |
| 새 모션을 느리게 보지 않았거나 `motion:reduce` 스크린샷을 보지 않음 | 둘 다 한다 (확인) |
