import { Search } from "lucide-react";
import { PotteryIcon } from "@/lib/pottery-icons";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { sample } from "@/lib/sample";

export default {
  title: "Forms/Input Group",
  component: InputGroup,
};

export const Default = {
  render: () => (
    <div className="flex max-w-[20rem] flex-col gap-sm">
      <InputGroup>
        <InputGroupAddon>
          <PotteryIcon name="search" glyph={Search} />
        </InputGroupAddon>
        <InputGroupInput placeholder={sample({ en: "Search files", ko: "파일 검색" })} aria-label={sample({ en: "Search files", ko: "파일 검색" })} />
      </InputGroup>
      <InputGroup>
        <InputGroupInput placeholder="0" aria-label={sample({ en: "Weight", ko: "무게" })} inputMode="decimal" />
        <InputGroupAddon>kg</InputGroupAddon>
      </InputGroup>
    </div>
  ),
};

export const WithButton = {
  tags: ["reflow"],
  render: () => (
    <InputGroup className="max-w-[20rem]">
      <InputGroupInput readOnly defaultValue="https://example.com/notes" aria-label={sample({ en: "Share link", ko: "공유 링크" })} />
      <InputGroupAddon>
        <Button variant="ghost" size="sm" targetSize="touch">
          {sample({ en: "Copy", ko: "복사" })}
        </Button>
      </InputGroupAddon>
    </InputGroup>
  ),
};

export const FocusVisible = {
  render: () => (
    <InputGroup className="max-w-[20rem]">
      <InputGroupAddon>
        <PotteryIcon name="search" glyph={Search} />
      </InputGroupAddon>
      <InputGroupInput placeholder={sample({ en: "Search files", ko: "파일 검색" })} aria-label={sample({ en: "Search files", ko: "파일 검색" })} autoFocus />
    </InputGroup>
  ),
};

export const Disabled = {
  args: { disabled: true, placeholder: "0" },
  render: (args: { disabled: boolean; placeholder: string }) => (
    <InputGroup className="max-w-[20rem]">
      <InputGroupInput {...args} aria-label={sample({ en: "Weight", ko: "무게" })} />
      <InputGroupAddon>kg</InputGroupAddon>
    </InputGroup>
  ),
};

/** Inside an invalid Field the whole frame gets the danger border. */
export const Invalid = {
  render: () => (
    <Field invalid className="max-w-[20rem]">
      <FieldLabel>{sample({ en: "Weight", ko: "무게" })}</FieldLabel>
      <InputGroup>
        <InputGroupInput defaultValue="-2" inputMode="decimal" />
        <InputGroupAddon>kg</InputGroupAddon>
      </InputGroup>
      <FieldError match>{sample({ en: "Enter a weight above 0", ko: "0보다 큰 무게를 입력해 주세요" })}</FieldError>
    </Field>
  ),
};
