# 컴포넌트 성숙도

컴포넌트마다 구현별 성숙도가 있다(`registry-item.json`의 `meta.maturity`). 제품이 설치한 시점의 성숙도는 lockfile에 남고, Drift는 거기서 읽는다.

아래 단계와 기준은 이미 운영 중인 시스템들의 방식을 따른다: GitHub Primer의 라이프사이클, GOV.UK의 experimental·stable 상태, Carbon의 컴포넌트 체크리스트, React Spectrum의 사전 출시 단계, USWDS와 VA.gov의 실사용 근거 규칙. 수치 기준은 Pottery가 정한 것이다.

## 단계

| 단계 | 제품 팀에 약속하는 것 | 표시 |
| --- | --- | --- |
| **experimental** | 아직 약속이 없다. API와 모양이 어느 릴리스에서든 바뀌거나 컴포넌트가 빠질 수 있다. 프로토타입이나, 위험을 받아들인 담당자가 있는 중요하지 않은 화면에만 쓴다. | 제품 코드의 import마다 Drift `experimental-usage` 경고. 대시보드에 주황 표시. |
| **beta** | 프로덕션에서 써도 된다. API 변경은 드물고, 마이그레이션 안내와 함께 나온다. | 대시보드에 파랑 표시. Drift는 조용하다. |
| **stable** | 새 메이저 버전과 마이그레이션 안내(또는 codemod) 없이는 export와 props를 깨지 않는다. 문서와 접근성 검토가 끝났다. | 대시보드에 초록 표시. Drift는 조용하다. |
| **deprecated** | 제거될 예정이다. 대체 컴포넌트와 제거 날짜가 있다. | import마다 Drift `deprecated-usage` 경고. 대시보드에 빨강 표시. |

제품은 experimental import를 사유와 함께 인정할 수 있다: `// pottery-ignore drift experimental-usage: 파일럿 화면, 담당자가 위험 감수`.

## experimental → beta

(H) 표시가 없는 항목은 기계로 확인할 수 있다(M).

- **M** `registry-item.json`이 완전하다: owner, exports, 비어 있지 않은 `tokens` 목록, `i18n.ko`의 한국어 설명.
- **M** `spec.md`와 `spec.ko.md` 둘 다 다음 절이 있다: **사용**(언제 쓰고 언제 쓰지 않는지), **변형**, **상태**, **접근성**(키보드, 역할, 포커스), `pottery-rules` 블록이 있는 **간격**.
- **M** 스토리 파일에 변형마다, 그리고 상태 절에 적은 상태마다(해당하면 disabled, focus-visible, error 포함) 스토리가 있다.
- **M** 컴포넌트 자체 소스에 Drift 위반이 없다: 하드코딩 값이나 임의값 클래스가 없다.
- **M** 자동 접근성 검사(axe)가 라이트·다크 모두에서 모든 스토리를 통과한다.
- **M** 상호작용 컴포넌트는 키보드 상호작용 테스트가 하나 이상 있다.
- **H** 디자인 리뷰: 구현이 spec과 맞는다.

## beta → stable

- **M** 제품 두 곳 이상에서 쓴다(각 제품의 lockfile로 센다).
- **M** 레지스트리 릴리스 두 번 이상 또는 60일 이상 export와 props가 바뀌지 않았다.
- **M** 모든 스토리에 시각 회귀 기준 이미지가 있고, RTL 스토리와 320px 폭 스토리가 통과한다.
- **M** 컴포넌트가 쓰는 모든 토큰 쌍이 대비 기준을 통과한다.
- **H** 스크린 리더와 키보드 수동 점검(NVDA, VoiceOver)을 날짜와 함께 기록한다. 12개월이 지나면 만료된다.
- **H** API 리뷰.

점검이 만료됐거나 접근성 검사가 실패하는 stable 컴포넌트는 beta로 내려간다.

## 기본 세트 현황 (2026-12-08)

컴포넌트 87개: experimental 75개, beta 11개, stable 1개(`utils`).

| 기준 | 충족 |
| --- | --- |
| 스토리 파일 | 86 / 87 |
| 한국어 spec과 설명 | 86 / 87 |
| 레지스트리 토큰 목록 | 82 / 87 |
| 절이 나뉜 spec | 4 / 87 |
| spec의 접근성 절 | 3 / 87 |
| 컴포넌트 테스트 | 0 / 87 |

대부분의 컴포넌트를 experimental에 묶어 두는 것은 spec과 테스트다. spec 절을 채우고 axe·키보드 검사를 더하면, 리뷰 인력을 더 들이지 않고도 대부분을 beta로 올릴 수 있다.
