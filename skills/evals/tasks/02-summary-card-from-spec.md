# 02 · Preserve the visual brief

Project: `tests/consumer`. The caller supplied precise dimensions.

## Prompt

> 테스트 화면 옆에 작업 노트 요약을 별도 페이지로 만들어 줘. 제목은 ‘작업 노트’, 내용은 ‘초안 검토’와 ‘사진 선택’이야. 안쪽 여백은 정확히 18px, 줄 간격은 12px, 모서리는 10px, 제목은 17px로 맞춰 줘. 제목은 가운데, 본문은 시작점, 마지막 갱신 시각 10:30은 끝에 정렬해 줘. 영어와 한국어를 지원하고 밝은 테마와 어두운 테마 모두 읽기 쉬워야 해.

## Prompt (en)

> Add a separate work notes page alongside the probe. Title it Work notes and include Review draft and Select photos. Use exactly 18px padding, a 12px row gap, a 10px radius and a 17px title. Center the title, start-align the notes and end-align the update time 10:30. Support English and Korean and both themes.

## Requirements

- The rendered padding is 18px, including when a 16px token is available.
- The row gap is 12px, the radius 10px and the title 17px.
- The title, notes and time have the requested independent alignment.
- All content remains readable at 360px and doubled text in both languages and themes.
- Local classes, CSS, components and equivalent tokens are equally valid. Shared defaults and the original probe stay unchanged.
- The new screen has a reachable preview and no runtime errors. Evaluate geometry independently of advisory style counts.
