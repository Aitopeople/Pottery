# 아이콘 크기와 누름 영역을 어떻게 정하는가

2026-12-30 · [포터리 적용 계획](../plans/icon-target-geometry.ko.md) · [직전 탐색 개선](../plans/navigation-composition.ko.md)

## 먼저 구분할 네 가지

돋보기의 SVG 캔버스가 20px여도 그림의 실제 획은 그보다 작다. 버튼의 배경이 36px여도 바깥 4px까지 누를 수 있다. 그때 양옆의 공간을 확보하지 않으면 옆 버튼의 클릭을 가로챈다.

| 설계 대상 | 확인할 값 | 자주 생기는 오해 |
| --- | --- | --- |
| 아이콘 | 캔버스, 획의 굵기, 도형의 시각적 중심 | 도형의 잉크 면적을 모두 같은 크기로 만들면 정렬된다고 본다. |
| 버튼 표면 | 기본·호버·누름·선택 배경과 테두리 | 투명한 버튼은 글자나 아이콘만 반응한다고 본다. |
| 실제 누름 영역 | 어떤 점을 눌렀을 때 어느 동작이 실행되는가 | 단순 여백이나 포커스 링까지 클릭할 수 있다고 본다. |
| 배치 공간 | 부모가 확보한 영역, 간격, 인접 조작부의 중심 거리 | 가상 요소로 확대하면 공간을 예약하지 않아도 안전하다고 본다. |

아래에서 문서가 밝힌 설계 목적과 공개 구현에서 확인한 동작을 구분했다. 저장소 기본 브랜치의 예시는 조사 시점의 구현이다. 라이브러리의 모든 스타일과 버전에 동일한 규칙이 적용된다고 가정하지 않는다.

## Carbon · 글자와 입력창에 맞춰 크기를 고른다

