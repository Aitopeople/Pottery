<!-- 사람이 읽는 한국어판이다. 에이전트는 looks.md를 읽는다. 표의 행, 레이어, 숫자는 looks.md와 같아야 한다(테스트가 확인한다). -->

# 룩

룩은 `<EffectCanvas>` 하나 안에 카탈로그 레이어를 아래에서 위로 쌓은 것이다: 생성기, 워프, 색 매핑, 도형이나 마스크, 마무리, 인터랙션(I3). 페이지의 방향을 고른 뒤에 연다(`pottery-direction` D7). 이미 정한 그림을 레이어로 어떻게 만드는지 보여 줄 뿐, 어떤 그림을 그릴지 정해 주지 않는다. 모든 prop, 범위, 바인딩은 [catalog.ko.md](catalog.ko.md)에 있다.

표를 읽는 법:

- **레이어**는 아래에서 위 순서의 효과 이름이다. 괄호 안의 props는 그 룩이 기대는 값이고, 나머지는 기본값에서 시작한다.
- **등급**, **패스**, **비용**은 적힌 대로 쌓았을 때 컴파일러가 내는 값이다. 비용은 캔버스 한도 6 중 이 스택이 쓰는 몫이다(I4). 재질이 읽는 숨은 shape 레이어도 비용에 들어간다.
- **예산**은 `ok`이거나, 적힌 대로 쌓으면 어느 예산을 넘는지 말한다(I4).
- **움직이는 법**은 그 룩에 어울리는 바인딩과 내장된 포인터 반응이다. 전부가 아니라 하나나 둘만 묶는다.

테스트가 모든 행을 컴파일한다(`design-system/test/immersive-skill.test.ts`). 이름, prop, 숫자가 사실과 달라지면 거기서 실패한다.

## 룩

