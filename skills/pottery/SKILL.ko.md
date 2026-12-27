<!-- 사람이 읽는 한국어판이다. 에이전트는 SKILL.md를 읽는다. 규칙 id, 섹션 수, 표의 행 수는 SKILL.md와 같아야 한다(스킬 lint가 확인한다). -->

# Pottery

> 화면마다 구성을 자유롭게 잡는다. 공용 동작은 일관되게 유지하고 새 부품은 쓰임을 추적할 수 있게 한다.

## 시작

현재 작업과 관련된 부분만 읽는다. 작은 수정은 여기서 끝낸다. 새 구성은 `pottery-direction` 다음 `pottery-build`, 상태 변경은 `pottery-states`, 여러 결정이 얽히면 `pottery-flow`를 쓴다. 프로젝트 규칙과 요청받은 검토를 따른다.

부품 하나는 `pottery info <name> --json --brief --spec`으로 본다. 프로젝트 정보가 없으면 `pottery info --json --brief` 출력을 `pnpm exec node <this skill directory>/scripts/context.mjs`에 넘긴다.

## 규칙

- **P1** 동작이 맞으면 재사용한다. 탐색이 필요하면 `pottery find --kind component <purpose>`를 쓰고 필요할 때 `pottery add <name>`을 실행한다. 설치한 부품은 `config.components.alias`로 가져온다.
- **P2** 관련 스펙에서 변형, 크기, 지원하는 prop을 확인한다.
- **P3** 레이아웃과 외형은 화면에서 정한다. 속성, 클래스, 지원하는 슬롯이나 `unstyled`를 쓰고 초점과 상태 표시를 유지한다.
- **P4** 크기, 색, 리듬, 모션은 화면에 맞춘다. 공유할 [값](references/values.ko.md)은 `pottery find --value 16px`로 찾을 수 있다.
- **P5** 토큰이나 한정된 `dark:` 스타일을 쓰고 두 테마에서 대비를 확인한다.
- **P6** 시맨틱 HTML이나 P1에 따라 동작이 맞는 컨트롤로 접근성을 유지한다.
- **P7** 한 화면을 위해 공용 파일을 바꾸지 않는다. 독립 복제는 `pottery add <name> --as <new-name>` 후 `pottery-extend` E6을 따른다.
- **P8** 제품의 번역 방식을 따른다. 두 언어의 스토리와 예시는 `sample({ en, ko })`를 쓴다.
- **P9** `pottery verify --changed --plan`으로 범위를 잡는다. `pottery check`를 포함한 `rules.verify`와 좁은 화면 및 변경 언어의 관련 대상을 `--quick` 없이 검사한다. 오류를 해결하고 중요한 위험과 검증 누락을 알리며 시각적 제안은 대시보드에 남긴다.
- **P10** 입력, 대상, 조건이 같을 때만 검사를 재사용한다. 재사용을 구분해 알리고 변경 시 `--resume <key>`를 바꾸며 릴리스 때는 새로 돌린다.
- **P11** 경계, 깊이와 리듬은 디자인에 맞게 고른다. 강제 색상에서도 컨트롤, 선택, 초점이 보이게 한다.
- **P12** `pottery add <name> --dry-run`으로 미리 보고 로컬 수정을 보존하며 복구 전 동의를 받는다. 도입과 보류 파일은 [업데이트](references/updating.ko.md)를 본다.
- **P13** 공용 부품은 의미, 키보드, 초점, 상태와 기본값을 맡는다. 호출부는 내용, 필드, 순서, 정렬과 구조를 정한다. 템플릿과 스토리는 예시다.
- **P14** 위험한 동작은 타입, Drift, axe 외에도 실패를 드러낼 사례와 비슷한 정상 사례를 검증한다.
- **P15** 크기 prop을 우선한다. Tailwind `w-md`는 간격이므로 컨테이너는 `max-w-(--container-sm)`로 명시한다.

## 마치기 전에

| 확인할 점 | 고치는 법 |
| --- | --- |
| 새 재사용 부품 | `pottery-extend` E6으로 사용처를 확인한다. |
| 계획만 있음 | 실제 검사하거나 미검증 범위를 밝힌다. |
