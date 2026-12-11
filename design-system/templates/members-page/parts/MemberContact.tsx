import { MaskedValue, type MaskedValueProps } from "@/components/ui/masked-value";
import { sample } from "@/lib/sample";

/** The column's header. Only the Korean example has the column: its values come from `content.contacts`. */
export const contactHeader = () => sample({ en: "Phone", ko: "휴대폰" });

export interface MemberContactProps {
  /** The member's name: it names the value's group ("Jimin Lee's phone"), so each row's Show button is told apart by where it sits. */
  name: string;
  value: string;
  /** What shows while hidden: "010-****-7730". */
  masked: string;
  /** The product checks whether this person may see it (and logs the view). Without it the value is written plainly. */
  onReveal?: () => boolean | Promise<boolean>;
}

/**
 * An example of a regional part: a Korean team's phone numbers, hidden until a permitted person asks to see one
 * and the product allows it. It comes from `sample({ en: [], ko: [...] })` in content.ts, so English pages have
 * no such column; replace or delete it with your own rules for personal data.
 */
export function MemberContact({ name, value, masked, onReveal }: MemberContactProps) {
  if (!onReveal) return <span className="text-body-sm whitespace-nowrap tabular-nums">{value}</span>;
  const term = contactHeader();
  return (
    <MaskedValue
      name={sample({ en: `${name}'s ${term.toLowerCase()}`, ko: `${name}의 ${term}` })}
      value={value}
      masked={masked}
      onReveal={onReveal}
      labels={sample<MaskedValueProps["labels"]>({
        en: undefined,
        ko: {
          reveal: "보기",
          hide: "숨기기",
          checking: "확인하는 중…",
          hidden: "가려져 있음",
          refused: "이 정보를 볼 권한이 없어요.",
          failed: "권한을 확인하지 못했어요. 다시 시도해 주세요.",
        },
      })}
    />
  );
}
