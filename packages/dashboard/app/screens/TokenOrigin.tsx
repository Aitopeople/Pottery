import type { Edits, ResolvedToken } from "../api.ts";
import { useT } from "../i18n.tsx";
import { modeFields } from "../modeEdit.ts";

type Value = Edits[string] | undefined;

/** Undo returns to the saved project. Restore drops the override and follows the active definition. */
export function TokenOrigin({ token, current, edit, onEdit }: {
  token: ResolvedToken; current: ResolvedToken; edit: Value; onEdit: (value: Value) => void;
}) {
  const { components: m, theme } = useT();
  const rule = current.editor;
  if (!rule || rule.reason) return null;
  const fields = modeFields(token, current, edit);
  const split = rule.scope === "mode";
  const modes = split ? ["light", "dark"] as const : ["light"] as const;
  const linked = (s: string) => /^\{[^}]+\}$/.test(s);
  const changing = modes.some(mode => fields.raw(mode) !== fields.base(mode));
  const raw = fields.raw("light");
  const legacy = rule.kind === "reference" && linked(raw) && !rule.targets?.includes(raw.slice(1, -1));
  return (
    <details className="token-files token-origin">
      <summary>{m.source} · <span>{modes.map(mode => linked(fields.raw(mode)) ? fields.raw(mode).slice(1, -1) : m.fixed).join(" / ")}</span></summary>
      {legacy && <p>{m.legacyHint}</p>}
      {modes.map(mode => (
        <div key={mode}>
          {split && <strong>{theme[mode]}</strong>}
          <code>{m.original} · {fields.base(mode)}</code>
          <code>{m.active} · {fields.raw(mode)}{linked(fields.raw(mode)) && " → " + current[mode]}</code>
          {split && fields.raw(mode) !== fields.base(mode) && (
            <button type="button" className="link" aria-label={theme[mode] + " · " + m.restore}
              onClick={e => {
                e.currentTarget.closest("details")?.querySelector("summary")?.focus();
                onEdit(fields.change(mode, null));
              }}>{m.restore}</button>
          )}
        </div>
      ))}
      {!split && rule.kind === "reference" && linked(raw) && raw === current.ref &&
        <button type="button" className="link" onClick={e => {
          e.currentTarget.closest("details")?.querySelector("summary")?.focus();
          onEdit(current.light);
        }}>{m.pin(current.light)}</button>}
      {!split && (changing || (token.overridden && edit !== null)) &&
        <button type="button" className="link" onClick={e => {
          e.currentTarget.closest("details")?.querySelector("summary")?.focus();
          onEdit(token.overridden ? null : undefined);
        }}>{m.restore}</button>}
    </details>
  );
}
