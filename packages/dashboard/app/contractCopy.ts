import korean from "./messages/contract.ko.json";
import names from "./messages/preview-names.ko.json";

// Translate only the display text. The registry, test titles, evidence and check
// fingerprints must stay identical when the viewer switches languages.
function lookup(messages: Record<string, string>, key: string) {
  return Object.hasOwn(messages, key) ? messages[key] : undefined;
}

export function contractCopy(text: string, locale: string) {
  if (locale !== "ko") return text;
  const fixture = /^(.+) in the [\w.-]+\.test\.tsx? fixture$/.exec(text);
  return lookup(korean, text) ?? (fixture ? `${fixture[1]} 테스트 환경` : text);
}

export function previewName(name: string, locale: string) {
  if (locale !== "ko") return name;
  return lookup(names, name) ?? lookup(korean, name.replace(/([a-z])([A-Z])/g, "$1 $2")) ?? name;
}

const styleNames: Record<string, string> = {
  layout: "열 너비", auto: "자동", fixed: "고정",
  surface: "표 외곽", plain: "기본", quiet: "머리글 배경 없음", outlined: "테두리", inset: "컨테이너에 맞춤",
  density: "행 간격", compact: "조밀하게", regular: "기본", spacious: "넉넉하게",
  overflowMode: "긴 텍스트", wrap: "줄바꿈", nowrap: "한 줄", truncate: "말줄임표", fade: "끝 흐리기",
};

export function styleName(value: string, locale: string) {
  return locale === "ko" ? lookup(styleNames, value) ?? value : value;
}

const conditions: Record<string, string> = {
  baseline: "기본 화면", "viewport:360 input:touch": "360px 터치", "motion:reduce": "모션 줄이기",
  "colorScheme:dark": "다크 모드", "browserZoom:2": "브라우저 확대 200%", "viewport:320": "너비 320px",
  "input:keyboard": "키보드", "contrast:high": "고대비", "lang:ko": "한국어", "lang:pseudo": "긴 문구",
};

export function conditionLabel(label: string, locale: string) {
  return locale === "ko" ? lookup(conditions, label) ?? label : label;
}
