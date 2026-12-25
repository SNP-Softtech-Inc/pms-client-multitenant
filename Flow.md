# Flow

How execution moves through this app. Reasoning behind changes belongs in
[decisions.md](./decisions.md).

The **client portal** — the view the firm's clients use. The admin app is a
separate application (`pms-frontend-multitenant`), served at `/admin`.

Package name is `mui-client-dashboard`; it is served under `/client`
(`"homepage": "/client"`).

---

## Entry point

**`src/index.js`** → `src/App.js`.

The page shell is `public/index.html`: tab title "SNP Taxes & Financials
PMS" and `favicon.ico`, the SNP mark (same in both apps; `manifest.json`
names the installed app the same way).

The provider stack is deliberately much thinner than the admin app's:

```
ReactDOM.createRoot(#root)
  BrowserRouter        basename={process.env.REACT_APP_BASE_PATH}
    ToastProvider      src/hooks/useToast
      AuthProvider     src/context/Context.js
        <App />
```

No Redux, no React Query, no MUI `ThemeProvider` at the root — theming comes
from `src/shared-theme/`. State is **Context only**. Do not add Redux here
without a reason worth writing down; the admin app's three-system split is a
cost, not a model to copy.

Route protection is `src/context/ProtecteRoute.js` — spelled as shown
(missing `d`), which is why searching `ProtectedRoute` finds nothing.

---

## Look: the new client design (v1.25.0, phases 1–2)

The portal is being reskinned to the new client design (`pms-client-design`,
a separate prototype on sample data). Only looks change; data and behaviour
stay. See decisions.md for the phase plan and what was left out.

- **Colours, radius, shadows, animations:** the shadcn-style CSS variables in
  `src/index.css` (`--primary`, `--border`, … plus the design's `--navy`,
  `--subtle`, `--line-strong`, `--chat-*`) feed `tailwind.config.js`
  (`bg-primary`, `shadow-card`, `animate-fade-up`, …). Changing a value there
  changes every page that uses the token. `tailwindcss-animate` supplies
  `animate-in` / `fade-in-0` / `zoom-in-95` etc.
- **Font:** Inter, loaded in `public/index.html`.
- **Shared components:** `src/components/ui/*` (button, badge, card, dialog,
  table, tooltip, avatar, label, skeleton).
- **Page frame:** `Dashboard.js` puts `Navbar.js` in a fixed bar exactly 4rem
  (`h-16`) tall and offsets the page with `pt-16`; Documents' sticky toolbar
  uses `top-16` against it, so the bar's height must not change.
- **Top bar (`Navbar.js`):** menu items from `sidebarAPI.getSidebar()` (MUI
  icon names → lucide icons via `src/lib/icons.js`; unknown name → a circle),
  the open account from `accountsAPI.getAccountById(accountId)`. 1280px and
  wider: menu inline. Narrower: a menu button opens a panel. The account menu
  lists every account (Active marked); picking another calls
  `setSelectedAccount` and goes to `/home`; Settings → `/settings`; Logout →
  the context's `logout()`. Escape or a click outside closes the menus.
- **Sign-in screens (v1.26.0, phase 3):** `/login` (`Signin.js`),
  `/forgot-password`, `/reset-password/:token`, `/updatepassword/:token`
  (`ActivateAccount.js`) render inside `login-signup/AuthShell.jsx` - navy
  brand panel 1024px and wider, a compact navy bar above the form below that.
  Both show `BrandMark`: the SNP logo alone, no tile, 64px / 80px tall
  (`Images/snplogo-trimmed.png`, v1.52.0).
  AuthShell also holds the shared pieces: `AuthHeading`, `AuthAlert`,
  `IconInput`, `RevealButton`, `FieldError`, `PasswordRules` /
  `RequirementItem`, `AuthStatus`, `Spinner`. Sign in with several accounts
  still opens the Select Account dialog on the same page.
- **Home (v1.27.0, phase 4):** `pages/Home.js` shows the greeting, then
  Work in Progress (`ClientFacingJobs`, only jobs with
  `visibilityForClient`), then "Waiting for action": one card per category
  that has something pending - Organizers, Billing, Chats & Tasks, Proposals
  & ELs, Documents Awaiting Your Action (`DocuSealWrapper` →
  `DocuSealMultiSigner`). A category with nothing pending draws nothing. The
  cards come from `components/home/HomeSection.jsx` (`HomeSection`,
  `HomeRows`, `HomeRow`, `CountPill`); each list still fetches its own data
  and handles its own click. The whole row is the button; the "Pay" /
  "Open" / "Complete" label on the right is part of it. Cards wrap: two share a
  row when there is room (24rem each), a card alone in its row stretches
  across, Chats and Documents always take the full width. QuickLinks sits on the
  right 1024px and wider, below the lists on narrower screens.
  `DocuSealMultiSigner`'s outer wrapper is `display: contents`, so its card
  is a cell of that grid and its dialogs (fixed position) take no space.
