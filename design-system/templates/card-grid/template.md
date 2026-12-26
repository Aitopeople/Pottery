# Card grid

Which project do I recognize by its cover and want to open or save?

## Use when

- People scan thumbnails to pick one project from a collection.
- They can narrow the collection by name or category and keep a shortlist.

## Not for

- To attach an image to a new record, use `form-page`.
- Compare fields across rows with `list-page`.
- Give one record a full screen with `detail-page`.
- A static showcase needs no template: compose it around the work.

## Frame

Give each independent entry a single outline without a resting shadow.

`PageShell` puts the matching count under the title and the filters above the cards. The grid has one column on phones, two at `md` and three at `lg`. A 16:9 frame keeps adjacent titles aligned while images load. A dialog keeps the gallery mounted during a quick read.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `GalleryCard` | required | Title, category, star and detail action | Opening and saving have separate keyboard targets. |
| `GalleryCover` | required | Artwork, an image or a fallback | A missing thumbnail leaves the actions in place. |
| `Cover` | example | Six local illustrations | The sample works offline. |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| Collection heading | `title` | Project gallery | yes |
| Projects in display order | `items` | Orbit rebrand and five other projects | yes |
| Initial favorites | `favorites` | Moss and Tide | no |

## Composition

- Adapt `content.ts`. `contentIn(f)` writes it in the reader's language; a product with one language can write plain strings.
- Give every item a unique stable ID, a short title, a category and a description. Search covers titles and categories. The count includes only projects that pass all filters.
- Supply decorative, non-interactive React content in `cover`, or an `image` with `src` and `alt`. The sample uses `art` only when neither is present. Remove the sample artwork and its import when replacing it.
- Set `image.darkSrc` when a cover needs an alternate dark image. Both versions share the same description. A failed dark image falls back to `src`.
- Pass `status` and `onRetry` from the loader. The page filters a complete collection in memory. For server paging, move filtering and counting together to the server.
- Favorites stay local until unmount. For persistence, pass `favoriteIds` and `onFavoriteChange(item, pressed)` together and handle failures in the host.
- Escape and the return button restore focus to the detail trigger. Supplying `onOpen(item)` replaces the dialog. The host then owns return navigation and focus.

## States

| State | Story |
| --- | --- |
| Browsing | `Default` |
| First load | `Loading` |
| Empty collection | `EmptyFirstUse` |
| Failed request | `ErrorRetry` |
| Retry succeeds | `Recovered` |
| Search has no matches | `NoResults` |
| Star a project and filter | `Favorites` |
| Inspect a project | `Detail` |
| Missing preview | `MissingCover` |
| Long title | `LongText` |
