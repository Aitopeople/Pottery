# Toast

앱 최상위에 ToastProvider를 한 번 둔다. 사용자가 방금 한 작업의 결과에만 쓰고, 읽고 행동해야 하는 내용은 Alert나 Dialog로 보여준다.

내장 문구는 영어가 기본이다. 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `<ToastProvider labels={{ close: "닫기" }}>`
