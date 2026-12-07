# Table

행과 열로 비교하는 데이터를 보여준다. 정렬·선택·페이지네이션이 필요하면 Data Table을 쓴다.

## 간격 규칙

- 셀 패딩은 `spacing.md`. 업무형 프리셋은 밀도 compact에서 같은 토큰이 줄어든다
- 헤더 셀 높이는 `spacing.control-md`, 좌우 패딩은 `spacing.md`
- 표 아래 캡션과의 간격은 `spacing.sm`

```pottery-rules
{
  "TableCell": { "padding": "spacing.md" },
  "TableHead": { "padding": "spacing.md", "height": "spacing.control-md" }
}
```

## 접근성

- 숫자 열은 오른쪽 정렬한다
- 선택된 행은 `selected`로 표시하고, 색 외에 체크박스로도 상태를 드러낸다
