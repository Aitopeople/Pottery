# Members page

Who is in this workspace, and what can each of them do?

Below 40rem the members list uses cards in the same field order. Role changes, contact disclosure and removal keep the same permissions as the table.

## Use when

- A workspace, team or organisation has people with roles, and someone manages who is in it: a team's members, a clinic's staff, a shop's operations team, an agency's clients' users.
- People are invited by email (several at a time), and an invitation waits until it is accepted or expires.
- A rule keeps the place runnable: at least one person must hold the role that manages it (an owner, an admin, a director).
- Seats are counted against a plan, and a full plan must say so before an invitation fails.

## Not for

- Customers or shop members as records to search and act on: `list-page`. In English both are "members"; if there are no roles to change, no invitations and no last-admin rule, it is a list.
- One person's profile, activity and state: `detail-page`.
- Editing my own profile or account: `settings-page`.
- Creating or editing a role, permission by permission: `form-page`. The roles tab here only reads.
- Access requests waiting to be approved or declined: `queue-page`.
- A staff directory or org chart with no roles to manage: no template, just an Item list.
- Plans, seats to buy and invoices: `billing-page`. `SeatUsage` here only says how many are taken and leads there.

## Frame

Keep the header and selected edge more distinct than the repeated row separators.

`PageShell` with the default width. Change it when the page's content asks for another layout.

- Header: the title, the place's name under it, and at its end "Invite", the page's one action. A person who may not invite has no button; the page says whom to ask instead.
- No filters row: search and the role filter belong to the members tab, not to the page.
- Then, in this order: the read-only notice (only for someone who may not manage), `SeatUsage` (when seats are counted), the alert of a change that failed (until dismissed), then a tab each for the members, the invitations waiting and the roles (with `RoleTable`), each with its count.
- In the members tab: `ListToolbar` (once the people do not fit one page, or a search is on), then exactly one of `ListError`, `ListEmpty` or `MemberTable`, then pagination (only with more than one page).
- In the invitations tab: exactly one of `ListError`, `ListEmpty` or `PendingInvites`.
- `InviteDialog` and `RemoveMember` open over the page. A role change, a resend and a revoke say they are done with a toast; a failure is an alert above the tabs, because a toast is gone before people can read it.
- The tab, page, search and role filter live in the URL (`useTableQuery` from `@/lib/table-query`, `sync: "url"`). In an app with a client-side router pass it as `router`, or a link to `?q=kim` changes the address and not the list.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `MemberTable` | Required | A row per person: picture, name and email, "You" on the viewer's own row, then the role, the content's fields and the row's action | It answers the first half of the question, who is here. The person column is a pattern; what a product adds goes in `fields` |
| `RoleControl` | Required | The role, changed in the row with a Select. When it cannot change, plain text with the reason under it | Changing a role is the most frequent thing done here, and the last-admin rule bites here |
| `InviteDialog` | Required | Several addresses at once (`MultiValueInput`), one role, the seats left, then what happened to each address | Invitations go out several at a time, and some not going through (already here, already invited, no seat) is the usual case |
| `PendingInvites` | Required | Invitations waiting: address, role, who sent it, when, until when; an expired one marked in words; Resend and Revoke | It answers "I invited them, why aren't they here?" with the fix in the row |
| `RemoveMember` | Required | An AlertDialog before someone is removed. For the last of the guarded role, why it cannot be done and what to do first, with nothing to confirm | Removing takes access away at once, and a place with no one to run it is locked |
| `ListEmpty` (shared) | Required | Only the viewer here; no one matches the search; no invitations waiting | An empty table says nothing; each empty says what to do next |
| `ListError` (shared) | Required | What failed and Try again, in the tab's place | A blank tab looks like "no one is here" |
| `ListToolbar` (shared) | Optional | Search by name, email and searchable fields; a role filter | Ten people fit on one screen without it; it shows once they do not |
| `RoleTable` | Optional | Each role in one line, then a permission per row and a role per column, "Can" and "Can't" in words beside a mark | People ask what a role lets someone do before they give it. Drop it when there are two roles a sentence explains |
| `SeatUsage` | Optional | Seats taken of the plan's limit (`Meter`), near and at the limit in words, and the way to add seats | A full plan says so before an invitation fails. Drop it when seats are not counted |
| `MemberContact` | Example | A phone number column behind `MaskedValue`, in the Korean example only | Shows how a regional part plugs in: from `f.text({ en: [], ko: [...] })`, with the full number from the product's own `revealContact` |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| What the people and the place they belong to are called | `entity` | Members of an academy's workspace: "8 members", "구성원 8명", "Maple Hill Academy" | Yes |
| The roles, and in one line what each can do | `roles` | Director, instructor, front desk | Yes |
| The role that must always keep at least one person | `guard` | There is always a director | Yes |
| What the person looking can do: invite, change roles, remove | `can` | The director everything; the others only look | No |
| More columns to show for each person | `fields` | What they teach, when they were last active | No |
| The permissions to list in the roles table | `permissions` | Class schedule, attendance and grades, tuition, messages to parents, members | No |
| What an invitation asks for, and when it expires | `invite` | An email and a role; expires after 7 days | No |
| The plan's seat limit | `seats` | 12 seats, 10 taken | No |