- **Settings (v1.28.0):** `pages/Settings.js` - `PageHeader`, profile banner
  (`ProfilePictureUpload`), Personal Details (Edit Profile → First / Middle /
  Last name, Phone → `contactsAPI.updateContactWithoutPassword`; email is
  read-only), Account Details (read-only, from `accountsAPI.getAccountById`).
  Shared page pieces: `src/components/page.jsx` (`PageHeader`, `Section`,
  `SectionHeading`, `EmptyState`).
- **Billing (v1.29.0):** `pages/Billing/Billing.js` (title + card with the
  Invoices / Payments tabs, `Outlet` inside) → `Invoice.js` (index and
  `/billing/invoices`: `invoiceAPI.getInvoiceListByAccountId`; select rows →
  Pay Invoice → `/payinvoice`) and `Payment.js` (`/billing/payments`:
  `invoiceAPI.getOfflinePaymentsByAccountId`).
- **Proposals & ELs (v1.30.0):** `pages/Proposals/Proposals.js` -
  `proposalAPI.getAccountProposalsByAccountIds([accountId])`, grouped into
  waiting (Pending, Partially Signed) and the rest; a row opens
  `ProposalPreviewDialog` (unchanged).
- **Organizers (v1.31.0):** `pages/Organizers/Organizers.js` -
  `organizerAPI.getActiveOrganizerByAccountId(accountId, true)`, shown as cards;
  a card opens `OrganizerDialog` (unchanged).
- **Chats & Tasks (v1.44.0, exact design):** `pages/Chat&Tasks/ChatTasks.js` -
  full-height panes under the top bar: chat list | conversation | tasks.
  - List: `chatAPI.getChatsByAccountAndStatus(accountId, true, "client")`, shown
    by `components/chat/ChatList.jsx` (unread = firm messages not read).
  - The open chat lives in the address, `/chatstasks?chat=<id>`. Opening one (a
    click or a link) → `chatAPI.markAllAsRead(id, accountId, "Admin")` → silent
    list reload. `/updatechat/:id` (Home) redirects there (`UpdateChatRedirect`).
  - Conversation: `UpdateChat` (embedded) → `chatAPI.getChatById(id, "client")`,
    again every 15 s. Bubbles: `components/chat/ChatMessage.jsx`; Reply on hover,
    and for your own messages under 5 minutes old a ⋮ menu with Edit / Delete.
    Edit puts the message into the message box (Send becomes Save) →
    `chatAPI.updateMessage`; Delete → `chatAPI.deleteMessageForClient`.
  - Message box: `components/RichTextEditor.jsx` (lazy-loads CKEditor from
    `TextEditor/`; attach file uploads and sends). Send →
    `chatAPI.sendMessageFromClient(id, { newDescriptions: [...] })`.
  - v1.53.0 display: bubble HTML → `lib/chatHtml.js renderMessageHtml`
    (whitespace between tags removed; "📎 name (size)" links → `.chat-file`
    cards; empty paragraphs dropped). Only plain text keeps `whitespace-pre-wrap`.
  - v1.53.0 box: `<RichTextEditor variant="chat">` → `TextEditor/toolbars.js`
    CHAT_TOOLBAR. The wrapper `.chat-composer` caps the text area (index.css)
    and pins the toolbar. A ResizeObserver on the box scrolls the `role="log"`
    list to the bottom when it grows, if the client was within 80px of the bottom.
  - Tasks: `components/chat/TasksPanel.jsx`; a tick saves all tasks with
    `chatAPI.updateTaskCheckedStatus`; ticking the last one also posts
    "completed client tasks". A column from xl, a "Tasks (n)" overlay below.
  - Phones: one pane at a time (list, or the chat with a back arrow).
  - New Chat → `NewChat` drawer → `chatAPI.createChatAdmin`, then opens the chat.
  - Toasts: `sonner` (top centre); `<Toaster />` is mounted once in `index.js`.
- **Documents (v1.33.0):** `docs-management/DocsFolderTree.js` (route
  `/document`) and `TrashedDocs.js` (`/trashDocs`) - restyled by class names
  only; data loading, uploads and actions unchanged.
