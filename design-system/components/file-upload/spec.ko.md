# File Upload

MUI·Ant Design을 참고해 추가했다. 끌어다 놓기와 키보드(Enter·Space) 선택을 모두 지원한다. 업로드 진행률은 Progress와 함께 쓴다.

내장 문구는 영어가 기본이다. 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `` labels={{ prompt: "파일을 끌어다 놓거나 눌러서 고른다", anyType: "모든 형식", maxSize: (mb) => `최대 ${mb}MB`, tooBig: (names, mb) => `${names}: ${mb}MB를 넘는다`, remove: (name) => `${name} 삭제` }} ``

```pottery-rules
{
  "FileUpload": {
    "gap": "spacing.sm"
  }
}
```