## Composition

- **Adapt `content.ts`, not the parts.** The people, the place, the roles, the guarded role, the viewer's rights, the extra columns, the permissions and the seats are all there; the page writes its own sentences ("Invite members", "Remove Jimin Lee from Maple Hill Academy?") from them through `parts/words.ts`. A role or rule the brief does not name is asked about or marked as an assumption, never kept from the example. `contentIn(f)` writes it in the reader's language; a product with one language can write plain strings.
- **The guard is worked out from the rows.** The page finds the last member of `guard.role` and does not offer what would leave the place with none: their role is text with the reason under it, and Remove (or Leave, on the viewer's own row) opens a dialog that says why not and what to do first. The service may still refuse; the page is there so people learn the rule before they ask.
- **A change applies in the row and says what happened there.** No Save button: a role changes when it is picked, and the toast names the person and the new role. A failure puts the role back and says so in an alert that stays until dismissed.
- **Invitations report per address.** The dialog lists every address with what happened to it (sent, already here, already invited, no seat, failed with the service's reason) and offers to edit the ones worth another try. Only when every address went through does it close with a toast. Never one success or one failure for a batch.
- **A service that could not be reached keeps what was typed.** A rejected promise means nothing was sent: the dialog says so and the addresses stay. A refusal the service decided is a resolved value, listed per address.
- **No disabled buttons without a reason.** Invite opens even when the seats are full, and the dialog says no seat is left and what to do. A button that could not work for this person is not there at all, and the page says whom to ask.
- **Expired invitations stay in the list until someone acts.** Marked "Expired" in words, with Resend in the row; they hold no seat. Revoking takes an invitation back without asking first, since inviting the address again undoes it.
- **Search and the role filter earn their place.** They show once the people do not fit one page; a team of ten reads its list at a glance.
- **Regional parts plug in.** The phone column is the Korean example's (`content.contacts` is `f.text({ en: [], ko: [...] })`), shown behind `MaskedValue`. Rows carry only the masked number, masked on the server. Show calls the product's own `revealContact(memberId)`: the server must check permission, may log the view, and returns the full value, or `null` to refuse. Without it contacts stay masked. Personal data and its rules are the product's.
- **The page never fetches.** It keeps the tab, page, search and filter in `useTableQuery`, calls the five services it is given (`invite`, `changeRole`, `removeMember`, `resendInvite`, `revokeInvite`), and `revealContact` when there are contacts, and shows what they answer; after each change your loader fetches again. The page's own store of changed rows stands in for that in the template.
- **Parts shared with `list-page` are imported by path, not copied.** `ListEmpty`, `ListError` and `ListToolbar` come from `../shared/parts`.

## States

| State | Story |
| --- | --- |
| Default: people with mixed roles, the viewer's own row marked | `Default` |
| Only the viewer here: why inviting helps, in place of the table | `OnlyYou` |
| Loading: tabs without counts, real headers over skeleton rows | `Loading` |
| Error: what failed and Try again, in the tab's place | `LoadError` |
| Read-only: no Invite, no role changes, no row actions, and whom to ask | `ReadOnly` |
| Long text: a name and an email of extreme length | `LongText` |
| Many people: search, the role filter and pagination | `ManyMembers` |
| Empty, no results: no one matches the search | `NoSearchResults` |
| Invitations waiting, one of them expired (flow) | `PendingInvites` |
| No invitations waiting (flow) | `InvitesEmpty` |
| Addresses that are not email addresses (flow) | `InviteInvalid` |
| Invitations partly sent: per address sent, already a member, already invited, no seat (flow) | `InvitePartial` |
| Invitations on their way, the service not answering (flow) | `InviteSending` |
| Invitations failed, the service not reached: nothing sent, the addresses kept (flow) | `InviteFailed` |
| Invitations sent: a toast, and one more waiting (flow) | `InviteSent` |
| Every seat taken: Invite opens and says what to do (flow) | `SeatLimit` |
| An expired invitation sent again (flow) | `ResendInvite` |
| An invitation revoked (flow) | `RevokeInvite` |
| A role changed: a toast says what changed (flow) | `ChangeRole` |
| A role change failed: the role goes back, and the page says so (flow) | `ChangeRoleFailed` |
| The last of the guarded role: role locked, leaving blocked with why and what to do first (flow) | `LastAdminBlocked` |
| Removing someone asks first (flow) | `RemoveConfirm` |
| Someone removed: a toast, and they leave the list (flow) | `RemoveDone` |
| The roles tab: what each role can do (flow) | `Roles` |
