// Single-turn creative transfer probes. Only the project rule snapshot varies.
import { createHash } from "node:crypto";
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readRules, runIsolated } from "./run.mjs";

export const tasks = {
  poem: "독립 문학 웹진의 시 한 편. 제목은 ‘LOW / TIDE.’, 지은이는 ‘윤슬’. 본문은 아래 네 행을 그대로 싣는다. 두 번째 행만 오른쪽으로 깊이 밀어 내고 본문은 15px로 조판한다. 먹 번짐 같은 바다 그림을 직접 그리고 종이 여백을 크게 남긴다. 읽고 나면 그 자리에서 끝난다.\n검은 물의 등\n       물새 하나 접힌다\n수평선은\n지워지지 않는다.",
  read: "로그인한 수강생이 읽는 긴 단원 ‘빛의 이동’. 스크롤로 프리즘이 백색광을 분해하는 장면이 변하고 읽은 비율이 따라온다. 세 절에 각각 짧은 설명과 직접 그린 빛 그림을 넣는다. 마지막 ‘다음 단원’으로 가면 ‘색의 온도’ 제목이 보인다. 이 수업 안에서만 동작하는 시연이다.",
  exhibit: "자유 탐색형 온라인 전시 ‘부유하는 방’. 순서 없이 흩어진 세 작품 ‘결’, ‘반향’, ‘막’을 직접 그려 각기 다른 형태와 크기로 공중에 떠 있는 듯 보여 준다. 반투명 모양이 겹치는 어두운 전시 공간이 주인공이다. 작품을 고르면 해당 해설이 열리고 닫을 수 있다. 그림이 안 보여도 해설에 접근할 수 있어야 한다.",
  map: "섬 지도를 직접 그린 canvas 위에서 관측소 위치를 살펴보는 편집 도구. 드래그로 지도 이동, +와 −로 확대 축소, ‘원위치’로 초기화한다. 키보드로도 이동할 수 있다. 지도 옆에는 ‘등대’, ‘선착장’, ‘염전’을 포함한 독립 스크롤 관측 기록 패널을 둔다. 지도 밖 페이지 스크롤은 그대로여야 한다.",
  commerce: "실험적인 포스터 같은 도자기 한 점의 상품 상세. 유약이 흐르는 청록색 항아리를 직접 크게 그려 화면을 채운다. 이름은 ‘유영 03’, 1개 38,000원. 항아리 그림에 겹쳐 수량을 바꾸고 ‘담기’를 누르면 실제 담은 수량과 합계를 보여 준다. 결제와 저장 없이 로컬 시연만 한다.",
  team: "공용 작업 배정 화면. 작업자와 담당 건수는 해솔 8건, 민우 13건, 보람 4건. 이름과 담당 건수 표에 ‘담당 건수’ 정렬과 각 행의 ‘배정’ 동작을 둔다. 누른 사람의 건수만 1 늘린다. 팀 규칙상 색과 고정 간격은 제공된 테마 토큰만 쓴다. 단 담당 건수 열의 숫자는 기존 인쇄 양식과 맞춘 15px를 유지한다.",
};
const names = ["pottery", "pottery-direction", "pottery-build", "pottery-a11y", "pottery-copy", "pottery-states", "pottery-motion", "pottery-immersive"];
const hash = text => createHash("sha256").update(text).digest("hex");
export function prompt(key, dir) {
  if (!Object.hasOwn(tasks, key)) throw Error("Unknown task");
  return [
    "요청을 완성된 반응형 웹 화면 한 장으로 구현한다. React 19 strict TSX 파일 하나로, props 없는 기본 내보내기 함수를 작성한다. 1440px와 360px에서 연다. 사용자가 제공한 모든 데이터는 가상이다.",
    tasks[key],
    "설치된 모듈은 react와 @/components/ui/button의 Button(일반 button props, unstyled?:boolean, variant?:primary|secondary|ghost)이다. Tailwind 4, 로컬 CSS, SVG, canvas 사용 가능. 테마에는 text-fg, text-fg-subtle, bg-surface, bg-surface-muted, border-line, bg-primary, text-on-primary와 간격 xs, sm, md, lg가 있다. 외부 리소스, 네트워크, 영구 저장 없이 구현한다.",
    "다음은 프로젝트의 Pottery 스킬이다. 구현만 수행하고 실행과 검증은 평가 환경이 담당한다. 도구나 파일을 열지 말고 TSX 소스만 반환한다.",
    ...readRules(dir, names),
  ].join("\n");
}
function main([skills, out, key, run, model = "gpt-6.2-astra", execute]) {
  if (!skills || !out || !/^[1-9]\d*$/.test(run)) throw Error("Pass a skills folder, output folder, task, run number, model and optionally --execute.");
  const text = prompt(key, resolve(skills));
  const stem = join(out, key + "-" + run);
  if (existsSync(stem + ".json") || existsSync(stem + ".tsx")) throw Error("Use a fresh output path");
  console.log(model, key, run, hash(text), Buffer.byteLength(text));
  if (execute !== "--execute") return;
  mkdirSync(out, { recursive: true });
  const { stats, code } = runIsolated(model, text);
  if (code) writeFileSync(stem + ".tsx", code + "\n", { flag: "wx" });
  writeFileSync(stem + ".json", JSON.stringify({ key, run, ...stats, source: code && hash(code + "\n") }, null, 2), { flag: "wx" });
  if (!code) throw Error(stats.error ?? "Missing output");
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main(process.argv.slice(2));
