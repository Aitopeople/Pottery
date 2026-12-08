# Container

페이지 콘텐츠의 최대 너비와 좌우 여백을 정한다. 기본은 `container.2xl`. 폼, 상세 정보, 설명 글은 줄 길이 때문에 `md`로 제한한다.

좌우 여백은 페이지 거터 토큰을 따른다: 1024px 미만은 `layout.gutter-narrow`, 이상은 `layout.gutter`. 거터를 바꾸려면 Container에 패딩 클래스를 덧붙이지 말고 테마에서 이 두 토큰을 바꾼다.

```pottery-rules
{
  "Container": { "padding": "spacing.md" }
}
```
