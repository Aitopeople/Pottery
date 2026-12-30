# @ptry/design-system

Pottery's default design system provides source you can edit in your product.

- **[Foundations](FOUNDATIONS.md)** cover shared tokens, typography, spacing, layout, interaction and accessibility. See [Surfaces](SURFACES.md) and [Dark mode](DARK-MODE.md) for specific decisions.
- **[Components](components/)** include 102 UI components. The registry also contains three shared modules, `utils`, `motion-base` and `effects`. Each component's `registry-item.json` describes capabilities, verification cases and examples in `meta.contract`. Read its English `spec.md` for usage.
- **[Patterns](../docs/composition.md)** link related decisions to existing capabilities. [Discovery metadata](discovery.json) groups the catalog and supplies bilingual guidance. Choose your own page structure, visual style and feature combinations.

## Use in a product

Follow the [quick start](../README.md#quick-start) to configure the app. In an initialized project, inspect the API and preview the installation.

```sh
pnpm pottery find --kind component "chart legend" --json
pnpm pottery info table --api --json
pnpm pottery add table --with sorting,selection --dry-run --json
```

Use `pottery add table` for markup alone. Add selected features as needed, or request preview stories separately with `--examples`. Review local edits and the dependencies printed by the CLI. See [Table](components/table/spec.md), [Chart](components/chart/spec.md) and [Sparkline](components/sparkline/spec.md) for independent entry points.

## Maintain a design system

Edit token sources and component files. Build with `pottery tokens build` and `pottery registry build` from the design-system directory. Keep discovery links optional. See [maturity and promotion](MATURITY.md), [design review](REVIEW.md) and [contributing](../CONTRIBUTING.md).

[설계 기준](FOUNDATIONS.ko.md) · [컴포넌트 현황](../docs/component-map.ko.md) · [활용 패턴](../docs/composition.ko.md) · [문서 안내](../docs/README.md)