| 룩 | 레이어(아래에서 위로) | 등급 | 패스 | 비용 | 예산 | 움직이는 법 |
| --- | --- | --- | --- | --- | --- | --- |
| 메시 블롭 | `mesh-gradient`, `grain` | T1 | 1 | 2 | ok | `swirl`을 `pointer`나 `scroll`에, `distortion`을 `intro`에 |
| 오로라 커튼 | `aurora`, `grain`, `vignette` | T1 | 1 | 2 | ok | `reach`는 바인딩 없이 fine 포인터 아래에서 자락을 들어 올린다. `height`를 `intro`에, `amplitude`를 `pointer`나 `scroll`에 |
| 입체 오로라 | `aurora-volume`, `grain` | T2 | 2 | 4 | ok | `height`를 `intro`에, `folds`를 `pointer`나 `scroll`에 |
| 움직이는 궤적 | `light-trails` | T1 | 1 | 1 | ok | `speed={0}`으로 두고 `progress`를 `scroll`에 연결해 사용자가 직접 진행하게 한다 |
| 부드러운 가장자리 | `dot-field` (`size={0.16} speed={0} push={0}`), `progressive-blur` | T2 | 2 | 4 | ok | 점의 가장자리를 보고 `radius={0}`으로 복원한다. 글은 HTML로 둔다 |
| 색 분리 | `line-waves` (`speed={0} pull={0} width={1.5} glow={0.2}`), `chromatic` (`mode="directional" angle={90}`) | T1 | 2 | 2 | ok | 선을 가로지르는 분리와 `amount={0}`을 비교한다. 부드러운 그라디언트만으로 판정하지 않는다 |
| 스포트라이트 히어로 | `mesh-gradient`, `cursor-light` (`idle={0.7}`), `grain` | T1 | 1 | 3 | ok | 빛은 바인딩 없이 fine 포인터를 따라간다. 터치에서는 `idle`만큼의 빛이 `position`에 남는다. `strength`를 `scroll`이나 `intro`에 |
| 흐르는 잉크 | `flow-field` (`levels={2}`), `gradient-map`, `grain` | T2 | 2 | 4 | ok | `warp`를 `scroll`, `intro`, `pointer`에 |
| 실크·크롬 | `silk`, `bloom`, `tone` (`tonemap="aces"`) | T2 | 2 | 4 | ok | `light`를 `pointer`에, `sheen`을 `intro`나 `scroll`에 |
| 볼류메트릭 빛 | `plasma-volume`, `bloom` | T2 | 3 | 6 | 초과: T2 레이어 둘(`plasma-volume`, `bloom`) | `twist`를 `pointer`나 `scroll`에, `density`를 `scroll`이나 `intro`에 |
| 메타볼 | `metaballs`, `gradient-map` | T1 | 1 | 1 | ok | 포인터는 바인딩 없이 공 하나가 된다(`reach`). `size`를 `intro`에, `gooeyness`를 `scroll`에 |
| 리퀴드 메탈 로고 | `svg-mask` (`id="logo" visible={false}`), `liquid-metal` (`shape="logo" mask="logo"`), `tone` | T2 | 2 | 4 | ok | `distortion`을 `pointer`, `scroll`, `intro`에 |
| 레트로 디더 | `flow-field` (`levels={1}`), `dither` (`matrix="4"`) | T2 | 2 | 2 | ok | `warp`를 `scroll`이나 `intro`에. `dither`에는 색 토큰 둘을 준다 |
| 하프톤 인쇄 | `mesh-gradient`, `halftone`, `paper-texture` (`blend="multiply"`) | T1 | 1 | 2 | ok | `size`(halftone)를 `scroll`이나 `intro`에 |
| 두 가지 잉크 인쇄 | `overprint` | T1 | 1 | 1 | ok | `second`와 `slip`을 `scroll`에. 둘째 판이 찍힌 다음 제자리로 들어온다 |
| 별밭 워프 | `starfield`, `chromatic` | T1 | 2 | 2 | ok | `warp`(starfield)와 `amount`(chromatic)를 `scroll-velocity`에, `density`를 `intro`에 |
| 유리 너머 | `mesh-gradient`, `fluted-glass` | T2 | 2 | 4 | ok | `refraction`을 `scroll`, `intro`, `pointer`에 |
| 네온 사인 | `text-mask` (`id="title" visible={false}`), `neon` (`shape="title"`), `bloom` | T2 | 2 | 5 | ok | `intensity`(neon이나 bloom)를 `intro`나 `scroll`에 |
| 선 다발 | `line-waves`, `bloom` | T2 | 2 | 4 | ok | `spread`를 `intro`에, `amplitude`를 `scroll`이나 `pointer`에. `bloom`을 빼면 T1, 패스 1, 비용 1이다 |
| 스크롤 리빌 히어로 | `mesh-gradient`, `ripple`, `reveal` | T1 | 1 | 3 | ok | `open`(reveal)과 `reach`(ripple)를 `scroll`에. `mesh-gradient` 자리에는 어떤 생성기든 올 수 있다 |

컨트롤 가장자리에 잠깐 빛을 주려면 위치 기준이 있는 컨트롤의 직계 자식으로 `<EdgeGlint />`를 넣는다. 초점 표시는 컨트롤 자체에 남긴다.

## 카탈로그로 아직 만들지 못하는 룩

카탈로그에 없는 블록이 필요한 룩이다. 가장 가까운 스택을 제안하거나, 없는 블록을 커스텀 효과로 쓴다([새 효과](custom-effects.ko.md)). 그 일을 더 잘하는 외부 라이브러리를 써도 된다(I6).

| 룩 | 없는 것 | 카탈로그로 가장 가까운 것 |
| --- | --- | --- |
| 3D 물결 그라디언트 | 필드를 원근이 있는 평면에 눕히는 워프, 그리고 필드의 기울기에서 얻는 음영. 표준 조각 `coord.perspective`는 있지만 그것을 쓰는 카탈로그 레이어가 없다 | `flow-field`, `halftone` |
| 유체 잉크 커서 | 유체 시뮬레이션(T3, 다음 단계 예정) | `flow-field`, `pointer-stir` |
| 3D 유리 굴절 | 레이마치 유리 재질(T3, 다음 단계 예정) | `mesh-gradient`, `fluted-glass` |
