# Page/screen types in demand across UI template and block libraries (web apps, B2B/admin/SaaS)

Research date: 2026-12-09. GitHub star counts were pulled live from the GitHub REST API on 2026-12-09. npm download counts are "last month" windows (2026-11-08 to 2026-12-07) from api.npmjs.org. Folder listings were pulled from GitHub contents/tree APIs on 2026-12-09.

## Q1. Which page/screen types does each library ship, and how many variants of each?

### Takeaway
Every library ships auth (login/signup) and an app shell/navigation, and nearly every one ships a dashboard and a data table/list. Settings, error pages, and forms/wizards come next. Kanban, calendar, chat/mail, file manager, billing, onboarding, and result pages are differentiators that appear mainly in commercial admin kits and newer AI-era catalogs (Astryx, shadcn admin starters). Libraries that ship the most variants put them in auth (Untitled UI: 45 auth pages), dashboards (Untitled UI 40, arhamkhnz 11+, Astryx 7), tables (Astryx 8, Mantine 7, ADP 6 list types), and sidebars/shells (shadcn 16).

### Cited Findings

**shadcn/ui blocks (official registry, new-york-v4)**
- The official blocks folder holds 27 blocks: `dashboard-01` (1), `sidebar-01`…`sidebar-16` (16), `login-01`…`login-05` (5), `signup-01`…`signup-05` (5) — [GitHub tree apps/v4/registry/new-york-v4/blocks](https://github.com/shadcn-ui/ui/tree/main/apps/v4/registry/new-york-v4/blocks)
- `__blocks__.json` tags these blocks with categories: dashboard 17, sidebar 16, authentication 10, login 5, signup 5 (the sidebar blocks also carry the "dashboard" tag) — [__blocks__.json](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/__blocks__.json)
- The /blocks page shows the tabs Featured, Sidebar, Login, Signup. Featured blocks are dashboard-01 ("A dashboard with sidebar, charts and data table"), sidebar-07 (collapses to icons), sidebar-03 (submenus), login-03, and login-04 — [ui.shadcn.com/blocks](https://ui.shadcn.com/blocks)
- The shadcn registry directory (third-party registries) lists 653 registries — [directory.json](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/directory.json)

**Popular shadcn-based admin starters (de facto "page template" sets)**
- satnaing/shadcn-admin (17,189 stars) has feature folders `apps, auth, chats, dashboard, errors, settings, tasks, users`, and its README says "10+ pages" — [repo src/features](https://github.com/satnaing/shadcn-admin/tree/main/src/features); [README](https://github.com/satnaing/shadcn-admin)
- arhamkhnz/next-shadcn-admin-dashboard ("Studio Admin", 3,375 stars) has page routes for these dashboards: default, CRM, finance, analytics, productivity, ecommerce, academy, logistics, infrastructure, crypto, HR, patient-monitoring (plus 4 legacy v1 variants). App pages: calendar, chat, mail, kanban, tasks, file-manager, invoice, products, users, roles, profile. Auth: login and register, 2 versions each. Errors and status: not-found, unauthorized, coming-soon — [repo tree](https://github.com/arhamkhnz/next-shadcn-admin-dashboard)
- Kiranism/next-shadcn-dashboard-starter (7,357 stars) lists these features: dashboard layout (sidebar/header), analytics overview with cards and charts, data tables with search/filter/sort/pagination, auth and user management, billing and subscriptions with plan management, multi-step and dialog/sheet forms. It positions itself for "SaaS admin dashboards", "Analytics dashboards", and internal tools — [README](https://github.com/Kiranism/next-shadcn-dashboard-starter)

**Ant Design Pro (canonical "template pages" set, from config/routes.ts)**
- User/auth: login, register, register-result, 404 under /user — [routes.ts](https://github.com/ant-design/ant-design-pro/blob/master/config/routes.ts)
- Dashboard (3): analysis, monitor, workplace — [routes.ts](https://github.com/ant-design/ant-design-pro/blob/master/config/routes.ts)
- Form (3): basic-form, step-form, advanced-form — same source
- List (6): search list (articles, projects, applications), table-list, basic-list, card-list — same source
- Profile/detail (2): basic, advanced — same source
- Result (2): success, fail — same source
- Exception (3): 403, 404, 500 — same source
- Account (2): center, settings — same source
- Other: welcome, admin (access-gated sub-page), and a new `/chatbot` route — same source

**Untitled UI React**
- Application UI examples: 120 pages total. Dashboards 40 (two sets of 20), Settings pages 40 (2×20), Informational pages 40 (2×20) — [untitledui.com/react/components](https://www.untitledui.com/react/components)
- Shared page examples: Log in 16, Sign up 21, Verification 3, Forgot password 5, 404 sections 10, Email templates 10 — same source
- Application UI components (37 categories, 291 components). Largest: Modals 46, Drawers 20, Progress steps 18, Content dividers 18, Metrics 16, Paginations 14, Color pickers 13, Tables 12, Alerts 12, Tabs 10, Command menus 9, Notifications 9, Filter bars 8. Smaller: Sidebar navigations 5, File uploaders 5, Messaging 4, Activity feeds 4, Calendars 3, Empty states 3 — same source
- Marketing examples: 105 pages, including Landing 20, Pricing 10, About 10, Blog 10+10, Contact 10, FAQ 10, Team 10, Legal 5, 404 10. Marketing components: 428 in 18 categories (Hero 44, Features 42, Footers 40, Contact 36…) — same source

**Tremor (Blocks, commercial)**
- "300+ blocks". Counted categories on the homepage: KPI Cards 29, Chart Tooltips 21, Chart Compositions 15, Bar Charts 12, Form Layouts 6, Banners 5 — [blocks.tremor.so](https://blocks.tremor.so/)
- Other categories (no counts shown): Area/Line/Donut charts, Bar Lists, Status Monitoring, Spark Charts, File Uploads, Standard Tables, Table Actions, Table Pagination, Page Shells, Filterbar, Empty States, Dialogs, Grid Lists, Badges. The site groups Pricing Sections, Logins, User Management, Onboarding & Feed, and Billing & Usage under its "Marketing" label — same source
- Templates: Dashboard (analytics), Dashboard (planner), Report Pages, SaaS Template, SaaS Marketing Website, One-Pager Website — same source

**Mantine UI (ui.mantine.dev, free)**
- 123 components in the lib folder. Grouped by name: stats/KPI cards ~11 (StatsCard, StatsGrid, StatsGridIcons, StatsGroup, StatsRing, StatsRingCard, StatsSegments, StatsControls, CardWithStats, ProgressCard×2). Navbars/sidebars 9 (NavbarSimple, NavbarNested, NavbarMinimal, DoubleNavbar…). Tables 7 (TableSort, TableSelection, TableScrollArea, TableReviews, UsersTable, UsersRolesTable, DndTable). Auth 6 (AuthenticationForm, AuthenticationImage, AuthenticationTitle, ForgotPassword, ForgotPasswordInput, PasswordStrength). Error pages 5 (NotFoundImage, NotFoundTitle, NothingFoundBackground, ServerError, ServerOverload). Headers 5. Marketing: Hero 6, Features 6, FAQ 4, Footer 4, Contact 3 — [GitHub mantinedev/ui.mantine.dev/lib](https://github.com/mantinedev/ui.mantine.dev/tree/master/lib)

**Meta Astryx (packages/cli/assets/templates/pages)**
- Exactly 58 page templates (verified 2026-12-09) — [GitHub folder](https://github.com/meta/astryx/tree/main/packages/cli/assets/templates/pages)
- Grouped by name prefix (my grouping of the listed folder names):
  - Tables 8: table, table-page, table-filter, table-grouped, table-tree, table-collapsible, table-comparison, table-inbox
  - Dashboards 7: dashboard, dashboard-alert-rail, dashboard-cohort-funnel, dashboard-comparison, dashboard-composition, dashboard-progress, dashboard-scorecard
  - Forms 5: form-two-column, form-wizard, form-wizard-dialog, form-wizard-inline, form-wizard-vertical. Commerce/payment 2: checkout-wizard, payment-form. Contact 1: contact-form
  - Galleries 5: classic-gallery, gallery-hero, mixed-gallery, product-gallery, side-gallery
  - Auth 4: login, login-card, login-split, login-sso
  - Detail 4: detail-page, product-detail, course-detail, work-item-detail
  - Tools/editors 4: editor, canvas-editor, ide, file-explorer
  - Shells 3: shell-nav, shell-side-nav, shell-top-nav
  - Settings 3: settings, settings-sidebar, settings-dialog
  - Docs 3: documentation, documentation-design, documentation-technical
  - Chat/AI 2: ai-chat, ai-chat-landing. Messaging 1: messaging-shell
  - Single templates: kanban-board, incident-console, library, centered-hero, theme-showcase, blank
- Astryx has no dedicated error/404, pricing, onboarding, or calendar page templates in this folder (absence verified from the folder listing above)
- The templates/blocks/components folder has 174 component templates, including a whole Chat* family (ChatComposer, ChatMessageList, ChatToolCalls…), CommandPalette, PowerSearch, SideNav/TopNav/MegaMenu, EmptyState, Stepper, TreeList, FormLayout — [GitHub folder](https://github.com/meta/astryx/tree/main/packages/cli/assets/templates/blocks/components)
- Repo description: "An open source design system that's fully customizable and agent ready", created 2026-01-09, homepage astryx.atmeta.com — [GitHub API meta/astryx](https://github.com/meta/astryx)

**Refine (CRUD framework)**
- Resources define `list`, `create`, `edit`, `show` routes, rendered by `List`, `Create`, `Edit`, `Show` components. Clone is a button, not a page type — [refine docs: general concepts](https://refine.dev/docs/guides-concepts/general-concepts/)
- `AuthPage` types: login, register, forgotPassword, updatePassword (the docs call the last one "Reset Password") — same source

**Design-system pattern catalogs (enterprise)**
- IBM Carbon lists 14 patterns: Common actions, Dialogs, Disabled states, Disclosures, Empty states, Filtering, Forms, Global header, Loading, Login, Notifications, Read-only states, Search, Text toolbar. Status indicators appears in the nav. The overview page lists no page templates — [carbondesignsystem.com/patterns/overview](https://carbondesignsystem.com/patterns/overview/)
- GitHub Primer UI patterns: Data visualization (dashboards/insights), Degraded experiences, Empty states, Feature onboarding, Forms, Loading, Navigation, Notification messaging, Progressive disclosure, Saving (the list may be truncated). Layout uses PageLayout/SplitPageLayout components, not page templates — [primer.style/product/ui-patterns](https://primer.style/product/ui-patterns/)
- Material Design canonical layouts are list-detail, feed, and supporting pane. Its examples say list-detail suits messaging apps and contact managers, and supporting pane suits documents with comments and tool palettes — [Android Developers: canonical layouts](https://developer.android.com/develop/ui/compose/layouts/adaptive/canonical-layouts)

**Commercial admin kits (ThemeForest)**
- Vuexy (#2 bestseller) bundles these apps: Email, Chat, Calendar, Kanban, eCommerce, Academy, Logistics, Invoice, User management, Roles & Permissions, plus auth and profile pages. Kanban is limited in some framework editions — [ThemeSelection Vuexy Vuetify page (via search)](https://themeselection.com/item/vuexy-vuetify-vuejs-admin-template/); [Vuexy Angular demo](https://demos.pixinvent.com/vuexy-angular-admin-template/landing/)

**Vercel templates gallery**
- The admin-dashboard filter shows 3 templates: "Next.js & shadcn/ui Admin Dashboard", "Modernize Next.js Admin Dashboard Template", and Vercel's own "Admin Dashboard" starter. No popularity metrics are displayed — [vercel.com/templates?type=admin-dashboard](https://vercel.com/templates?type=admin-dashboard)

### Inferences
- Across 14 sources (shadcn blocks, 3 shadcn starters, ADP, Untitled UI, Tremor, Mantine UI, Astryx, Refine, Carbon, Primer, Material, Vuexy), the approximate presence count per page type is:
  - **App shell/nav**: 14/14 (shadcn 16 sidebars, Mantine 9 navbars, Astryx 3 shells, UUI 5 sidebar navs, Tremor page shells, Carbon global header)
  - **Auth (login/signup/forgot/verify)**: ~12/14 (missing as a page only in Primer and Material)
  - **Dashboard/overview (KPI + charts)**: ~11/14
  - **Data table/list (with filter/search/pagination)**: ~12/14
  - **Settings/account**: ~8/14 (ADP, UUI 40, Astryx 3, satnaing, Tailwind Plus Settings Screens, Kiranism via billing/org, Vuexy profile, arhamkhnz profile)
  - **Detail/profile/show**: ~8/14 (ADP 2, Astryx 4, Refine show, Tailwind Plus Detail Screens, Material list-detail, arhamkhnz profile, Vuexy profile)
  - **Forms/wizards (create/edit, multi-step)**: ~9/14 (ADP 3, Astryx 5+2, Tremor 6 form layouts, Refine create/edit, Kiranism multi-step, Carbon/Primer forms patterns, UUI progress steps)
  - **Error/exception (404/403/500)**: ~6/14 (ADP 3, UUI 10+10, Mantine 5, satnaing errors, arhamkhnz not-found/unauthorized/coming-soon). Notably absent from Astryx.
  - **Empty states**: pattern-level in Carbon, Primer, Tremor, UUI, Astryx (component)
  - **Chat/inbox/mail**: ~6 (Astryx ai-chat×2 + messaging-shell + table-inbox, satnaing chats, arhamkhnz chat+mail, Vuexy email+chat, ADP chatbot, UUI messaging components)
  - **User/role management**: ~6 (Tremor, Mantine UsersRolesTable, satnaing users, arhamkhnz users+roles, Vuexy, Kiranism)
  - **Kanban/tasks**: ~4 (Astryx, arhamkhnz kanban+tasks, Vuexy, satnaing tasks [table-style])
  - **Calendar**: ~3 as a page (arhamkhnz, Vuexy, UUI calendar components)
  - **Billing/invoice/pricing (in-app)**: ~5 (Tremor billing & usage, Kiranism billing, arhamkhnz invoice, Vuexy invoice, Astryx payment/checkout). Pricing pages are mostly marketing (UUI 10, Tremor pricing sections).
  - **File manager**: ~2 (Astryx file-explorer, arhamkhnz file-manager). Upload components are common (Tremor, UUI 5).
  - **Onboarding**: ~2 (Tremor "Onboarding & Feed", Primer feature onboarding). Rare as a full page template.
  - **Result/success pages**: ~1 (ADP success/fail)
- Variant depth tracks demand: catalogs ship the most variants of auth (UUI 45, shadcn 10), dashboards (UUI 40, arhamkhnz 11+, Astryx 7, ADP 3), tables/lists (Astryx 8, Mantine 7, ADP 6), and shells/sidebars (shadcn 16).
- Newer, AI-era catalogs (Astryx 2026, ADP's new chatbot route, shadcn starters) add AI chat/messaging, editors/IDE, and incident/ops consoles. These look like emerging differentiators rather than table stakes.

### Gaps
- **Tailwind Plus**: the Application UI catalog (including page-example counts) is behind a login wall. WebFetch of tailwindcss.com/plus/ui-blocks and /application-ui returned only the login page. Search confirmed that Page Examples subcategories exist: Home Screens, Detail Screens, Settings Screens ([home-screens](https://tailwindcss.com/plus/ui-blocks/application-ui/page-examples/home-screens), [detail-screens](https://tailwindcss.com/plus/ui-blocks/application-ui/page-examples/detail-screens), [settings-screens](https://tailwindcss.com/plus/ui-blocks/application-ui/page-examples/settings-screens)). Counts not obtained.
- **Flowbite blocks**: flowbite.com/blocks returned HTTP 403, so no category counts.
- **Shopify Polaris patterns**: polaris-react.shopify.com/patterns now 301-redirects to shopify.dev/docs/api/polaris (Polaris web components). The current pattern list was not fetched.
- **shadcn calendar/chart blocks**: the v4 registry `blocks` folder holds only the 27 blocks above. Calendar blocks (calendar-NN) were not found there, and the /blocks page showed no Calendar tab. Whether they moved elsewhere was not verified.
- **React-admin**: docs not fetched. Its CRUD page set (List/Show/Edit/Create) is widely known but not cited here.
- **Material 3**: the m3.material.io canonical-layouts URL returned 404. The Android Developers mirror was used instead.
- ThemeForest product pages for Metronic and Velzon (apps lists) were not fetched (wrong item ID redirect for Velzon).

## Q2. Which are most used? Popularity signals (stars, downloads, sales)

### Takeaway
shadcn dominates by a wide margin: 130k stars and 78.3M monthly CLI downloads. Meta Astryx reached 35.6k stars within 11 months of creation. Among page-template sets, Ant Design Pro (39k stars) and AdminLTE/Tabler (42–46k) are the long-standing star leaders, and satnaing/shadcn-admin (17.2k) is the top shadcn admin template. On ThemeForest, Metronic leads with 120.5K sales, then Vuexy (30.7K) and Fuse (26K); the admin category has 2,807 items.

### Cited Findings
GitHub stars (GitHub REST API, 2026-12-09):
- shadcn-ui/ui 130,298 — [GitHub](https://github.com/shadcn-ui/ui)
- ColorlibHQ/AdminLTE 45,719 — [GitHub](https://github.com/ColorlibHQ/AdminLTE)
- tabler/tabler 42,221 — [GitHub](https://github.com/tabler/tabler)
- ant-design/ant-design-pro 39,019 — [GitHub](https://github.com/ant-design/ant-design-pro)
- refinedev/refine 36,122 (last push 2026-09-10) — [GitHub](https://github.com/refinedev/refine)
- meta/astryx 35,629 (created 2026-01-09) — [GitHub](https://github.com/meta/astryx)
- mantinedev/mantine 32,092; mantinedev/ui.mantine.dev 3,969 — [GitHub](https://github.com/mantinedev/mantine), [GitHub](https://github.com/mantinedev/ui.mantine.dev)
- marmelab/react-admin 27,020 — [GitHub](https://github.com/marmelab/react-admin)
- satnaing/shadcn-admin 17,189 — [GitHub](https://github.com/satnaing/shadcn-admin)
- tremorlabs/tremor-npm 16,463 (last push 2025-01-13); tremorlabs/tremor (Raw/copy-paste) 3,779 (last push 2025-10-10) — [GitHub](https://github.com/tremorlabs/tremor-npm), [GitHub](https://github.com/tremorlabs/tremor)
- material-components/material-web 11,522 — [GitHub](https://github.com/material-components/material-web)
- carbon-design-system/carbon 9,682 — [GitHub](https://github.com/carbon-design-system/carbon)
- themesberg/flowbite 9,411; themesberg/flowbite-admin-dashboard 2,898 (last push 2025-03-20) — [GitHub](https://github.com/themesberg/flowbite)
- vercel/nextjs-subscription-payments 7,698 — [GitHub](https://github.com/vercel/nextjs-subscription-payments)
- Kiranism/next-shadcn-dashboard-starter 7,357 — [GitHub](https://github.com/Kiranism/next-shadcn-dashboard-starter)
- coreui/coreui-free-react-admin-template 4,975 — [GitHub](https://github.com/coreui/coreui-free-react-admin-template)
- primer/react 3,951 — [GitHub](https://github.com/primer/react)
- arhamkhnz/next-shadcn-admin-dashboard 3,375 — [GitHub](https://github.com/arhamkhnz/next-shadcn-admin-dashboard)
- creativetimofficial/material-dashboard-react 3,024 (last push 2024-08) — [GitHub](https://github.com/creativetimofficial/material-dashboard-react)
- horizon-ui/horizon-ui-chakra 2,915; minimal-ui-kit/material-kit-react 2,788; untitleduico/react 2,040; TailAdmin/free-react-tailwind-admin-dashboard 1,318 — GitHub API

npm downloads, last month (2026-11-08 → 2026-12-07) — [npm downloads API](https://api.npmjs.org/downloads/point/last-month/shadcn):
- shadcn (CLI, a proxy for block/component installs) 78,342,082
- antd 22,638,193; @ant-design/pro-layout 1,338,804; @ant-design/pro-components 824,042
- @mantine/core 16,203,562
- flowbite 3,452,557; flowbite-react 857,932
- @untitledui/icons 2,358,500
- @tremor/react 2,299,486
- @refinedev/core 2,012,100
- @shopify/polaris 1,948,005
- ra-core 1,414,630; react-admin 957,742
- @carbon/react 762,171
- @primer/react 368,196
- `astryx` 559 (likely not the real CLI package name; `@astryx/cli` returned "not found")

Marketplace sales (ThemeForest, Admin Templates, sorted by sales, fetched 2026-12-09) — [themeforest.net admin-templates?sort=sales](https://themeforest.net/category/site-templates/admin-templates?sort=sales):
- 2,807 items in the category
- Top 10: Metronic 120.5K sales ($49), Vuexy 30.7K ($39), Fuse Angular 26K ($32), Velzon 14.5K ($25), Limitless 13.9K ($28), Materialize 12.7K ($39), Pages 11.4K ($35), Fuse React 11.4K ($29), Porto Admin 9.9K ($12), Isomorphic (React) 8.4K ($24)
- Next 10: Angulr 7.8K, Cork 7.5K, Cuba 7K ("9 workable apps"), UBold 6.5K, Elite Admin 5.8K, OneUI 5.6K, Neon 5.2K, Webarch 4.9K, Skote 4.7K, Frest 4.3K
- Listing cards don't enumerate page types. Metronic advertises "100+ app demos"

### Inferences
- Demand is concentrated in two tiers. The first is the shadcn ecosystem: 78M/month CLI downloads, 653 third-party registries, and three top admin starters totaling ~28k stars. The second is enterprise admin frameworks: Ant Design Pro (39k stars, 1.3M/month pro-layout), Refine (2.0M/month), and react-admin (1.4M/month ra-core).
- The best-selling paid kits (Metronic, Vuexy) sell breadth: many dashboard variants plus "apps" (email, chat, calendar, kanban, invoice, roles). Buyers seem to pay for app-page breadth beyond the CRUD basics.
- Tremor's GitHub activity has stalled (last pushes in 2025), but @tremor/react still pulls 2.3M/month, so dashboard/KPI/chart blocks remain in steady demand.
- Astryx's fast star growth (35.6k in under a year) makes its 58-page set a strong signal of what a "complete agent-ready page catalog" looks like in 2026.

### Gaps
- No public per-block install counts for the shadcn registry (e.g., dashboard-01 vs. login-03) were found. The shadcn CLI npm downloads are aggregate only.
- No "popular" sort or download counts were found for Untitled UI, Tailwind Plus, Tremor Blocks, or Flowbite blocks.
- Vercel's template gallery shows no popularity metrics.
- ThemeForest sales are lifetime cumulative, not a recent rate. Per-app usage within kits is not published.

## Q3. Table stakes vs. differentiators

### Takeaway
Table stakes: app shell/sidebar, login/signup/forgot-password, dashboard (KPI cards + charts + table), data table/list with filters, record detail/profile, create/edit forms (including a multi-step wizard), settings/account, and error pages (404/403/500) plus empty states. Differentiators: kanban, calendar, chat/mail/AI chat, file manager, billing/invoice, user and role management, onboarding, result/success pages, domain dashboards (CRM, finance, ecommerce, crypto, HR), and editor/IDE/incident consoles.

### Cited Findings
- Ant Design Pro's canonical set covers dashboard, form, list, profile, result, exception, account, and auth: 8 groups and ~24 pages. It is effectively the classic "table stakes + result pages" reference — [routes.ts](https://github.com/ant-design/ant-design-pro/blob/master/config/routes.ts)
- Refine reduces every resource to list/create/edit/show plus 4 auth pages. This makes the CRUD quartet plus auth the framework-level minimum — [refine docs](https://refine.dev/docs/guides-concepts/general-concepts/)
- Untitled UI puts its application-page depth in exactly three buckets: Dashboards, Settings, and Informational pages, 40 each. It treats auth (45 pages) and 404 as "shared" pages — [Untitled UI](https://www.untitledui.com/react/components)
- shadcn's official blocks are limited to dashboard, sidebar, login, and signup — [shadcn blocks](https://github.com/shadcn-ui/ui/tree/main/apps/v4/registry/new-york-v4/blocks)
- Differentiator apps appear in the top-selling paid kit (Vuexy: email, chat, calendar, kanban, invoice, roles & permissions) — [ThemeSelection](https://themeselection.com/item/vuexy-vuetify-vuejs-admin-template/). They also appear in the richest shadcn starter (arhamkhnz: calendar, chat, mail, kanban, file-manager, invoice, roles; 12 domain dashboards) — [repo](https://github.com/arhamkhnz/next-shadcn-admin-dashboard)
- Astryx adds less common page types: incident-console, ide, canvas-editor, editor, file-explorer, documentation (3), galleries (5), ai-chat (2), kanban-board, work-item-detail — [Astryx pages](https://github.com/meta/astryx/tree/main/packages/cli/assets/templates/pages)
- Enterprise design systems (Carbon, Primer) give guidance at the pattern level (empty states, loading, forms, filtering, notifications, login, onboarding) rather than shipping page templates — [Carbon](https://carbondesignsystem.com/patterns/overview/); [Primer](https://primer.style/product/ui-patterns/)

### Inferences
- A suggested priority ranking for a page-template catalog, from cross-library presence and variant depth:
  1. App shell (sidebar + topbar variants)
  2. Auth: login, signup, forgot/reset, verify
  3. Dashboard/overview
  4. Data table/list page (filter bar, bulk actions, pagination)
  5. Detail/show page (+ list-detail split)
  6. Create/edit form (two-column, plus a stepper wizard)
  7. Settings (sidebar settings, settings dialog)
  8. Error/404/403/500 and empty states
  9. User/team/roles management
  10. Billing/plans/invoices
  11. Chat/inbox (including AI chat)
  12. Kanban
  13. Calendar
  14. File manager
  15. Onboarding
  16. Result/success pages
- Marketing/landing demand is large and separate. Untitled UI has 428 marketing components and 105 marketing pages vs. 291 app components and 120 app pages. Mantine UI's catalog is roughly a third marketing (hero, features, FAQ, footers, contact). Pricing pages sit mostly on the marketing side.
- Astryx lacks error/404 and onboarding templates, and shadcn's official blocks lack settings, table, and detail pages. These are visible gaps relative to ADP/UUI that a new catalog can fill.

### Gaps
- No quantitative cross-library usage data (e.g., which page templates are actually installed or used most) was found. The ranking above is inferred from presence and variant counts, not usage telemetry.
- Tailwind Plus, Flowbite, and Polaris could not be verified (login wall, 403, redirect), so they are excluded from the presence counts except where noted.
