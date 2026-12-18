// Browser module inside the preview iframe. Only scalar values from an effect's
// declared schema can be changed. The parent never receives the layer tree.
const tokenName = /^--color-[a-zA-Z0-9_-]+$/;
const bound = (value) => value && typeof value === "object" && typeof value.bind === "string";
const protectedProp = (key) => ["__proto__", "prototype", "constructor"].includes(key);

function describe(node, slot) {
  const { name, props = {}, tier } = node.effect;
  // Test fields provide an invariant input for the layer being demonstrated.
  if (name.startsWith("study-") || name.includes("-story-")) return;
  const key = JSON.stringify([slot, node.id, name]);
  const fields = [];
  const bindings = [];
  for (const [prop, spec] of Object.entries(props)) {
    if (protectedProp(prop)) continue;
    const value = node.props[prop] ?? spec.default;
    if (bound(value)) {
      bindings.push({ prop, source: value.bind });
      continue;
    }
    const add = (kind, initial, extra = {}, index) => {
      fields.push({ key: JSON.stringify([key, prop, index]), prop, kind, initial, index, when: spec.showWhen, ...extra });
    };
    if (spec.type === "enum" && spec.options.includes(value)) add("enum", value, { options: [...spec.options] });
    if (spec.type === "boolean" && typeof value === "boolean") add("boolean", value);
    if (spec.type === "color" && tokenName.test(value)) add("color", value);
    if ((spec.type === "colors" || spec.type === "ramp") && Array.isArray(value)) {
      value.forEach((v, index) => {
        const color = spec.type === "ramp" ? v.color : v;
        if (tokenName.test(color)) add("color", color, spec.type === "ramp" ? { at: v.at } : {}, index);
      });
    }
    if (["number", "int", "vec2"].includes(spec.type) && spec.range?.every(Number.isFinite)) {
      const [min, max] = spec.range;
      const step = spec.type === "int" ? 1 : spec.step ?? Math.min(0.01, (max - min) / 100);
      if (!(min < max && step > 0)) continue;
      if (spec.type === "vec2" && Array.isArray(value)) {
        value.forEach((v, i) => { if (Number.isFinite(v)) add("number", v, { min, max, step }, i); });
      } else if (Number.isFinite(value)) add("number", value, { min, max, step });
    }
  }
  if (fields.length || bindings.length) return { key, name, slot, layer: node.id, tier, fields, bindings };
}

function accepted(field, value, tokens) {
  if (field.kind === "boolean") return typeof value === "boolean";
  if (field.kind === "enum") return field.options.includes(value);
  if (field.kind === "color") return typeof value === "string" && tokens.includes(value);
  if (field.kind !== "number" || !Number.isFinite(value) || value < field.min || value > field.max) return false;
  const steps = (value - field.min) / field.step;
  return Math.abs(steps - Math.round(steps)) < 1e-6;
}

function edited(node, layer, draft, tokens) {
  let props;
  for (const field of layer?.fields ?? []) {
    const value = draft.get(field.key);
    if (value === undefined || value === field.initial || !accepted(field, value, tokens)) continue;
    props ??= { ...node.props };
    const { prop, index } = field;
    if (index === undefined) props[prop] = value;
    else {
      const spec = node.effect.props[prop];
      const list = [...(props[prop] ?? spec.default)];
      list[index] = spec.type === "ramp" ? { ...list[index], color: value } : value;
      props[prop] = list;
    }
  }
  return props ? { ...node, props } : node;
}

