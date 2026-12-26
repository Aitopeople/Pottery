# Looks

A look is a stack of catalog layers in one `<EffectCanvas>`, bottom to top: generator, warp, color mapping, shape or mask, finish, interaction (I3). Open this once the page's direction is chosen (`pottery-direction` D7): it shows how layers combine to make a picture you already have, not which picture to have. [catalog.md](catalog.md) has every prop, range and binding.

How to read the tables:

- **Layers** are effect names, bottom to top. Props in brackets are the ones the look depends on; everything else starts at its default.
- **Tier**, **Passes** and **Cost** are what the compiler plans for the stack as written. Cost counts toward the canvas's 6 (I4). A hidden shape layer that a material reads still counts.
- **Budget** is `ok`, or says which budget the stack breaks as written (I4).
- **Move it with** names the bindings and built-in pointer responses that suit the look. Bind one or two, not all.

A test compiles every row (`design-system/test/immersive-skill.test.ts`), so a name, a prop or a number that stops being true fails there.

## Looks

| Look | Layers, bottom to top | Tier | Passes | Cost | Budget | Move it with |
| --- | --- | --- | --- | --- | --- | --- |
| Mesh blobs | `mesh-gradient`, `grain` | T1 | 1 | 2 | ok | `swirl` to `pointer` or `scroll`; `distortion` to `intro` |
| Aurora curtain | `aurora`, `grain`, `vignette` | T1 | 1 | 2 | ok | `reach` lifts the hems under a fine pointer with no binding; `height` to `intro`; `amplitude` to `pointer` or `scroll` |
| Aurora in depth | `aurora-volume`, `grain` | T2 | 2 | 4 | ok | `height` to `intro`; `folds` to `pointer` or `scroll` |
| Moving paths | `light-trails` | T1 | 1 | 1 | ok | Set `speed={0}` and bind `progress` to `scroll` for travel controlled by the reader |
| Soft edge | `dot-field` (`size={0.16} speed={0} push={0}`), `progressive-blur` | T2 | 2 | 4 | ok | Check the edges of the dots and restore `radius={0}`. Keep text in HTML |
| Split channels | `line-waves` (`speed={0} pull={0} width={1.5} glow={0.2}`), `chromatic` (`mode="directional" angle={90}`) | T1 | 2 | 2 | ok | Split across the lines and compare with `amount={0}`. Use a sharp edge for this check |
| Spotlight hero | `mesh-gradient`, `cursor-light` (`idle={0.7}`), `grain` | T1 | 1 | 3 | ok | The light follows a fine pointer with no binding; `idle` keeps it lit at `position` on touch; `strength` to `scroll` or `intro` |
| Flowing ink | `flow-field` (`levels={2}`), `gradient-map`, `grain` | T2 | 2 | 4 | ok | `warp` to `scroll`, `intro` or `pointer` |
| Silk and chrome | `silk`, `bloom`, `tone` (`tonemap="aces"`) | T2 | 2 | 4 | ok | `light` to `pointer`; `sheen` to `intro` or `scroll` |
| Volumetric light | `plasma-volume`, `bloom` | T2 | 3 | 6 | over: two T2 layers (`plasma-volume`, `bloom`) | `twist` to `pointer` or `scroll`; `density` to `scroll` or `intro` |
| Metaballs | `metaballs`, `gradient-map` | T1 | 1 | 1 | ok | The pointer is one more ball with no binding (`reach`); `size` to `intro`; `gooeyness` to `scroll` |
| Liquid metal logo | `svg-mask` (`id="logo" visible={false}`), `liquid-metal` (`shape="logo" mask="logo"`), `tone` | T2 | 2 | 4 | ok | `distortion` to `pointer`, `scroll` or `intro` |
| Retro dither | `flow-field` (`levels={1}`), `dither` (`matrix="4"`) | T2 | 2 | 2 | ok | `warp` to `scroll` or `intro`; give `dither` two color tokens |
| Halftone print | `mesh-gradient`, `halftone`, `paper-texture` (`blend="multiply"`) | T1 | 1 | 2 | ok | `size` (halftone) to `scroll` or `intro` |
| Two-ink print | `overprint` | T1 | 1 | 1 | ok | `second` and `slip` to `scroll`: the second plate prints, then settles into place |
| Starfield warp | `starfield`, `chromatic` | T1 | 2 | 2 | ok | `warp` (starfield) and `amount` (chromatic) to `scroll-velocity`; `density` to `intro` |
| Behind glass | `mesh-gradient`, `fluted-glass` | T2 | 2 | 4 | ok | `refraction` to `scroll`, `intro` or `pointer` |
| Neon sign | `text-mask` (`id="title" visible={false}`), `neon` (`shape="title"`), `bloom` | T2 | 2 | 5 | ok | `intensity` (neon or bloom) to `intro` or `scroll` |
| Line bundle | `line-waves`, `bloom` | T2 | 2 | 4 | ok | `spread` to `intro`; `amplitude` to `scroll` or `pointer`. Without `bloom` it is T1, 1 pass, cost 1 |
| Scroll reveal hero | `mesh-gradient`, `ripple`, `reveal` | T1 | 1 | 3 | ok | `open` (reveal) and `reach` (ripple) to `scroll`; any generator can take `mesh-gradient`'s place |

For a brief highlight on a control, place `<EdgeGlint />` as a direct child of the positioned control. Keep the focus indicator on the control itself.

## Looks the catalog does not make yet

These need a block the catalog lacks. Offer the closest stack, or write the missing block as a custom effect ([custom effects](custom-effects.md)); or use an outside library that does it better (I6).

| Look | Missing | Closest with the catalog |
| --- | --- | --- |
| 3D wave gradient | A warp that lays the field on a plane in perspective, and shading from the field's slope. The standard chunk `coord.perspective` exists; no catalog layer uses it | `flow-field`, `halftone` |
| Fluid ink cursor | A fluid simulation (tier T3, planned for a later phase) | `flow-field`, `pointer-stir` |
| 3D glass refraction | A ray-marched glass material (tier T3, planned for a later phase) | `mesh-gradient`, `fluted-glass` |
