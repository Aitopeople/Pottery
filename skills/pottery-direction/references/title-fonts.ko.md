<!-- 사람이 읽는 한국어판이다. 에이전트는 title-fonts.md를 읽는다. -->

# 페이지의 서체

자기만의 제목 서체를 쓰는 페이지에 쓴다(`pottery-direction` D8). 본문 서체도 페이지가 정한다. 제품의 서체가 제목과 어울리면 그대로 두고, 어울리지 않으면 다른 것을 고르거나 페이지 전체를 한 서체로 쓴다.

1. 사실과 주인공에 맞는 서체 두세 가지를 Google Fonts에서 고른다. 한국어를 포함해 페이지가 출시하는 모든 언어의 글자가 있어야 한다.
2. 페이지의 실제 제목과 그 아래 문단을 각각으로 써서 데스크톱과 360px에서 보고 하나를 남긴다. 무엇을 쓸지 묻지 말고, 고른 것과 이유를 보고한다.
3. Fontsource 패키지를 설치한다. `@fontsource-variable/<name>`이고, 가변 서체가 없으면 `@fontsource/<name>`이다. 라이선스가 공개된 것인지 확인한다.
4. 전역 스타일시트가 아니라 그 페이지의 파일에서 import해 다른 화면이 불러오지 않게 한다. 정적 패키지는 보통 굵기만 불러오므로 쓰는 굵기마다 그 파일을 import한다(`@fontsource/gowun-batang/700.css`).
5. 페이지 테마의 `overrides`에 `font.display`, `font-weight.title`(불러온 굵기), `tracking.display`를 정한다. 본문 서체는 `font.sans`에 적으며 페이지의 조작 요소, 메뉴, 대화상자까지 닿는다. 그다음 `pottery tokens build`를 실행한다. `Heading` 컴포넌트 없이 쓴 제목에는 `font-(family-name:--font-display)`를 단다. `font-display`는 아무 일도 하지 않는다.

랜딩 템플릿의 서체는 예시다. 제품마다 다시 고른다.
