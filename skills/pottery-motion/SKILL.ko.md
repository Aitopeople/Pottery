<!-- 사람이 읽는 한국어판이다. 에이전트는 SKILL.md를 읽는다. 규칙 id, 섹션 수, 표의 행 수는 SKILL.md와 같아야 한다(스킬 lint가 확인한다). -->

# 모션

> 모션은 자리를 벌어야 한다: 무엇이 어디서 왔는지 보여 주거나, 사람이 한 일을 확인해 주거나, 페이지의 생각을 나른다. 아니면 넣지 않는다.

컴포넌트는 이미 스펙대로 움직인다. 여기서는 그 바깥에 더하는 모션을 다룬다.

## 규칙

- **M1** 빈도부터 본다. 하루에 수백 번 하는 일(입력, 목록 이동, 행 선택, 필터 켜고 끄기)에는 모션을 넣지 않거나 `duration-instant` 피드백까지만 둔다.
- **M2** 모션마다 할 일이 하나 있다. 방향 알려 주기(들어오고 나감), 확인(누름), 연속성(새 자리로 이동), 설명(시간에 따른 변화, 원리), 방향에 적은 성격 나르기(`pottery-direction` D6)다. 페이지 종류가 아니라 하는 일과 보이는 빈도로 정한다.
- **M3** 시간과 이징은 토큰이고 무엇이 움직이는지로 고른다: `duration-instant`는 피드백, `duration-fast`는 작은 팝업, `duration-normal`은 패널, `duration-slow`는 큰 표면이며, 인터페이스에서 그보다 길게 하지 않는다. 들어오고 나가기와 피드백은 `ease-out`, 화면 안 이동은 `ease-in-out`을 쓰고, 나갈 때를 들어올 때보다 짧게 한다. 마케팅 페이지는 시간을 스스로 정한다(`pottery` P4).
- **M4** width, height, top, left, margin이 아니라 opacity, scale, translate를 움직이고 속성을 적는다. `transition-[opacity,scale]`(Drift `transition-all`).
- **M5** Base UI의 `data-starting-style`, `data-ending-style`과 모션 토큰으로 들어오고 나간다. `scale-(--motion-scale-enter)`(0에서 시작하지 않는다), `translate-y-(--motion-offset-enter)`, 표면 전체는 `--motion-slide`, 누르는 동안은 `scale-(--motion-scale-press)`다.
- **M6** 동작 줄이기는 토큰 안에 있다. 토큰으로 쓴 움직임은 저절로 멈추니 미디어 쿼리를 직접 쓰지 않는다. 반복 keyframe에는 멈출 토큰이 없으므로 `motion-reduce:animate-none`을 붙이거나 `motion-safe:`에서 시작한다.
- **M7** 코드가 이미 `project.packages.motion`의 패키지로 움직이면 그 방식을 따르고 시간은 토큰에 맞춘다. 한 요소를 두 방식으로 움직이지 않는다.
- **M8** 타이머로 애니메이션을 기다리지 않는다. Base UI의 열림 상태나 `transitionend`, `animationend`에 반응한다.
- **M9** 반복되거나 2초 이상 이어지는 애니메이션은 로딩 표시를 빼고 사람이 멈추거나 건너뛸 수 있다. 조작할 수 있는 항목을 복제해 반복하지 않는다. 포인터를 따라가는 장식은 `useFinePointerPosition`을 쓴다.
- **M10** 동작 줄이기에서도 누름은 면 색이나 안쪽 선 같은 표시를 남긴다.
- **M11** 일반과 동작 줄이기 모두에서 Escape, 반대 동작, 두 번째 드래그로 전환을 끊어 본다. 완료한 의도마다 결과는 한 번만 반영되고, 남은 오버레이가 없고, 초점은 살아 있는 조작 요소에 있으며, 입력한 내용이 유지돼야 한다.
- **M12** 입력에 반응하는 효과는 가라앉으면 그리기를 멈추고, 시스템 설정이 바뀌어도 사람이 멈춘 모션은 다시 시작하지 않는다.

## 확인

10% 속도로 본다. 튀거나, 최종 상태가 번쩍이거나, 주변 배치를 밀어내는 곳이 없어야 한다. `motion:reduce` 스크린샷에는 요소가 있고 미끄러져 들어온 것이 없어야 한다.

## 마치기 전에

| 찾을 것 | 고치는 법 |
| --- | --- |
| `width`, `height`, `top`, `left`, `margin`의 전환, 또는 `scale-0` | 들어오기 토큰에서 시작하는 opacity, scale, translate (M4, M5) |
| 애니메이션 길이와 지연이 같은 `setTimeout` | Base UI 상태나 `transitionend` (M8) |
| 느리게, 끊어서, 줄여서 본 적이 없는 모션 | 셋 다 한다 (M11) |
