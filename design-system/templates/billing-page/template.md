# Billing page

What plan are we on, how much of it have we used, and what have we been charged?

## Use when

- A workspace or account pays for the product it is using, and the people who run it check their plan, their usage and their invoices: a SaaS's billing settings, a messaging service's subscription, a CI service's plan.
- Usage is measured against the plan's limits (messages, seats, storage, minutes), and people need to know how much is left and what happens past a limit.
- Payments can fail, trials end and plans are canceled at the end of a period, and the page must say what happens and by when before it happens.
- People change plans themselves, with a confirm that says what changes and when.

## Not for

- A public pricing page that compares plans: no template, just the product's own marketing layout. This page is for a workspace that already pays.
- Checkout, or entering card details: no template, just the payment provider's own screen. Card details are never typed into this page.
- One invoice's line items: `detail-page`.
- Invoices or payments as records to search, filter and export (a finance team's list of customers' invoices): `list-page`.
- Failed payments of many customers to collect: `queue-page`.
- Revenue or spend over time, with trend charts: `dashboard-overview`.
- Usage explored in depth, by day or by key: no template, just the product's own charts. `UsageMeters` here only says where each limit stands.
- Who holds a seat and what they can do: `members-page`. Seats are counted here and bought here; who sits in them is there.

## Frame

Fill the current plan, separate usage and invoices by heading, and outline each plan option once.

Use `PageShell width="lg"` for the plan and invoice history.

- Header: the title and whose subscription it is. No header action and no filters row: every action belongs to the section it changes.
- Then, in this order: the read-only note (only for someone who may not pay), `BillingNotice` (only when something needs doing), the alert of a change that failed (until dismissed), `CurrentPlan`, `PlanOptions` (only once "Change plan" is pressed), `UsageMeters`, `PaymentMethod`, `TaxDetails` (the Korean example), `InvoiceTable`. What needs doing, how things stand, then the record.
- Loading: `BillingLoading`, each section's title over Skeleton in its shape. Load error: `ListError` in place of the sections.
- The invoices load and fail on their own: their card shows skeleton rows or `ListError` while the plan and usage show.
- Below 40rem the invoice list keeps the number, period, amount, status and available download together. Expand More fields for the issue date. Resizing keeps the same page and invoice download target.
- On a free plan there is no `PaymentMethod`, and the invoices' card says what changes on a paid plan instead of showing an empty table.
- The plan-change confirm opens over the page. A payment taken, a plan changed and a cancellation undone say they are done with a toast; a failure stays where it happened (in the notice, in the dialog, or an alert above the plan), because a toast is gone before people can read it.

## Parts

| Part | Required, optional or example | What it shows | Why |
| --- | --- | --- | --- |
| `BillingNotice` | Required | A failed payment (on which card, and what happens by when), a limit passed, a trial ending, a plan canceled at the end of the period; each with the buttons that act on it | What needs doing must not sit under the numbers |
| `CurrentPlan` | Required | The plan's name, its price per period with the tax wording, the next payment (or the trial's or the plan's end), a change set for the next period, and Change plan | It answers the first clause of the question, and it is where people look for a way to another plan |
| `UsageMeters` | Required | One to four measures: a `Meter` with the amounts in numbers and near, at or past the limit in words; under it, how much is left and until when, or what happens now. A measure with no limit is words without a meter | A percentage alone does not say how many are left |
| `InvoiceTable` | Required | Date, number, period, amount, status in words (paid, unpaid, failed, refunded), download; pagination; the empty first period and the free plan in words | It answers the last clause, what was charged |
| `RecordTable` | Required | Aligned invoice rows | Compare payments across periods |
| `ResponsiveRecords` | Required | Cards on narrow screens and a table when space permits | Keep the download with the invoice it belongs to |
| `BillingLoading` | Required | Each section's title over Skeleton in its shape | No "no invoices" or "0 used" before the answer is there |
| `ListError` (shared) | Required | The page could not load; or only the invoices could not, in their card | When only part fails, the rest still shows |
| `PaymentMethod` | Optional | The card by brand, last four digits and expiry, or how a contract is paid; Change payment method, which leads to the provider's screen | A contract paid against invoices has no card to show. Drop it then |
| `PlanOptions` | Optional | Two to four plan cards: name, price, who it is for, what it includes; the current one marked; Choose, then a confirm that says what changes and when | Drop it when there is one plan, or when a plan changes through sales |
| `TaxDetails` | Example | Tax invoice details (business number, company, the address that receives them), read only, with Edit; in the Korean example only | Shows how a regional part plugs in: from `f.text({ en: [], ko: [...] })` |

## Context

