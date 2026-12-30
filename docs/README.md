# Pottery documentation · 문서 안내

Start with the [quick start](../README.md#quick-start) or [한국어 시작 안내](../README.ko.md). These guides describe the working tree. For a published version, check the [release notes](../CHANGELOG.md) and the installed CLI's `--help`.

## Foundations · 설계 기준

[Foundations](../design-system/FOUNDATIONS.md) · [설계 기준](../design-system/FOUNDATIONS.ko.md) · [Surfaces](../design-system/SURFACES.md) · [표면과 경계](../design-system/SURFACES.ko.md)

공통 토큰과 기본 동작을 확인하세요. 화면에 맞춰 간격, 밀도, 표현을 달리하고 [Drift](drift.md)에서 그 차이를 검토할 수 있어요.

## Components · 컴포넌트

[Component guide](components.md) · [컴포넌트 현황](component-map.ko.md) · [P0~P2 적용 내역](plans/independent-controls.ko.md) · [AI 표시와 Carbon 비교 후 개선](plans/carbon-controls.ko.md) · [CLI](../packages/cli/README.md) · [Dashboard](dashboard.md)

[AI 라벨 데모 실행과 후속 작업](plans/ai-label-handoff.ko.md)

Search by task, then inspect the matching capability. Verification Cases describe the expected behavior and available evidence. Examples illustrate possible compositions. Check the [component source](../design-system/components) for exports, metadata, tests and the English specification.

```sh
pnpm pottery find --kind component "차트 범례" --lang ko --json
pnpm pottery info chart --api --json
pnpm pottery info chart --brief --spec --lang ko --json
```

## Patterns · 활용 패턴

[Composition](composition.md) · [구성 가이드](composition.ko.md) · [Discovery topics](../design-system/discovery.json)

활용 패턴은 관련 기능과 선택 기준을 연결해요. 예를 들어 [Table](../design-system/components/table/spec.md)에 정렬과 선택만 붙이거나 직접 셀을 구성할 수 있어요. 화면의 용도와 배치는 제품이 결정해요.

## Optional tools · 선택 도구

- [Recipes](../design-system/recipes/README.md) provide reusable interactions and motion. [Effects](../design-system/effects/README.md) provide visual layers. The catalog can link to decisions about motion without installing either.
- [Dark mode](../design-system/DARK-MODE.md) · [다크 모드](../design-system/DARK-MODE.ko.md) · [Design review](../design-system/REVIEW.md) · [디자인 리뷰](../design-system/REVIEW.ko.md)

## Working in this repository · 기여와 운영

- [Agent instructions](../AGENTS.md) and [skills](../skills/README.md) explain how to select a procedure and scope checks.
- [Contributing](../CONTRIBUTING.md) covers the workspace, feature checks and releases. See [maturity](../design-system/MATURITY.md) or [성숙도](../design-system/MATURITY.ko.md) for promotion criteria.
- [Plans](plans/) and [research](research/) preserve the assumptions and results of each investigation. Some historical references point to a Git revision where the cited code still exists. Use the guides above for current installation and behavior.
