export type Particle = "을/를" | "이/가" | "은/는" | "과/와" | "으로/로" | "이나/나" | "이랑/랑" | "아/야";

/** Final consonant of a word in Latin letters, by the way its last letters are usually read in Korean. */
function latinFinal(word: string): number {
  const w = word.toLowerCase();
  // Read letter by letter: an acronym (URL, PR), or letters without a vowel (sm, xl). L 엘, M 엠, N 엔, R 알.
  if (/(?:^|[A-Z])[A-Z]$/.test(word) || !/[aeiouy]/.test(w)) return { l: 8, m: 16, n: 4, r: 8 }[w.slice(-1)] ?? 0;
  if (/ng$/.test(w)) return 21; // 빌링
  if (/(?:l|le)$/.test(w)) return 8; // 엑셀, 구글
  if (/(?:m|[aiou]me)$/.test(w)) return 16; // 줌, 크롬
  if (/(?:n|[aiou]ne)$/.test(w)) return 4; // 노션, 라인
  // A stop is a final consonant after one short vowel (슬랙, 깃, 앱), not after another consonant or a long vowel (링크, 루트).
  if (/(?:[aeiou]ck|(?:^|[^aeiou])[aeiou][ck]|ook)$/.test(w)) return 1;
  if (/(?:^|[^aeiou])[aeiou]t$/.test(w)) return 19;
  if (/(?:^|[^aeiou])[aeiou](?:b|pp?)$/.test(w)) return 17;
  return 0;
}

/** Final consonant of the last sound, read the way a Korean speaker says it: 0 none, else the jongseong index. */
function finalConsonant(word: string): number {
  const text = word.replace(/[\s()[\]{}<>"'`’”.,:!?]+$/, "");
  const last = text.slice(-1);
  if (!last) return 0;
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28;
  // Digits as read in Sino-Korean: 0 영, 1 일, 3 삼, 6 육, 7 칠, 8 팔 end in a consonant.
  const digit: Record<string, number> = { "0": 21, "1": 8, "3": 16, "6": 1, "7": 8, "8": 8 };
  if (last in digit) return digit[last];
  const latin = /[A-Za-z]+$/.exec(text);
  return latin ? latinFinal(latin[0]) : 0;
}

/**
 * The word with the particle that fits it: `josa("사과", "을/를")` → "사과를", `josa("Slack", "을/를")` → "Slack을",
 * `josa("서울", "으로/로")` → "서울로". Latin words follow their usual Korean reading, an approximation.
 * The same function as `josa` in design-system/components/utils/format.ts, which is installed into products
 * and cannot import this package: change both.
 */
export function josa(word: string | number, particle: Particle): string {
  const text = String(word);
  const [withFinal, withoutFinal] = particle.split("/");
  const final = finalConsonant(text);
  // 으로/로 takes 로 after ㄹ too: 서울로, 칼로.
  const usesFirst = particle === "으로/로" ? final !== 0 && final !== 8 : final !== 0;
  return text + (usesFirst ? withFinal : withoutFinal);
}