- **Light/dark (v1.34.0):** `context/AppearanceContext.js` (wraps the app in
  `index.js`; also gives MUI a matching theme) → `<html class="dark">`; the
  top-bar button in `Navbar.js` calls `setTheme`. Saved in `localStorage`
  `client-portal-appearance`; `public/index.html` applies it before paint.
- **Documents, full design (v1.36.0):** the old header's four buttons now
  live in the explorer toolbar (`DocsFolderTree.js`), same handlers; the
  `drawers/*` panels open as centred dialogs (classes only). File icons come
  from `docs-management/docStyles.jsx`.
- **Documents, folder explorer (v1.45.0):** `DocsFolderTree.js` loads the tree
  (`clientListFoldersAndFiles`) and keeps `currentPath` (null = All folders).
  `lib/docsTree.js` works out the open folder's chain, its contents, what may
  be selected and what is waiting for the client; `DocumentsExplorer.jsx`
  draws the folder tree, breadcrumbs, list/grid switch, waiting panel and the
  "Move to Trash?" dialog.
  - Open a folder: name, card, tree or breadcrumb → `openFolder(path)` (clears
    the selection, expands the tree above it). `?folder=` does the same once.
  - Open a file: `handleFileClick`. Nothing to do first (`opensDirectly`) →
    `window.open` at once, then the view audit and New-tag removal. Otherwise
    invoice dialog / approval window / DocuSeal, as before.
  - Waiting panel → the same `handleFileClick`.
  - ⋮ menu (Radix) → `handleMenuAction(action, item)`; Delete →
    "Move to Trash?" → `trashItem`. Bulk Delete → same dialog →
    `handleBulkTrash`.
- **Documents windows (v1.46.0):** the five `drawers/*` files render the
  design's `Modal` (Radix) with `FolderPicker.jsx` (radio list by path; hides
  the firm's folder, disables sealed ones and, for Move, the items being moved
  and anything inside them). Same requests as before.
  - Approval: `fetApprovalDetails(id)` → `selectedDoc` → `ApprovalWindow`
    (review → optional reason step) → `handleApprovalAction(id, action,
    reason)` → `updateApprovalStatus`, then `updateStatus(authStatus)`. The
    window stays open on failure (`approvalBusy` disables it meanwhile).
  - Signing (`dialogOpen`) and the invoice lock (`invoiceDialogOpen`, then
    `PayInvoice` inline) render in `OverlayWindow` - same look, no focus trap.
  - ⋮ menu actions that open a window wait one tick (`afterMenu`).
- **Loading states (v1.47.0):** each page shows a skeleton until its first
  answer or failure, never the empty message: Invoices / Trash / an opened
  chat via a `loaded` flag set in the fetch's `finally`; Payments, Settings
  and the Chats list via `loading` starting true. Table pages use
  `TableSkeletonRows` (`components/page.jsx`). Silent auto refreshes skip it.
- **Home count cards and Recently completed (v1.37.0):** each Home list
  (`ChatsList`, `BillingList`, `ProposalsList`, `OrganizersList`,
  `DocuSealWrapper` → `DocuSealMultiSigner`) calls `onSummary` after loading;
  `Home.js` turns that into `HomeSummary` cards. `RecentlyCompleted` calls
  `invoiceAPI.getInvoiceListByAccountId`,
  `proposalAPI.getAccountProposalsByAccountIds` and
  `organizerAPI.getActiveOrganizerByAccountId` (the same calls as Billing,
  Proposals and Organizers). Quick Links is no longer on Home.

- **Home frame (v1.39.0):** `pages/Home.js` wraps the page in the
  prototype's `<main>` frame (max 1240px, 32px sides, 16px text) instead of
  `page-container`; the section grid stretches side-by-side cards to equal
  height. Other pages still use `page-container` and 14px text.

- **Home on big monitors (v1.40.0):** from 1536px the Home frame widens past
  the design's 1440px (1760px, then 2080px from 2240px; sidebar 380px).

---

## The API layer

```
component
  └─► src/services/api.js      one module, every backend
        └─► HTTP → nginx → the service
```

A single `api.js` with no separate interceptor module — the admin app splits
this into `api.js`, `apiInterceptor.js` and `tokenService.js`. Auth handling
lives inline here.

Backends reached, each behind its own environment variable:

