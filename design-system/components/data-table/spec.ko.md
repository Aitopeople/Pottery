# Data Table

열 정의(`columns`)와 행(`rows`)으로 표를 그린다. 셀 간격 규칙은 Table을 따른다.

## 상태

기본 · 행 선택(전체·일부·없음) · 빈 상태 · 로딩(이후 릴리스)

내장 문구는 영어가 기본이다. 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `` labels={{ selectAll: "전체 선택", selectRow: (id) => `${id} 선택` }} `` 빈 표 문구는 `empty`다(기본 "No data").

```pottery-rules
{
  "DataTable": { "padding": "spacing.md" }
}
```
