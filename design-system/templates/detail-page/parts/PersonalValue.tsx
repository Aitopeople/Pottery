import { MaskedValue, type MaskedValueProps } from "@/components/ui/masked-value";
import { useFormat } from "@/components/ui/pottery-provider";

export interface PersonalValueProps {
  /** What the value is ("Phone number"): names the group and the Show button. */
  term: string;
  value: string;
  /** What shows while hidden: "010-****-5678". */
  masked: string;
  /** The product checks permission (and logs the view) and answers whether to show it. */
  onReveal: () => boolean | Promise<boolean>;
}

/**
 * A personal value hidden until a permitted person asks to see it, with the reveal checked and logged by the
 * product. Optional: a product whose rules do not ask for masking leaves `onReveal` out, and the page writes
 * the value plainly. The Show and Hide buttons say what they show, as several sit on one page.
 */
export function PersonalValue({ term, value, masked, onReveal }: PersonalValueProps) {
  const f = useFormat();
  const lower = term.toLowerCase();
  return (
    <MaskedValue
      name={term}
      value={value}
      masked={masked}
      onReveal={onReveal}
      labels={f.text<MaskedValueProps["labels"]>({
        en: { reveal: `Show ${lower}`, hide: `Hide ${lower}` },
        ko: {
          reveal: `${term} 보기`,
          hide: `${term} 숨기기`,
          checking: "확인하는 중…",
          hidden: "가려져 있음",
          refused: "이 정보를 볼 권한이 없어요.",
          failed: "권한을 확인하지 못했어요. 다시 시도해 주세요.",
        },
      })}
    />
  );
}