```
REACT_APP_AUTH_USER / REACT_APP_USER_LOGIN   signup-login-backend
REACT_APP_ACCOUNT_CONTACT                    account-contact-backend
REACT_APP_ACCOUNT_TASKS                      account-task-backend
REACT_APP_CHAT                               chat-backend
REACT_APP_EMAIL_SYNC                         signup-login-backend (/api/emailsync)
REACT_APP_ESIGNATURE_API                     esignature-backend
REACT_APP_FOLDER_MANAGEMENT                  folder-mangement
REACT_APP_CLIENT_DOCS_MANAGE                 folder-mangement (client docs)
REACT_APP_INVOICE                            invoice-backend
REACT_APP_JOBS                               jobs-backend
REACT_APP_ORGANIZER                          organizer-backend
REACT_APP_PROPOSAL / REACT_APP_PROPOSAL_URL  proposal-backend
REACT_APP_SIDEBAR                            client-sidebar-backend (port 8012)
REACT_APP_TEMPLATE                           templates-backend
REACT_APP_ACCOUNTS_URL  REACT_APP_SERVER_URI
REACT_APP_BASE_PATH                          router basename
```

Note `REACT_APP_SIDEBAR` points at **client-sidebar-backend** (8012), not the
admin `sidebar-backend` (8024). Different service, different store.

Several backends are reachable through two variables
(`REACT_APP_AUTH_USER` / `REACT_APP_USER_LOGIN`, `REACT_APP_PROPOSAL` /
`REACT_APP_PROPOSAL_URL`). Check which one a call site uses before changing
either.

**No secret may be referenced here.** Everything prefixed `REACT_APP_` is
compiled into the bundle and readable by any client who loads the page —
which in this app means the firm's customers.

---

## Documents

`src/docs-management/` is the client-facing document tree, parallel to the
admin app's `AccountDashboard/Documents`. The two have diverged and are
maintained separately:

```
docs-management/DocsFolderTree.js    2,675 lines
docs-management/FolderTreeView.js    2,624 lines
```

A document fix in the admin app does **not** reach here. When a document bug
is reported, establish which portal it was seen in first — that has already
cost a round of investigation in the wrong application.

**Upload Folder** (`docs-management/drawers/FolderUploadDrawer.js`): before
staging, every picked or dropped file is checked with `findUnreadableFiles`
(`lib/fileReadCheck.js`, v1.20.0). If the browser refuses any of them, as
it does for folders dragged out of a .zip or from AppData/Temp, nothing is
staged and an amber box in the drawer says which files and what to do. A
drop the browser refuses outright comes through `useDropzone`'s `onError`,
and a read error while zipping fails only that batch.

**Opening in a new tab** (PMS-109, v1.21.0). File and folder names are real
links, so the browser's right-click "Open link in new tab / window" works:

```
file name   <a href=previewUrl(fileUrl, name)>      lib/filePreview.js
              pdf/images/txt → the file; xls(x)/doc(x) → Office viewer;
              anything else → no link (it can only download)
            no link while opensDirectly(meta) is false  lib/recordLinks.js
              (invoice lock, pending approval, pending signature) - the
              click shows payment / approval / signing first
            plain click → handleFileClick (unchanged); Ctrl/middle click →
              the browser opens it, and a view is still recorded
folder name <a href="/client/document?folder=<path>">
            plain click opens the folder (v1.45.0); opened from a link,
              the page opens that folder and expands ancestorPaths(folder)
row menu    "Open in New Tab" → openDocument, which also uses previewUrl;
              not offered when opensDirectly is false
```

The row's separate arrow button was removed at QA's request.

**Paying for a locked document** (PMS-38). A file with `meta.invoiceLock`
opens an invoice dialog instead of the file. In all three places a client
meets one - Documents (v1.6.0), Home → Pending Approvals and Home → the
signing panel (v1.22.0) - "Pay" shows `PayInvoice` inside that dialog:

```
Pay ──► PayInvoice (embedded: invoices + onPaid)
          charge, record payment, mark invoices paid
        ──► onPaid = handlePaidInline
              close dialog ─► open the document ─► refresh the list
```

Home → Billing (v1.23.0) is where Home shows a locked document's invoice:

```
row click ──► clientListFoldersAndFiles(accountId)
          ──► documentsLockedBy(tree, invoice._id)      lib/lockedDocs.js
                unlocks:     files locked by this invoice only
                stillLocked: files also locked by another invoice
   unlocks empty / check failed ──► /payinvoice (as before)
   otherwise ──► dialog: PayInvoice (invoices=[invoice], onPaid, onCancel)
                   onPaid ──► openPaidDocument(unlocks[0]) ─► refresh list
                              (more than one: toast points to Documents)
```

Every embedded `PayInvoice` passes `onCancel`, so Cancel closes or steps back
inside the dialog instead of `window.history.back()`. Only the standalone
`/payinvoice` route (reached from Billing → Pay Invoice, or a Home Billing row
whose invoice locks nothing) still ends on Billing → Invoices.

### Inside PayInvoice: paying on the firm's page (v1.24.0)

