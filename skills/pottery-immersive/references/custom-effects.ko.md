<!-- 사람이 읽는 한국어판이다. 에이전트는 custom-effects.md를 읽는다. -->

# 새 효과

카탈로그에 원하는 룩이 없을 때 쓴다(`pottery-immersive`). 셰이더 레이어가 아닌 그림은 그 스킬의 I11을 본다.

1. [룩](looks.ko.md)에서 가장 가까운 스택을 만들고 필름스트립을 읽는다. 충분히 비슷하면 여기서 멈춘다.
2. 룩을 생성기, 워프, 색 매핑, 마스크, 마무리, 인터랙션으로 나눈다. 카탈로그에 없는 부분만 새로 만든다.
3. 가장 가까운 효과를 복사한다. `pottery add effect <closest> --as <new-name>`. 그 부분의 기법 카드(디자인 시스템의 `effects/techniques/`. 위치는 `pottery info --json`의 `system.dir`)와 조각 설명서(`effects/std/REFERENCE.md`)를 읽는다.
4. 표준 조각만으로 쓴다. GLSL은 `uses`에 적은 것만 부를 수 있다. 색은 props로 받고 반복 횟수는 상수다.
   - `reveal`을 선언한 생성기의 등장은 컴파일러가 붙이므로 GLSL에서 `c.reveal`을 읽거나 `finish_applyReveal`을 부르지 않는다. 등장을 직접 놓으려면 `reveal: "none"`으로 선언한다.
   - `c.dark`를 읽는 GLSL은 `themes`(`ink`나 `own`)를 선언하고, `c.dark` 분기 없이 `themes`를 적으면 오류다.
   - 아이디어는 어디서든 읽고 코드는 직접 쓴다. React Bits, LYGIA, Shadertoy에서 복사하지 않는다. MIT나 Apache 소스에서 가져온 구조나 상수는 파일에 출처를 적는다.
5. `pottery verify --effect <new-name>`을 실행한다. 내 줄의 컴파일 오류, 선언한 등급 옆의 실측 등급, 스토리마다의 필름스트립이 나온다.
6. 등급을 넘으면 옥타브를 줄이고, 워프 단계를 줄이고, 반복을 줄인다. 그래도 넘을 때만 `T2`로 선언한다.
7. 입력, 라이트 테마 처리, 정지 화면, 원본 실패, 정리를 선언한다. 두 번째로 마운트해도 리스너와 반복은 하나씩이고, 제거하면 하나도 남지 않는다.
8. `effect.md`와 `effect.ko.md`에 나눈 방법, 쓴 카드와 출처, 쓰지 않을 때를 쓴다.
