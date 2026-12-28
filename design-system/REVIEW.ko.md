# 디자인 리뷰 점검표

[깊이·글자·조작 기준](FOUNDATIONS.ko.md)에 따라 시각적 높이와 포털 순서를 따로 점검한다. 같은 데이터로 누름·처리 중·초점 복귀를 비교하고 360px 터치, 320 CSS px 리플로, 브라우저 확대 200%까지 각각 확인한다. 루트 글자 확대는 Drift의 추가 관측으로 다룬다.

[MATURITY.ko.md](MATURITY.ko.md)의 experimental → beta 기준은 사람이 하는 단계로 끝난다: 구현이 spec과 맞는지. spec에 절이 모두 있는지, 적어 둔 변형과 상태마다 스토리가 있는지, axe와 키보드 테스트가 통과하는지는 기계 기준이 이미 확인했다. 리뷰어는 기계가 볼 수 없는 것, 곧 화면에 그려진 것이 spec이 말하는 것과 같은지를 본다.

## 리뷰할 컴포넌트

```bash
cd design-system && node ../packages/cli/dist/index.js maturity --all
```

리뷰 기록이 없는 beta·stable 컴포넌트에는 `디자인 리뷰 대기`가 붙고(영어 환경에서는 `design review pending`), 요약 줄이 그 수를 센다. 한 번에 컴포넌트 하나, 또는 작은 묶음(Select와 Combobox, Dialog와 Alert Dialog)씩 본다.

## 준비

1. 빌드하고, 컴포넌트를 설치한 제품에서 대시보드를 연다. `tests/consumer`에는 모두 설치돼 있다:

   ```bash
   pnpm build
   cd design-system && node ../packages/cli/dist/index.js tokens build && node ../packages/cli/dist/index.js registry build
   cd ../tests/consumer && pnpm pottery dev
   ```

   예제에 설치한 뒤로 컴포넌트가 바뀌었다면 먼저 다시 설치한다: `pnpm pottery add <name> --overwrite`.
2. **컴포넌트** 화면에서 컴포넌트를 고른다. 미리보기 옆 **명세** 탭에 spec이 있다. `spec.md`도 함께 열어 둔다.

## 점검

- 같은 한 줄 데이터로 밀도별 auto·fixed의 셀 여백과 행 높이를 실측한다. 표 폭 639·640px을 비교한다. 정적 호버·헤더 정렬·내부 스크롤을 확인한다. 여백 0과 열 침범을 정상 대조군과 함께 재현한다. 표는 0·1·3건, 로딩·실패·재시도와 짧은 마지막 페이지를 비교한다. 긴 글·날짜·버튼을 넣어 본다. 페이지가 있을 때만 행 공간을 예약한다. 옆 카드 때문에 늘어나는지 본다.

- [ ] **[경계](SURFACES.ko.md)**. 반복 행과 겹친 면을 라이트·다크에서 확인한다. 같은 영역을 두 번 감싸지 않는가? 그림자가 없어도 입력과 선택, 초점을 찾을 수 있는가?

- [ ] **사용**: 컴포넌트가 spec이 말하는 용도대로 동작한다. spec이 금지하는데 API가 부추기는 쓰임이 있으면 적는다.
- [ ] **변형**: 변형 절에 적힌 스토리를 하나씩 본다. 색, 크기, 강조, 아이콘 위치가 spec 설명과 같다.
- [ ] **상태**: 적힌 상태 스토리(disabled, focus-visible, error, loading, selected…)를 하나씩 본다. hover와 pressed는 스토리가 없으니 미리보기에서 포인터로 확인한다.
- [ ] **간격**: 안쪽 여백, 간격, 높이가 간격 절과 `pottery-rules` 블록과 맞다. 컴포넌트가 읽는 토큰은 **토큰** 탭에 있다.
- [ ] **접근성, 키보드**: 키보드만으로 컴포넌트에 닿고, 접근성 절이 말하는 대로(Tab, 화살표, Enter, Space, Esc) 조작하고, 매번 포커스 링이 보인다. 팝업이 열리고 닫힐 때 포커스가 spec이 말하는 곳으로 간다.
- [ ] **접근성, 스크린 리더**: NVDA나 VoiceOver로 짧게 확인한다. 역할, 이름, 상태가 spec에 적힌 대로 읽힌다. 전체 점검은 이 단계가 아니라 stable 기준이다.
- [ ] [라이트·다크 기준](DARK-MODE.ko.md)에 따라 두 미리보기를 비교한다. 선택 표시, 포커스, 표면 경계와 팝업, 차트, 미디어 위 글자를 확인한다.
- [ ] **compact 밀도**: **테마** 화면에서 밀도를 Compact로 바꾸고, 그 화면의 미리보기에서 컴포넌트 스토리를 고른다. 미리보기에만 적용되니 Apply는 누르지 않고, 끝나면 변경을 버린다. 컴포넌트가 촘촘해지고, 겹치거나 잘리는 곳이 없다.
- [ ] **좁은 폭**: 미리보기를 모바일 기기나 320px로 바꾼다. 글자가 spec이 말하는 대로 줄바꿈되거나 말줄임된다.

## 기록

구현이 spec과 맞으면, 또는 리뷰에서 나온 수정을 마치면 컴포넌트의 `registry-item.json`에 기록을 넣는다:

```json
"meta": {
  "reviews": {
    "design": { "by": "@your-handle", "date": "2026-12-08", "notes": "확인한 것, 넘어간 것." }
  }
}
```

- `by`: 리뷰어 핸들. `date`: 리뷰한 날, `YYYY-MM-DD`. `notes`: 선택이지만, 넘어간 것과 그 이유를 적어 두면 다음 리뷰어가 다시 찾지 않아도 된다.
- 틀린 쪽이 spec이면 같은 풀 리퀘스트에서 spec을 고친다.
- `node ../packages/cli/dist/index.js registry build`와 `maturity`를 다시 실행한다. 컴포넌트가 대기 수에서 빠지고, 대시보드에서 "리뷰 대기"가 사라진다.

구현이 맞지 않고 수정이 작지 않으면, 기록은 넣지 않고 찾은 내용으로 이슈를 연다. 컴포넌트는 beta이면서 리뷰 대기로 남는다.