```
PayInvoice
  ├─ invoiceAPI.getPaymentOptions()   firm's enabled links (invoice-backend
  │                                   /account/invoicelist/payment-options)
  │                                   kept only if isSafePaymentLink (https, no user:pass)
  ├─ invoiceAPI.getInvoiceById(id) per invoice (v1.42.0): on open, on tab
  │    return, every 20 s while owed → withLatest() → current status/balance
  │    Pay disabled until answered; all Paid → "paid, thank you", no Pay
  ├─ table: Invoice # · Status · Balance due (Paid = $0)  → Total still due
  └─ option button → prefilledPaymentLink(saved url, {
                        amount: Total still due, invoiceNumbers: [still-owing invoicenumber…] })
        secure.cpacharge.com / secure.lawpay.com / secure.affinipay.com:
          + amount=150 (or 150.50) & Invoice=INV-1, INV-2   - editable
          + reference=PMS-INV:1,2 & readOnlyFields=reference (v1.41.0;
            plain invoice numbers only, ≤128 chars, else no reference)
        any other host: the saved link unchanged
     → window.open(url, "_blank", "noopener,noreferrer")
     → startWaiting(ids, total still due)   sessionStorage (v1.43.0)
       loader "Waiting for your payment to be confirmed…" (Pay hidden),
       status every 10 s → less owed: "received" / nothing owed: "paid";
       10 min → "not confirmed yet" + Check again / Show payment options
  nothing here marks an invoice paid. With CPACharge connected (admin
  Settings → Payment options), invoice-backend reads the reference and marks
  the invoices paid within ~2 minutes; otherwise staff do
```

---

## Invoices (PMS-116, v1.19.0)

With `REACT_APP_INVOICE_RENDERER=new`, Billing → Invoices row menu:

```
View     ─► InvoiceViewDialog ─► invoiceAPI.getInvoiceViewHtml(id)
                                   └─► InvoiceDocumentFrame <iframe sandbox="" srcdoc>
Download ─► invoiceAPI.getInvoicePdf(id) (blob) ─► downloadBlob
Print    ─► invoiceAPI.getInvoicePdf(id) (blob) ─► printPdfBlob (prints that PDF)
```

Any status, Pending included. Unset: older `invoiceDocuments.js` builders,
Download/Print for Paid only. Helpers: `src/lib/invoiceDocument.js`.

---

## Auto refresh

```
screen ──► useAutoRefresh(quietLoad, { enabled: !dialogOpen })   src/hooks/useAutoRefresh.js
             └─ startAutoRefresh                                   src/lib/autoRefresh.js
                  every 30s while visible (chat 15s, documents tree 5s)
                  at once on return/focus
                  never overlapping · failure logged, next tick runs
```

New data screens should use it with a silent loader and pause while anything
the client is filling in, signing or paying is open. In DocsFolderTree and
TrashedDocs it must live in the INNER component - see decisions.md v1.16.0.
The documents tree uses `QUICK_INTERVAL_MS` (5s) and `keepIfSame` - see
decisions.md v1.17.0.

---

## Build

```bash
DISABLE_ESLINT_PLUGIN=true NODE_OPTIONS=--max-old-space-size=4096 \
  CI=false npx react-scripts build
```

4 GB heap here, against the admin app's 8 GB — this app is roughly half the
size (125 source files against 292).

`DISABLE_ESLINT_PLUGIN=true` suppresses `no-undef`, so undefined identifiers
compile cleanly and fail at runtime. And when checking a build, **capture the
real exit code** — piping through `tail` reports `tail`'s status, which is
always 0.

---

## Directory map

```
src/
  index.js            provider stack, router
  App.js              routes
  Dashboard.js  Navbar.js
  pages/              feature screens
  docs-management/    client document tree (separate from the admin app's)
  components/         shared components
  context/            Context.js (auth), ProtecteRoute.js, ShortcutContext.jsx
  hooks/              incl. useToast
  shared-theme/       MUI theming
  internals/
  services/api.js     single API module
  login-signup/       auth screens
  TextEditor/         CKEditor wrappers
  lib/  Images/
```

## Dates on screen (v1.51.0, 2026-12-16)

Show a date with `formatUSDate(value)` (12/16/2026), a date and time with
`formatUSDateTime(value)` (12/16/2026 3:05 PM), a short label with
`formatUSMonthDay(value)` (Dec 16) from `src/lib/usDate.js` (same as admin).
No argument = now; empty/unreadable = the fallback (2nd argument, default "").
Never `toLocaleDateString()` with no locale; `usDateGuard.test.js` enforces it.
