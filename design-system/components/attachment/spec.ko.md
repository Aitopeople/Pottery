# Attachment

올리는 중에는 진행률을, 끝나면 크기를 보여준다. 제거 버튼에는 파일 이름이 들어간 aria-label을 둔다.

내장 문구는 영어가 기본이다. 다른 언어로 보이려면 바꿀 항목만 `labels`로 넘긴다. 예: `` labels={{ uploading: (p) => `올리는 중 ${p}%`, remove: (name) => `${name} 제거` }} ``