| Context | content.ts | Example here | Required |
| --- | --- | --- | --- |
| The plan now: its name, price, how often it is paid, and the next payment | `plan` | Growth, ₩99,000 a month, paid on the 20th | Yes |
| The currency, and how tax is written beside a price | `currency` | KRW, VAT included | Yes |
| What is measured against the plan, each limit, when it resets, and what happens past it | `usage` | Messages sent, 10,000 a period (past it, ₩9 each); 12 seats; 50 GB of storage | Yes |
| The invoices: their columns and statuses | `invoices` | Date, number, period, amount; paid, unpaid, failed, refunded | Yes |
| How the plan is paid | `paymentMethod` | A corporate card | No |
| The plans to change to, and when a change applies | `plans` | Basic, Growth, Scale; up applies now, down when the period ends | No |
| The product's conditions: a trial, a cancellation, an unpaid invoice | `notices` | A 14-day trial, canceling at the end of the period, 7 days to pay a failed invoice | No |
| What the person looking can do | `can` | Only the owner changes the plan and pays | No |

## Composition

- **Adapt `content.ts`, not the parts.** The plan, the currency, the measures and what happens past each limit, the invoices, the payment method, the plans and their rules, the conditions and who may act are all there; the page writes its own sentences from them through `parts/words.ts`. `contentIn(f)` writes it in the reader's language; a product with one language can write plain strings.
- **The currency is never the example's.** Every amount is written with `f.money(amount, content.currency.code)`, and the tax wording is `content.currency.tax`. A brief that does not say them is asked, or the page marks them as assumptions.
- **What needs doing comes first, in words, with a date.** A failed payment says on which card it failed and what happens by when (`notices.pastDue`); a trial, how many days are left and what follows; a cancellation, until when the plan can be used and the way to keep it. Never only a red badge in a table.
- **A limit is numbers and a sentence.** The meter shows the amount used and the limit; near the limit the page says how many are left and until when; past it, what is happening now (billed per unit or blocked), from the measure's own `overNote`. The meter's colour always comes with words.
- **Card details are the provider's.** Change payment method calls `onUpdatePaymentMethod` and the product opens its payment provider's screen. This page only shows a summary, and has no field for a card.
- **Every change says what changes and when before it happens.** A plan change opens a confirm with the new price and when it starts (now, or when the period ends, as `plans.upgrade` and `plans.downgrade` say). A failure stays in the dialog and the plan stays as it was.
- **A service that could not be reached changes nothing.** A retry that rejects keeps the invoice failed and says nothing was charged; a plan change or resume that rejects keeps the plan.
- **Someone who may not pay sees everything and changes nothing.** No buttons that would act on money; the page says whom to ask (`can.ask`). Downloading an invoice is reading, so it stays.
- **Regional parts plug in.** Tax invoice details are the Korean example's (`content.taxDetails` is `f.text({ en: [], ko: [...] })`). What a tax invoice must say is the product's and the law's.
- **The page never fetches.** It calls the services it is given (`retryPayment`, `changePlan`, `resumePlan`, `onUpdatePaymentMethod`) and shows what they answer; after each change your loader fetches again. The page's own store of changed values stands in for that in the template.
- **Parts shared with `list-page` are imported by path, not copied.** `ListError` comes from `../shared/parts`.

## States

| State | Story |
| --- | --- |
| Default: a paid plan, ordinary use, invoices paid | `Default` |
| Free plan: what changes on a paid plan, in place of the payment method and the invoices | `FreePlan` |
| In a trial: days left and what happens after | `Trial` |
| Near a limit (80% or more): how much is left and until when (flow) | `NearLimit` |
| Over a limit: what is happening now, billed or blocked (flow) | `OverLimit` |
| A measure with no limit | `Unlimited` |
| A payment failed: the notice, the failed row, Retry payment and Change payment method (flow) | `PaymentFailed` |
| Paying again, the service not answering (flow) | `PaymentRetrying` |
| Paying again failed again: nothing charged (flow) | `PaymentRetryFailed` |
| Paid again: the notice goes, the row says Paid, a toast (flow) | `PaymentRecovered` |
| Canceled at the end of the period: until when, and Keep | `Canceling` |
| The first period: no invoice yet | `NoInvoices` |
| Many invoices: pagination | `ManyInvoices` |
| Preparing a receipt | `DownloadPending` |
| Download error on the affected invoice | `DownloadFailed` |
| Retry the same receipt | `DownloadRetried` |
| Only the invoices loading | `InvoicesLoading` |
| Only the invoices failed: the rest shows | `InvoicesError` |
| Loading: each section's title over Skeleton | `Loading` |
| Error: what failed and Try again | `LoadError` |
| Read-only: the amounts, no buttons, and whom to ask | `ReadOnly` |
| Long text: a contract's plan name, a ten-digit amount | `LongText` |
| Changing the plan: the confirm says what changes and when, then a toast (flow) | `ChangePlan` |
| A plan change failed: the plan stays (flow) | `ChangePlanFailed` |