/** Keep the authored tree as the baseline across edits, story rerenders and resets. */
export function setupEffectEditor(win, post, story) {
  const sources = new Map();
  let tokens = [];
  let draft = new Map();
  let queued = false;
  let revision = 0;
  let lastStats = "";
  let timer;
  let next;

  function stats() {
    const summary = (win.__POTTERY_EFFECTS__?.canvases ?? []).map((c) => ({
      id: c.id, tier: c.tier, passes: c.passes, scale: Math.round(c.renderScale * 100),
      state: c.state, idle: c.idle, reason: c.reason,
    }));
    const key = JSON.stringify(summary);
    if (key === lastStats) return;
    lastStats = key;
    post({ type: "pottery:effect-stats", id: story(), summary });
  }

  function sample() {
    if (!sources.size || timer !== undefined) return;
    timer = win.setTimeout(() => { timer = undefined; stats(); }, 180);
  }

  function refresh() {
    for (const source of sources.values()) {
      let dirty = false;
      function visit(node) {
        const copy = edited(node, source.fields.get(node), draft, tokens);
        dirty ||= copy !== node;
        return node.children ? { ...copy, children: node.children.map(visit) } : copy;
      }
      const tree = source.nodes.map(visit);
      if (dirty || source.applied) source.apply(dirty ? tree : source.nodes);
      source.applied = dirty;
    }
    sample();
  }

  // React may detach and attach sources during the same commit. Publish one snapshot
  // in DOM order so matching primary and secondary frames get the same edit keys.
  function schedule() {
    if (queued) return;
    queued = true;
    const generation = revision;
    queueMicrotask(() => {
      queued = false;
      if (generation !== revision) return schedule();
      const layers = [];
      // Both a host and its inner WebGL canvas have the same data-slot. Count registered
      // hosts only. An unavailable canvas must not change the edit keys of later ones.
      const hosts = Array.from(win.document.querySelectorAll('[data-slot="effect-canvas"]')).filter(host => sources.has(host));
      hosts.forEach((host, slot) => {
        const source = sources.get(host);
        if (!source) return;
        source.fields.clear();
        function visit(node) {
          const layer = describe(node, slot);
          if (layer) {
            source.fields.set(node, layer);
            layers.push({ ...layer, canvas: host.dataset.effectId });
          }
          node.children?.forEach(visit);
        }
        source.nodes.forEach(visit);
      });
      const colors = layers.flatMap(({ fields }) => fields.filter(f => f.kind === "color").map(f => f.initial));
      tokens = [];
      if (colors.length) {
        const names = Array.from(win.getComputedStyle(win.document.documentElement)).filter(name => tokenName.test(name));
        tokens = [...new Set([...colors, ...names.sort()])];
        // Preserve light-dark() and the canvas's local scheme, including in a dark
        // preview inside a light editor. Read on mount/theme changes, never per draw.
        const swatches = new Map();
        for (const layer of layers) {
          if (!layer.fields.some(f => f.kind === "color")) continue;
          if (!swatches.has(layer.slot)) {
            const css = win.getComputedStyle(hosts[layer.slot]);
            const palette = {};
            for (const token of tokens) {
              const color = css.getPropertyValue(token).trim();
              if (color && win.CSS.supports("color", color)) palette[token] = { color, scheme: css.colorScheme };
            }
            swatches.set(layer.slot, palette);
          }
          layer.swatches = swatches.get(layer.slot);
        }
      }
      post({ type: "pottery:effect-layers", id: story(), layers, tokens });
      refresh();
      stats();
    });
  }

  win.__POTTERY_EFFECT_EDITOR__ = ({ host, nodes, apply }) => {
    // Entering forced colors or losing a context can stop draws entirely. Watch
    // only this host's state, never the pixels or the whole preview subtree.
    const observer = new win.MutationObserver(sample);
    observer.observe(host, { attributes: true, attributeFilter: ["data-state"] });
    const source = { nodes, apply, fields: new Map(), applied: false, observer };
    sources.set(host, source);
    schedule();
    return () => {
      observer.disconnect();
      if (sources.get(host) === source) sources.delete(host);
      schedule();
    };
  };

  return {
    sample,
    theme() { if (sources.size && tokens.length) schedule(); },
    reset() {
      revision++;
      draft.clear();
      for (const source of sources.values()) source.observer.disconnect();
      sources.clear();
      lastStats = "";
      if (next !== undefined) win.cancelAnimationFrame(next);
      if (timer !== undefined) win.clearTimeout(timer);
      next = timer = undefined;
    },
    tune(values) {
      if (!values || typeof values !== "object" || Array.isArray(values)) return;
      draft = new Map(Object.entries(values));
      if (next === undefined) next = win.requestAnimationFrame(() => { next = undefined; refresh(); });
    },
  };
}
