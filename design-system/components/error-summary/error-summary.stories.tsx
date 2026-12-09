import * as React from "react";
import { Button } from "@/components/ui/button";
import { ErrorSummary, type ErrorSummaryError } from "@/components/ui/error-summary";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { sample } from "@/lib/sample";

export default { title: "Forms/Error summary", component: ErrorSummary };

const title = () => sample({ en: "There is a problem", ko: "입력한 내용을 확인해 주세요" });

const fields = () => [
  { id: "product-name", label: sample({ en: "Product name", ko: "상품명" }), message: sample({ en: "Enter a product name", ko: "상품명을 입력해 주세요" }) },
  { id: "product-price", label: sample({ en: "Price", ko: "판매가" }), message: sample({ en: "Enter a price of 100 or more", ko: "판매가를 100원 이상으로 입력해 주세요" }) },
  { id: "product-stock", label: sample({ en: "Stock", ko: "재고 수량" }), message: sample({ en: "Enter how many are in stock, 0 or more", ko: "재고 수량을 0개 이상으로 입력해 주세요" }) },
];

/** A product form whose Save checks every field: the summary above, the same message next to each field. */
function ProductForm({ submitted = false }: { submitted?: boolean }) {
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [submits, setSubmits] = React.useState(submitted ? 1 : 0);
  const list = fields();
  const errors: ErrorSummaryError[] = submits > 0 ? list.filter((f) => !values[f.id]?.trim()).map((f) => ({ id: f.id, message: f.message })) : [];
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setSubmits((n) => n + 1);
      }}
      className="flex max-w-[32rem] flex-col gap-lg"
    >
      <ErrorSummary errors={errors} title={title()} focusKey={submits} />
      {list.map((f) => {
        const error = errors.find((e) => e.id === f.id);
        return (
          <Field key={f.id} invalid={error != null}>
            <FieldLabel>{f.label}</FieldLabel>
            <Input id={f.id} value={values[f.id] ?? ""} onValueChange={(v) => setValues((all) => ({ ...all, [f.id]: v }))} />
            {error && <FieldError match>{error.message}</FieldError>}
          </Field>
        );
      })}
      <Button type="submit" className="self-start">
        {sample({ en: "Save product", ko: "상품 저장" })}
      </Button>
    </form>
  );
}

/** Three fields failed on submit: the summary is above the form and has focus; each message links to its field. */
export const Default = {
  render: () => <ProductForm submitted />,
};

/** One error: the same heading and a list of one, so the summary always reads the same way. */
export const SingleError = {
  render: () => (
    <div className="max-w-[32rem]">
      <ErrorSummary title={title()} errors={[{ id: "product-name", message: sample({ en: "Enter a product name", ko: "상품명을 입력해 주세요" }) }]} />
    </div>
  ),
};

/** Long messages, including a Korean one with no spaces, wrap inside the summary. */
export const LongMessages = {
  render: () => (
    <div className="max-w-[24rem]">
      <ErrorSummary
        title={title()}
        errors={[
          {
            id: "product-description",
            message: sample({
              en: "Enter a description of 20 characters or more, saying what the product is made of and how to look after it",
              ko: "상품설명을소재와관리방법을포함해20자이상으로입력해주세요그래야구매자가상품을이해할수있어요",
            }),
          },
          { id: "product-price", message: sample({ en: "Enter a price of 100 or more", ko: "판매가를 100원 이상으로 입력해 주세요" }) },
        ]}
      />
    </div>
  ),
};

/** Saving an empty form: the summary appears above it and takes focus. */
export const AfterSubmit = {
  render: () => <ProductForm />,
  flow: () => [
    { click: { role: "button", name: sample({ en: "Save product", ko: "상품 저장" }) } },
    { waitFor: { role: "link", name: sample({ en: "Enter a product name", ko: "상품명을 입력해 주세요" }) } },
  ],
};

/** Following a message's link puts focus in its field, with the field's label in view. */
export const FieldFocused = {
  render: () => <ProductForm submitted />,
  flow: () => [{ click: { role: "link", name: sample({ en: "Enter a price of 100 or more", ko: "판매가를 100원 이상으로 입력해 주세요" }) } }],
};
