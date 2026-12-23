// Compare a request and a single authored role phrase in either language.
// These concepts affect ranking only. They never supply a component or export.
const vocabulary = {
  choose: ["choose", "choice", "select", "pick", "선택", "고르기", "고르는", "고르려면", "고르고", "고르다"],
  one: ["one", "single", "하나", "하나만", "단일"],
  option: ["option", "item", "value", "list", "목록", "항목", "선택지", "옵션", "값"],
  search: ["search", "searchable", "검색"],
  visible: ["visible", "radio", "펼친", "펼쳐", "라디오"],
  dropdown: ["dropdown", "드롭다운"],
  native: ["native", "browser", "브라우저"],
  date: ["date", "day", "날짜"],
  range: ["range", "interval", "start", "end", "기간", "범위", "시작일", "종료일"],
  calendar: ["calendar", "picker", "popup", "input", "달력", "팝업", "입력"],
  notice: ["notice", "notification", "알림"],
  transient: ["temporary", "brief", "briefly", "transient", "disappear", "일시", "잠깐", "사라지는"],
  persistent: ["persistent", "inline", "permanent", "본문", "인라인", "계속", "지속", "지속적인", "영구"],
};
export type RoleConcept = keyof typeof vocabulary;
const concepts = new Map<string, RoleConcept>();
for (const concept of Object.keys(vocabulary) as RoleConcept[]) {
  const words = vocabulary[concept];
  for (const word of words) concepts.set(word, concept);
}

export function roleConcepts(words: Iterable<string>): Set<RoleConcept> {
  const result = new Set<RoleConcept>();
  for (const word of words) {
    const concept = concepts.get(word);
    if (concept) result.add(concept);
    // "One visible choice" names both the action and its object.
    if (word === "choice") result.add("option");
  }
  return result;
}

/** Only use the shared purpose when the object and action are clear.
 * Explicit interaction details must narrow the choices or defer to text search. */
export function requestedConcepts(words: ReadonlySet<string>): RoleConcept[] | undefined {
  const mentions = (...terms: string[]) => terms.some(term => words.has(term));
  const cues = roleConcepts(words);
  if (cues.has("notice")) {
    if (mentions("toast", "alert", "setting", "toggle", "switch", "설정", "켜기", "끄기")) return;
    if (cues.has("transient") && cues.has("persistent")) return;
    if (cues.has("transient")) return ["notice", "transient"];
    if (cues.has("persistent")) return ["notice", "persistent"];
    return ["notice"];
  }
  if (!cues.has("choose")) return;
  if (cues.has("date")) {
    if (!cues.has("range") && !cues.has("calendar")) return ["choose", "date"];
    return;
  }
  if (!cues.has("option") || mentions("file", "파일", "reorder", "재정렬", "drag", "드래그")) return;
  if (cues.has("native")) return ["choose", "native"];
  if (cues.has("search")) return ["choose", "search"];
  if (!cues.has("one") || mentions("multiple", "multi", "여러", "다중", "복수")) return;
  if (cues.has("visible")) return ["one", "visible"];
  if (cues.has("dropdown")) return ["one", "dropdown"];
  return ["choose", "one", "option"];
}
