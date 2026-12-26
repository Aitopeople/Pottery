<!-- 사람이 읽는 한국어판이다. 에이전트는 first-screens.md를 읽는다. -->

# 직접 고르고 싶은 사용자를 위한 첫 화면 셋

사용자가 방향의 시안을 보자고 했을 때만 한다(`pottery-variants` V10). 아니면 글로 방향 하나를 고르고 전체를 초안으로 쓴다([방향](directions.ko.md)).

1. 먼저 방향 다섯을 쓴다. 가장 다른 셋을 고르고, 소재가 맞으면 뻔한 안도 넣는다. `compare: screens`로 두고 Options에는 그 셋만 남긴다.
2. `src/variants/<작업>/`에서 만든다. 안마다 뷰 하나를 두고 Options에 적은 이름을 쓴다(`paper-bag.tsx`). 스토리 파일 하나에 `Variants/<작업>` 제목을 달고 안마다 스토리 하나를 둔다. 태그는 `["reflow"]`이고, 효과나 `ArtStage`가 있으면 `"immersive"`도 붙인다.
3. 첫 화면만 실제 문구로 그리고 내용은 `fixtures.ts` 하나에서 가져온다. 사실, 주장, 동작, 사용자가 정한 것은 셋이 같다. 필요한 그림은 직접 그리거나 생각한 움직임을 대신하는 정지 화면으로 그린다. 고르기 전에는 예시를 열지 않는다(D7).
4. 안에 자기만의 색이 있으면 페이지 테마 `pottery/themes/<작업>-<이름>.json`을 두고 뷰의 루트에 `data-page-theme`으로 단다. `pottery tokens build`는 셋을 한 번에 돌린다. 필요한 새 제목 서체는 그 뷰의 파일에서 import한다. 브랜드를 보여 주는 페이지면 고를 때까지 폴더를 `surfaces.marketing`에 적어 둔다.
5. `pottery verify src/variants/<작업> --quick`을 한 번 돌린다. 다음 실행이 지우기 전에 안마다 `.pottery/cache/verify/<스토리>/`의 `baseline.png`와 `viewport_360_input_touch.png`를 `.pottery/work/<작업>/`에 `<이름>-desktop.png`와 `<이름>-360.png`로 복사한다.
6. 이미지와 함께 추천과 그 이유, 안마다 포기하는 것을 보여 준다. `status: draft`로 둔 채 기다린다. 사용자가 고르면 `chosen-by: person`으로 바꾸고 Choice에 그 말과, 나머지마다 `Dropped <이름>` 한 줄을 적는다.
7. `pottery-build`의 방향 확인을 실행한다. 그다음 고른 뷰를 제자리로 옮기고 미선택 초안을 위해 이번에 만든 미사용 파일과 의존성만 지운다. 테마를 지웠으면 `pottery tokens build`를 다시 돌린다. 거기서 페이지 전체를 초안으로 쓰고 평가받는다(D10). 고른 방향은 유지한다. 평가가 방향 자체를 문제 삼으면 다른 안으로 바꾸지 말고 사용자에게 보여 준다.
