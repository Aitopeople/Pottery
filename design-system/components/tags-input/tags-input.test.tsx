import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { TagsInput } from "@/components/ui/tags-input";

const field = () => screen.getByRole("textbox", { name: "Topics" }) as HTMLInputElement;
const remove = (tag: string) => screen.getByRole("button", { name: "Remove " + tag });
const formEntries = () => new FormData(field().form!).getAll("topic");

describe("TagsInput", () => {
  it("does not submit the surrounding form or commit IME text, and matches canonical Korean duplicates", async () => {
    const submit = vi.fn(), change = vi.fn();
    render(<form onSubmit={e => { e.preventDefault(); submit(); }}>
      <TagsInput label="Topics" defaultValue={["봄"]} name="topic" onValueChange={change} />
    </form>);
    const user = userEvent.setup();
    await user.click(field());
    fireEvent.change(field(), { target: { value: "봄".normalize("NFD") } });
    fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(field(), { key: ",", keyCode: 229 });
    expect(field().value).toBe("봄".normalize("NFD"));
    await user.keyboard("{Enter}");
    expect(screen.getByRole("status").textContent).toContain("Already");
    expect(change).not.toHaveBeenCalled();
    await user.keyboard("초여름{Enter}");
    expect(formEntries()).toEqual(["봄", "초여름"]);
    expect(submit).not.toHaveBeenCalled();
  });

  it("preserves text around a selection, trims, skips duplicates and retains excess terms for a retry", async () => {
    const user = userEvent.setup();
    render(<form><TagsInput label="Topics" name="topic" max={2} /></form>);
    await user.type(field(), "first xxx last");
    field().setSelectionRange(6, 9);
    await user.paste("part,second\tsecond\r\nthird,one");
    expect(formEntries()).toEqual(["first part", "second"]);
    expect(field().value).toBe("third, one last");
    expect(screen.getByRole("status").textContent).toContain("Limit of 2");
    await user.click(remove("first part"));
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(formEntries()).toEqual(["second", "third"]);
    expect(field().value).toBe("one last");
    expect(document.activeElement).toBe(field());
    await act(async () => { fireEvent.reset(field().form!); });
    expect(formEntries()).toEqual([]);
    expect(field().value).toBe("");
  });

  it("leaves both committed and draft text intact when a parent cancels reset", async () => {
    const user = userEvent.setup();
    render(<form onReset={event => event.preventDefault()}>
      <TagsInput name="topic" label="Topics" defaultValue={["원래"]} />
      <button type="reset">Reset</button>
    </form>);
    await user.type(field(), "추가,작성중");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(formEntries()).toEqual(["원래", "추가"]);
    expect(field().value).toBe("작성중");
  });

  it("makes Backspace a focus move, then removes to a surviving control or the field", async () => {
    const user = userEvent.setup();
    render(<TagsInput label="Topics" defaultValue={["a", "b", "c"]} />);
    await user.click(field());
    await user.keyboard("{Backspace}");
    expect(document.activeElement).toBe(remove("c"));
    await user.keyboard("{Delete}");
    expect(document.activeElement).toBe(remove("b"));
    await user.click(remove("a"));
    expect(document.activeElement).toBe(remove("b"));
    await user.keyboard("{Backspace}");
    expect(document.activeElement).toBe(field());
  });

  it("submits only committed controlled values, and excludes disabled entries", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const view = (disabled = false) => <form><TagsInput label="Topics" value={["base"]} onValueChange={change} name="topic" disabled={disabled} /></form>;
    const { rerender } = render(view());
    await user.type(field(), "new,");
    expect(change).toHaveBeenCalledWith(["base", "new"]);
    expect(formEntries()).toEqual(["base"]);
    rerender(view(true));
    await user.click(remove("base"));
    expect(formEntries()).toEqual([]);
    expect(change).toHaveBeenCalledTimes(1);
  });
});

describe("TagsInput draft on submit", () => {
  function Form({ onSave, ...props }: Partial<React.ComponentProps<typeof TagsInput>> & { onSave: (sent: unknown[], tags: string[]) => void }) {
    const [tags, setTags] = React.useState(["base"]);
    return (
      <form onSubmit={(event) => { event.preventDefault(); onSave(new FormData(event.currentTarget).getAll("topic"), tags); }}>
        <TagsInput label="Topics" name="topic" value={tags} onValueChange={setTags} {...props} />
        <button type="submit">Save</button>
      </form>
    );
  }
  const save = () => screen.getByRole("button", { name: "Save" });

  it("adds the remaining text before the form's own handler reads the tags", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<Form onSave={onSave} />);
    await user.type(field(), " left over ");
    await user.click(save());
    expect(onSave).toHaveBeenCalledExactlyOnceWith(["base", "left over"], ["base", "left over"]);
    expect(field().value).toBe("");
    expect(document.activeElement).toBe(save());
  });

  it("stops the submit and says why when the text does not fit", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<Form onSave={onSave} max={1} />);
    await user.type(field(), "extra");
    await user.click(save());
    expect(onSave).not.toHaveBeenCalled();
    expect(field().value).toBe("extra");
    expect(field().getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByRole("status").textContent).toContain("Limit of 1");
    expect(document.activeElement).toBe(field());
    await user.clear(field());
    await user.click(save());
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("submits when the text only repeats a tag, and ignores blank or disabled text", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const { rerender } = render(<Form onSave={onSave} />);
    await user.type(field(), "base");
    await user.click(save());
    expect(onSave).toHaveBeenLastCalledWith(["base"], ["base"]);
    await user.type(field(), "  ");
    await user.click(save());
    expect(onSave).toHaveBeenLastCalledWith(["base"], ["base"]);
    await user.type(field(), "late");
    rerender(<Form onSave={onSave} disabled />);
    await user.click(save());
    expect(onSave).toHaveBeenLastCalledWith([], ["base"]);
  });
});

it("uses caller identity for pasted tags without rewriting accepted text", async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<TagsInput label="People" tagKey={tag => tag.toLowerCase()} onValueChange={change} />);
  await user.click(screen.getByRole("textbox"));
  await user.paste("Ana,ana,Ben");
  expect(change).toHaveBeenCalledWith(["Ana", "Ben"]);
});
