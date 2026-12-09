# States: <screen or component>

Brief: `.pottery/work/<task>/brief.md` (if there is one)

| State | When it happens | What the person sees and can do | Component | Story export | verify |
| --- | --- | --- | --- | --- | --- |
| Default | <normal data> | <…> | <…> | `Default` | <clean / findings> |
| Empty, first use | <no data yet> | <what this is, and the first action> | Empty | `EmptyFirstUse` | |
| Empty, no results | <filters match nothing> | <what was searched, and how to widen it> | Empty | `NoResults` | |
| Loading | <first load> | <Skeleton the size of the content> | Skeleton | `Loading` | |
| Error, retryable | <request failed> | <what happened, Retry> | Alert | `ErrorRetry` | |
| Error, not allowed | <no permission> | <why, and who can grant it> | Alert | `NoPermission` | |
| Partial | <some items failed> | <which, and what to do> | <…> | `Partial` | |
| Empty tab | <one status tab has nothing while the others do> | <that this tab is empty and why that is fine; the other tabs and their counts still in reach> | Empty | `EmptyTab` | |
| Bulk, some failed | <an action on many items went through for some> | <how many went through, which did not and why; those still selected to try again> | Alert | `BulkPartialFailure` (flow, a stand-in that fails some) | |
| Import, partly done | <an import took some rows and rejected others> | <how many rows went in and how many did not; the rejected rows to download, fix and import again> | ImportDialog | `ImportPartial` (flow, a stand-in that rejects some rows) | |
| One / many | <1 item; 1,000 items> | <…> | <…> | `One`, `Many` | |
| Long text | <40-character name; long Korean without spaces> | <wraps; truncated only with the full text within reach (`pottery-a11y` A13)> | <…> | `LongText` | |
| Big numbers | <1,234,567,890원; 1.23억> | <…> | <…> | `BigNumbers` | |
| Missing data | <no avatar, no phone> | <…> | <…> | `MissingData` | |
| Invalid input | <a required field left empty; a value out of range> | <the error next to its field, and the fix> | Field | `Invalid` (flow) | |
| Confirm | <a destructive or costly action asked for> | <what will happen, in numbers; a way back> | AlertDialog | `Confirm` (flow) | |
| Pending | <the action is running> | <the control busy, the rest still readable> | <…> | `Pending` (flow, a stand-in that never answers) | |
| Action failed | <the action did not go through> | <what happened, and Retry> | Alert | `ActionFailed` (flow, a stand-in that fails) | |
| Success | <after the action> | <what changed, what next> | Toast | `Success` (flow) | |

Not applicable here: <states removed, and why>