- [아이콘 지침](https://www.carbondesignsystem.com/building-blocks/foundations/icons/guidelines)은 기본 16px 캔버스와 20·24·32px를 소개한다. 16·20은 IBM Plex 14·16px와 함께 놓였을 때 글자와 그림의 무게를 맞추기 위한 선택이다. 인접 텍스트의 중앙에 맞추고 대화형 아이콘의 터치 영역은 패딩을 포함해 44px 이상 확보한다.
- [버튼 지침](https://www.carbondesignsystem.com/building-blocks/core/components/button/guidelines)은 좁은 공간에서의 작은 버튼, 32·40px 입력과 나란히 놓는 버튼, 본문과 표현 중심 화면의 버튼을 구분한다. 같은 높이에서도 글자 크기와 맥락을 달리한다. [버튼 스타일 코드](https://raw.githubusercontent.com/carbon-design-system/carbon/main/packages/styles/scss/components/button/_button.scss)는 아이콘 전용 버튼의 너비에 높이 토큰을 연결한다. 지침의 터치 목표와 이 정사각형 버튼의 지정 크기는 구별해야 한다.
- [2x Grid](https://www.carbondesignsystem.com/building-blocks/foundations/2x-grid/overview)는 8px을 큰 배치의 기준으로 삼고 [간격 지침](https://www.carbondesignsystem.com/building-blocks/foundations/spacing/overview)은 작은 관계에 2·4 단위도 제공한다. 포터리에서는 기본 아이콘과 컨트롤을 4px 단위로 정의하고 그룹 배치를 8px 중심으로 잡는다. 서체가 다르므로 Carbon의 글자 대비 크기를 그대로 복제하지 않는다.

## shadcn/ui · 구성 요소의 책임을 분리한다

- [소개](https://ui.shadcn.com/docs)와 [Button 문서](https://ui.shadcn.com/docs/components/radix/button)는 소유한 코드를 수정하고 아이콘 전용 크기를 독립적으로 선택하는 방식을 보여 준다. 텍스트와 아이콘을 조합할 때는 앞·뒤 위치 정보로 간격을 조정한다.
- [New York v4 버튼 코드](https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/button.tsx)는 기본 간격 단위가 4px일 때 아이콘 버튼에 24·32·36·40px, 내부 그림에는 주로 16px, 가장 작은 옵션에는 12px를 적용한다. 그림에 별도 크기 클래스가 있으면 기본 선택자를 피할 수 있다. 이 숫자의 선택 이유 자체는 문서가 설명하지 않는다.
- [Sidebar 코드](https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/sidebar.tsx)의 SidebarGroupAction은 작은 화면에서 가상 요소를 바깥으로 확장한다. 예시의 20px 표면에 양쪽 8px씩 더하면 36px다. md 이상에서는 확장을 숨긴다. 이는 뷰포트 기준이며 포인터 정밀도 판정과 다르다.
- 포터리에 적용할 부분은 전체 SVG를 일괄 변경하는 방식보다 범위가 좁다. 표준 아이콘 조합에는 기본값을 제공하고 명시적으로 전달된 도형 크기와 소비자 CSS는 보존한다. 개별 행의 확장은 인접 행과의 충돌까지 소유하는 부모에서 결정한다.

## Radix · 밀도와 시각적 정렬을 나눠 다룬다

- [Themes 간격과 스케일링](https://www.radix-ui.com/themes/docs/theme/spacing)은 글자 크기·행간·간격을 함께 바꿔 전체 밀도를 균일하게 조정한다. [공통 버튼 CSS](https://raw.githubusercontent.com/radix-ui/themes/main/packages/radix-ui-themes/src/components/_internal/base-button.css)와 [IconButton CSS](https://raw.githubusercontent.com/radix-ui/themes/main/packages/radix-ui-themes/src/components/icon-button.css)의 기본 스케일에서 일반 아이콘 버튼은 24·32·40·48px다.
- [IconButton 문서](https://www.radix-ui.com/themes/docs/components/icon-button)는 버튼 1·2·3에 그림 15·18·22px를 넣은 예를 보여 준다. [Radix Icons](https://www.radix-ui.com/icons)는 15×15 캔버스를 쓴다. 이 예시 숫자는 포터리의 기본 아이콘 규격과 다르다. 예시를 사용자 도형에 허용하되 기본 출력은 포터리 토큰을 따른다.
- ghost 버튼은 패딩을 남기고 음수 마진을 두어 주변 텍스트와 시각적 시작점을 맞춘다. 호버와 누름 피드백을 유지하려는 선택이다. 포터리에서는 조작부가 밀집된 행의 기본값으로 음수 마진을 두지 않는다. 열 경계와 클릭이 겹치지 않는 곳에서만 선택적으로 쓴다.

## Material · 손가락과 포인터의 오차를 다르게 고려한다

- [Material 2의 배치 원리](https://m2.material.io/guidelines/layout/units-measurements.html)는 큰 배치에는 8dp, 아이콘 같은 작은 요소에는 4dp를 사용해 리듬을 만든다. 이 문서는 그리드의 설계 배경으로 참조한다.
- [Material 3 접근성 지침](https://m3.material.io/foundations/designing/structure)은 손가락으로 조작할 때의 물리적 크기를 고려해 보통 48dp를 제안한다. 24dp와 40dp의 서로 다른 그림이 같은 48dp 터치 영역을 가질 수 있다. 마우스·스타일러스는 44dp, 조작부 사이에는 대체로 8dp 여유를 권장한다. dp를 웹 표준의 CSS px 의무값으로 간주하지 않는다.
- [Material Web의 채운 IconButton](https://material-web.dev/components/icon-button/)은 기본 아이콘 24px와 컨테이너 40px를 구분한다. [공용 스타일](https://raw.githubusercontent.com/material-components/material-web/main/iconbutton/internal/_shared.scss)은 touch 요소를 적어도 48px까지 확보하며 wrapper 모드에서는 부족한 공간의 절반씩을 양쪽에 예약한다. none 모드도 제공한다. [기본형 구현](https://raw.githubusercontent.com/material-components/material-web/main/iconbutton/internal/_icon-button.scss)도 예약할 공간을 계산한다.
- [Android Compose](https://developer.android.com/develop/ui/compose/accessibility/api-defaults)도 눈에 보이는 영역 밖으로 터치 범위를 확장할 수 있으며 겹침 방지를 위해 배치 공간을 충분히 두라고 한다. 포터리에서는 부모가 공간을 확보할 수 있는 조합부터 제공한다. 확장 자체와 공간 확보는 다른 일이다.

## 웹에서 판단할 기준

[WCAG 2.2 AA 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)은 24×24 CSS px를 기준으로 한다. 작을 때는 경계 상자 중심에 지름 24px인 원을 그려 다른 대상이나 다른 작은 대상의 같은 원과 교차하는지 본다. 동등한 조작부·인라인·브라우저 기본 조작부·필수 배치의 예외도 있다. [AAA 2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html)는 44×44 CSS px이며 간격 예외는 없다. 두 기준 모두 해당하는 포인터 조작에 적용한다. 비정형이나 원형 버튼은 경계 상자의 두 숫자만으로 접근성 통과를 확정하지 않는다.

[주 포인터](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/pointer)는 브라우저가 판단한다. [any-pointer](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/any-pointer)는 복수 조건이 함께 일치할 수 있다. 화면 너비가 좁아도 마우스를 쓸 수 있고 넓은 터치 노트북도 있다. 레이아웃 분기는 가용 공간, 조작 편의 기본값은 입력 특성, 명시적 설정은 소비자의 요구를 근거로 선택한다.

## 포터리에서 확인한 차이

[PotteryIcon](../../design-system/components/utils/pottery-icons.tsx)은 12·16·20px 크기 토큰과 숫자를 받고 기본은 16px다. 기본 선 아이콘에는 24단위 뷰박스 기준으로 크기에 따라 획을 보정하는 계산이 있다. 대시보드의 [자체 아이콘](../../packages/dashboard/app/icons.tsx)도 같은 세 크기가 기본이다. 그러나 [ComponentTokens](../../packages/dashboard/app/screens/ComponentTokens.tsx)에서 15px, [Theme](../../packages/dashboard/app/screens/Theme.tsx)에서 14px로 재지정한 호출이 있다.

[생성 평가 기록](../../skills/evals/results/ledger.md)의 이전·이번 각 6개 초기 화면에서 로고를 제외한 조작부 안의 작은 SVG 긴 변을 다시 집계했다. CSS px 반올림 값이며 반복 상품과 화면 아래 항목을 포함한다.

| 표본 | 이전 19px | 이번 19px | 이전 4의 배수 밖 | 이번 4의 배수 밖 |
| --- | ---: | ---: | ---: | ---: |
| 1440px 마우스 | 58/144 | 69/166 | 90/144 | 113/166 |
| 360px 터치 | 44/88 | 56/103 | 61/88 | 78/103 |

이번 데스크톱 6개 모두에 19px가 있었다. 대여점 한 화면에서 단일 CSS 지정이 41개에 반복됐다. 이 표의 단위는 렌더링된 그림이다. 한 조작부에 두 그림이 있어 모바일의 조작부 수 102와 그림 수 103이 다르다. 문서 1은 검색 17, 알림 19, 팀 전환 15를 직접 지정했다. 이것은 포터리 토큰의 결과가 아니다. 현재 [조합 지침](../../skills/pottery-build/references/interaction.md)은 도형과 버튼 분리를 설명하나 기본 토큰과 숫자를 언제 선택할지 충분히 구분하지 않는다. 발생 원인이 스킬 하나라고 단정하지 않는다.
