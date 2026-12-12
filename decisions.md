# Decisions

Why things were done the way they were. A diff shows *what* changed; this
records *why*, and what was rejected.

Newest first. Add an entry when a reader would otherwise ask "why was it done
this way?" — not for routine edits. Update it in the same commit as the code.

---

## 2026-12-12 · v1.38.0 · activation email logo · production 2026-12-14 (welcome email logo)

**Decision:** `public/email/snp-logo.png` - the SNP logo (from
`src/Images/snp.png`, white space cropped) at a fixed address,
`<CLIENT_URL>/client/email/snp-logo.png`.

**Why:** the new activation email (mail-service v0.20.0, design from
SNP_PMS_Activation_Email_Templates-v3.pdf) shows the logo. Email needs an
image at a stable public https address; `src/Images` files get hashed names
at build time. Served by the client portal so it comes from the same site as
the activation link. Nothing in the app uses it.

---

## 2026-12-13 · v1.43.0 · Pay Invoices waits visibly for the payment · staging only

**Decision:** after the client opens the payment page, Pay Invoices shows a
loader, "Waiting for your payment to be confirmed…", in place of the Pay
button. It waits until the server shows less owed than when the page opened.
The logic is in src/lib/payWaiting.js.

- **What was owed** is remembered per browser tab (sessionStorage), so a
  refresh keeps the loader. It is forgotten after a day.
- **While waiting**, the page asks every 10 s instead of 20 s.
- **Nothing owed:** "paid, thank you". **Less owed:** "Payment received,
  $X is still owed" and the Pay button returns.
- **After 10 minutes:** a calm "not confirmed yet" message instead of a
  spinner, because bank payments can take days. It offers Check again and
  Show payment options.
- **"I didn't complete the payment"** stops waiting at any time.

**Why the Pay button is hidden while waiting:** the one way to pay twice is to
pay again while the first payment is still being confirmed.

**Rejected:**
- Waiting on the payment page's own redirect: it lives on CPACharge, and the
  firm's link may not have one.
- Blocking the whole page with an overlay: the client may need Back or the
  invoice details.

---

## 2026-12-12 · v1.42.0 · Pay Invoices shows the current status · staging only

**Problem:** Pay Invoices showed the invoices exactly as they were when the
client clicked Pay. It was handed them in the page's navigation state, which
the browser keeps across a refresh. With CPACharge automatic payments, an
invoice turns Paid about a minute after payment. The page still said Pending,
with the full balance and a Pay button: an invitation to pay twice.

**Decision:** the page asks invoice-backend (`GET /invoice/:id`, read-only
and firm-scoped, already used by the portal) for each invoice's current
status. It asks:
- when the page opens;
- when the client comes back to the tab (at most every 5 s);
- every 20 s while the tab is visible and something is still owed.

The logic is in src/lib/payInvoiceStatus.js:
- **Paid** shows $0.00. **Partially Paid** shows what is left.
- The total and the payment link use only the invoices still owing.
- The Pay button stays disabled until the first answer arrives, so a stale
  Pending never opens the payment page.
- When everything is paid, the page says "This invoice is paid. Thank you."
  instead of offering to pay.
- If the server cannot be asked, the page works on the copy it was given, as
  before.
- At most 50 invoices are looked up.

**Rejected:** a new backend endpoint for several invoices at once. Clients
pay one or a few invoices at a time, so one request each is enough, and no
backend change was needed.

---

## 2026-12-12 · v1.41.0 · CPACharge links carry the invoice reference · staging only

**Decision:** `prefilledPaymentLink` (src/lib/paymentOptions.js) also adds
`reference=PMS-INV:<invoice numbers>` and `readOnlyFields=reference` to
CPACharge, LawPay and AffiniPay links. invoice-backend v1.10.0 reads it back
to mark the invoices paid automatically (Option C).

- The format must match invoice-backend utils/cpachargeReference.js. Keep the
  two in step.
- Plain invoice numbers only. If any number is not one, or the reference would
  pass the gateway's 128 characters, no reference is added and staff record
  the payment by hand.
- Only the reference is locked. The amount stays editable so a client can pay
  part, and the page's `amount` is in dollars.
- A `PMS-INV:` reference saved inside a firm's own link is removed, so it
  cannot pay the wrong invoices. Any other saved reference or read-only field
  is kept.

---

## 2026-12-09 · v1.24.0 · go-live #7 (payment links) · staging only

**Background (v1.23.x, 2026-12-08, Option B):** Pay Invoice no longer
charges a card from the browser. It lists the firm's payment links (admin →
Payment options) as buttons that open the firm's own payment page in a new
tab; staff mark the invoice paid.

**Decision:** for CPACharge / LawPay / AffiniPay pages
(`secure.cpacharge.com`, `secure.lawpay.com`, `secure.affinipay.com`) the
button adds `amount` = the page's **Total due** (sum of the selected
invoices' balances) and `Invoice` = their numbers, comma-separated
(`prefilledPaymentLink`, src/lib/paymentOptions.js). Nothing is made
read-only: the client can change the amount (partial payments).

**Why:** the page opened at $0 and clients had to type the amount and the
invoice number. 8am's payment-page link parameters
(developers.8am.com/pagelink/create-payment-page-link) fill those fields;
`Invoice` matches the page's own "Invoice" box.

**Details:** whole dollars are sent as `150`, otherwise `150.50` (8am's
example is `amount=1000` → "$1000"; confirm on the test-mode page before
go-live). Spaces are `%20`, as in 8am's examples. Parameters already in the
saved link (e.g. `utm_medium`) are kept; an `amount` in it is replaced by
the invoice's. Any other host opens exactly as saved. Nothing to fill (zero
due, no numbers) → the saved link unchanged.

**Rejected:** `readOnlyFields=amount` (user: the client must be able to
edit the amount); `reference` (left free for the client - "More information
about this payment"); `email` (not needed to match a payment).

---

## 2026-12-06 · v1.23.0 · PMS-38 · staging only

### Home → Billing: pay for a locked document there, and it opens

**Reported (QA, 5 Dec).** PMS-38 works on Documents but not on Home. v1.22.0
fixed the wrong places: Home does not render Pending Approvals at all (it is
commented out in `Home.js`), and the signing panel lists only documents
waiting for a signature or approval. Where Home actually shows a locked
document's invoice is the Billing list ("Pay Invoice $X"), which still went
to `/payinvoice` and ended on Billing → Invoices.

**Decision.** Clicking a Billing row first checks the client's folder tree
for documents that invoice locks (`lib/lockedDocs.js`). If paying it unlocks
one, the payment form opens in a dialog on Home and, on success, the
document opens - as on Documents. Otherwise, or if the check fails, the row
goes to `/payinvoice` exactly as before, so invoices that lock nothing are
unchanged.

**Only documents this invoice alone locks are opened.** invoice-backend
removes the paid invoice from each document's `invoiceLock` and the document
unlocks only when that list is empty. A document also locked by another,
unpaid invoice stays locked; the dialog says so and does not open it.
Browsers allow one new tab per payment, so if several unlock, the first
opens and a message points to Documents for the rest.

**Also fixed.** In the embedded payment form, Cancel ran
`window.history.back()`, which left the page the client was paying from (on
Documents too). `PayInvoice` takes an optional `onCancel`; every dialog that
embeds it passes one (back to the invoice details, or close). The standalone
`/payinvoice` page still goes back.

**Tests.** `lib/lockedDocs.test.js` (which documents unlock, which stay
locked, nested folders, folder locks ignored); `pages/Billing/payInline.test.js`
(Billing checks the tree, pays inline, keeps the pay page otherwise; every
embed passes `onCancel`). 8 of the new checks fail on v1.22.0.

---

## 2026-12-04 · v1.22.0 · PMS-38 · staging only

### Paying for a locked document from Home opens the document

**Reported (PMS-38).** A document locked behind an invoice should be paid
for in place and then open, with no detour to the invoice list. Documents
has done this since v1.6.0 (the payment form inside the invoice dialog).
QA then asked for the same on the Home screen, where both places that open
a locked document - Pending Approvals and the signing panel - still went to
`/payinvoice` and landed on Billing → Invoices.

**Decision.** The owner chose "open the document" over QA's 30 Sep comment
asking for Billing. Both Home surfaces now embed `PayInvoice` with an
`onPaid` callback, as Documents does; on success the dialog closes and the
document opens (Pending Approvals in its viewer, the signing panel in a new
tab, opened before any await so a popup blocker does not stop it), then the
list refreshes. The paid invoice is still listed in Billing.

**Also fixed.** Pending Approvals loaded each invoice without
`balanceDueAmount`, `paidAmount` or `paymentMethod`. The pay form sums and
records those, so paying from there totalled NaN and crashed on `.toFixed`.
The signing panel's "open in new tab" uses `previewUrl` too (Excel/Word in
the Office viewer, PMS-109).

**Not changed.** The `/payinvoice` page and Billing → Pay Invoice behave as
before. The payment itself (AffiniPay, from the browser) is untouched; it is
due to be replaced by North.

**Tests.** `pages/Billing/payInline.test.js`: all three surfaces embed the
form and none navigates to `/payinvoice`; Pending Approvals loads the
fields the form needs; each Home surface opens the paid document.

---

## 2026-12-04 · v1.21.0 · PMS-109 · staging only

### Documents open in a new tab from right-click; Excel and Word preview

**Reported (PMS-109).** In the client portal's Documents, opening a file or
folder in a new tab needed the row's arrow; QA asked for the browser's
right-click "Open in new tab / window" instead, and for the arrow to go.
Excel files downloaded instead of opening. The admin app had both fixed in
v1.85.0 / v1.88.0, but the client portal has its own document tree.

**Decision.**
- File and folder names are real `<a href>` links (the browser offers its
  new-tab menu only on a link). A plain click still does what the page did;
  Ctrl/Cmd/Shift/middle clicks are left to the browser.
- A file still waiting on an invoice payment, an approval or a signature gets
  no link (`opensDirectly`, mirroring `handleFileClick`): a link would let
  "Open in new tab" skip that step. The row menu's "Open in New Tab" now has
  the same rule - before, it opened an invoice-locked file unpaid, and so did
  the arrow that was removed.
- Excel and Word go to Microsoft's Office viewer (`previewUrl`), the same as
  the admin app. It works only because `/uploads/accounts` is public - the
  same caveat as the admin's v1.88.0 entry.
- A folder link is `/client/document?folder=<path>`; the page expands it and
  every folder above it. It relies on the new tab inheriting the selected
  account from sessionStorage, which browsers copy into a tab opened from a
  link.

**Known gaps.** A file opened through the browser's right-click menu records
no view (no event reaches the page); plain and Ctrl/middle clicks do. The
menu's Download still offers invoice-locked files (server-side download;
unchanged here).

**Tests.** `lib/recordLinks.test.js`: click detection, ancestor paths,
`opensDirectly`, `previewUrl`, and source checks of the tree's wiring.

---

## 2026-12-02 · v1.20.0 · staging only

### Folder uploads say when the browser will not read the files

Same problem and decision as the admin app's v1.93.0 (its decisions.md has
the full reasoning). A folder dragged from a .zip shown as a folder, or from
a protected folder such as AppData or Temp, gave `SecurityError: Failed to
execute 'getFile' on 'FileSystemFileHandle'` in the console. Nothing
happened on screen.

**Decision** (`src/lib/fileReadCheck.js`, same file as the admin app's):
- Documents → Upload Folder reads the first byte of each file before
  staging. If any fail, nothing from that selection is staged, and the
  drawer says which files and what to do.
- `useDropzone({ onError })` covers a drop the browser refused outright.
- A read failure while zipping fails only that batch, with the reason.
- This portal's toast closes after 5 seconds and shows one line, so the
  toast gives the title and the full text stays in an amber `role="alert"`
  box in the drawer.

**Tests:** `src/lib/fileReadCheck.test.js` (helper and source checks).
`brandAssets.test.js` already fails on `staging` (it expects the old tab
title) and is untouched.

---

## 2026-11-24 · v1.19.0 · PMS-116 · not deployed

### Invoices come from invoice-backend's one template

**Asked (PMS-116):** the client sees the same invoice design as the admin
portal, the email attachment, print and download.

**Decision:** with `REACT_APP_INVOICE_RENDERER=new`:
- **View** (new menu item) shows `GET /invoice/:id/view` in
  `<iframe sandbox="" srcdoc>` (`components/InvoiceDocumentFrame.js`): no
  scripts, unique origin, so the document cannot reach this app or its token.
- **Download and Print** use the same server PDF (`GET /invoice/:id/pdf`);
  Print prints that PDF, so the two cannot differ.
- **Pending invoices can be viewed, downloaded and printed.** They were
  disabled before (Paid only), yet the client already receives the Pending PDF
  by email. invoice-backend only returns invoices of the client's own accounts.
- The print path's email from `sessionStorage` (and its `console.log`) is not
  used any more; Bill To comes from the server.

**Switch:** unset (default) keeps the older `invoiceDocuments.js` builders and
the Paid-only buttons exactly as they were.

---

## 2026-11-13 · v1.18.0 · staging only

### The browser tab shows the SNP mark and "SNP Taxes & Financials PMS"

**Asked for:** replace Create React App's favicon with the SNP Taxes &
Financials logo, and the tab title with "SNP Taxes & Financials PMS", the
same on the Admin, Team Member and Client portals.

**Decision:**
- Title, description and installed-app name are "SNP Taxes & Financials
  PMS" (short name "SNP PMS"). The title was "Client Portal".
- `favicon.ico` (16, 32, 48 and 64 px), `logo192.png` and `logo512.png`
  are the SNP "S" mark on a transparent square. The full logo, with its
  lettering, is unreadable at 16 px.
- Admins and team members use this app's sibling, and clients use the client portal (this app); the same files went into both (`pms-frontend-multitenant` v1.76.0).
- The mark was cut from the admin app's `src/Images/logoAdmin.png`
  (730 × 341), the largest copy of the logo in either repo. The mark is 172
  × 249 px there, so `logo512.png` (used only when the app is installed on
  a phone or desktop) is enlarged about 2× and slightly soft. The tab icon is
  sharp.
- The client's `newsnplogo.png` is no longer the tab icon (it was 96 × 153,
  not square, so browsers squashed it). The file is kept; nothing else
  uses it from public/.

**Rejected:** `src/Images/Logo.svg` in the admin app. It is not the SNP mark
but a generic two-shape placeholder.

**Note:** browsers cache favicons hard. After the deploy, a hard refresh
(Ctrl+Shift+R) may not be enough; reopening the tab or clearing the site's
cached images is.

Tests: `src/brandAssets.test.js` checks the title, icon links, manifest
names, icon sizes, and that none of Create React App's icons is left.

---

## 2026-11-12 · v1.17.0 · staging only

### The documents tree refreshes every 5 seconds

Asked for: when a document is uploaded, the other side should see it very
quickly. The tree refreshed every 30 seconds (v1.16.0), so a document the
firm uploaded could take half a minute to appear here. Same change as the
admin app's v1.71.0; the reasoning, server cost and rejected options are
recorded there.

- **`QUICK_INTERVAL_MS` = 5 seconds** in `lib/autoRefresh.js` (kept
  identical to the admin app's copy). Used only by the documents tree
  (`DocsFolderTree.js`, inner component).
- **The tree is now set through `keepIfSame`**, as the admin app's is. At
  30 seconds a fresh array on every tick was harmless; every 5 seconds it
  would re-render the whole tree each time, even with nothing new.
- **Everything else is unchanged:** visible tab only, at once on return,
  never overlapping, and paused while anything is open or in progress
  (signing, paying, viewing, uploading, moving).

Tests: `lib/autoRefresh.test.js` (the 5-second tick), and
`docs-management/documentsRefresh.test.js` (the tree uses it and keeps an
unchanged tree).

---

## 2026-10-29 · v1.16.0 · staging only

### Auto refresh on every data screen, through one shared hook

Same mechanism as the admin app (v1.63.0 there); the files are copies, as
the two apps share no code.

**One shared mechanism.** `src/lib/autoRefresh.js` (`startAutoRefresh`,
`keepIfSame`) and `src/hooks/useAutoRefresh.js`. Every 30 seconds while the
tab is visible, and at once on return to the tab or window; nothing while
hidden; never two requests at once; a failed refresh is logged and the next
one still runs; nothing below 5 seconds is accepted. Before this, each screen
that refreshed had its own copy of a setInterval block, with no overlap guard
- and most screens had none, which is why it "worked on some screens".

**Quiet, or not at all.** A screen's normal load usually shows a spinner,
toasts on failure, or clears the list on error. Called every 30 seconds that
would blink the page, stack error toasts, or - where the spinner replaces the
page - unmount an open dialog. So each screen refreshes through a silent path:
no spinner, no toast, a failure keeps what is shown.

**`keepIfSame`.** A quiet refresh hands back the current object when the
server's answer is identical, so React does not re-render. Without it the
shared table jumps back to page 1 every 30 seconds, and chat views scroll to
the bottom.

**Paused while the user is working.** Each screen passes `enabled: false`
while a form, drawer, dialog, signature, upload or save is open or running.

**Where it lives matters here:**
- Home does not refresh as a whole - its loader swaps every list for a
  skeleton, unmounting an open organizer, proposal signature or DocuSeal
  iframe. Each Home list refreshes itself instead.
- The documents and trash screens declare their real UI as a component
  inside another. Any outer state change (setError, a toast) remounts it and
  wipes what the client has open, so the refresh lives in the inner component
  and only ever sets the tree.
- The DocuSeal signer's load replaced the whole panel with a spinner,
  signing dialog included; its quiet path never sets loading and pauses while
  any signing, viewing, payment or cancel dialog is open.

**Not refreshed, on purpose:** PayInvoice (the credit and amount due would
change while the client is paying); Payment's invoice summary (its loader is
meant to PATCH overdue statuses); the auth screens.

**Chat:** UpdateChat's own 15s poll moved onto the hook, which adds the
overlap guard and refresh-on-focus it lacked.

**Also:** QuickLinks and Invoice now store `[]` when the server sends no list,
so a refresh cannot crash their `.reduce` / `.filter`.

**Pre-existing, found on the way, not changed:** DocsFolderTree calls an
undefined `setFolderUploadDrawerOpen` (the "upload folder" action);
Payment.js calls an undefined `isInvoiceOverdue`; PayInvoice.js holds a
hardcoded AffiniPay key - for the security review.

---

## 2026-10-24 · Test harness (staging only)

### A static guard against module-scope hooks

The only test here was Create React App boilerplate asserting the app
renders a "learn react" link. It does not — the test had been failing
silently because nobody ran it. Removed.

**What replaced it: `src/__tests__/noModuleScopeHooks.test.js`**, the same
guard added to the admin app. It parses all 126 source files with
`@babel/parser` and fails any `use*` call with no function parent.

**Why this one first:** a hook at module scope throws on *import*, so it
does not break one screen — it kills every route, as a white page, while
the build still succeeds. That outage happened in the admin app (v1.48.0),
caused by an edit anchored on text that matched a commented-out copy of the
component. This app has its own large files — `DocsFolderTree.js` at 2,675
lines and `FolderTreeView.js` at 2,624 — so the same mistake is available
here.

**Why static rather than a render test:** no provider tree to construct, it
covers every file rather than the few a render test reaches, and it runs in
seconds. Five self-tests prove the detector actually detects, so a green run
means something.

### Render and component tests are likely blocked here too

The admin app hit a chain of failures attempting an import smoke test:
`react-router-dom@7`'s `main` field points at a file that does not exist,
CRA 5's jest 27 cannot read exports maps, jsdom lacks `TextEncoder`, and
then an untransformed ESM dependency. This app is on `react-router-dom@7.5.3`
and the same CRA version, so expect the same.

That work was not repeated here, since nothing yet needs it. If a component
test is wanted, read the admin app's decisions.md first — the first three
steps are already solved there and can be copied.

---

## v1.15.0 · `c406ef8`

### Report bulk trash honestly instead of claiming success

**Decision:** render per-document outcomes for a bulk trash operation rather
than a single success banner.

**Reasoning:** trashing touches two stores — files on disk and rows in Mongo
— and either can fail independently. A single aggregate success hid partial
failures: documents stayed where they were while the UI said they had been
trashed. Clients then saw contradictory state and retried, which is how this
was reported in the first place.

**Tradeoff accepted:** the UI has to render partial outcomes, which is more
work than a banner. The honest version is harder to build and far less
confusing to use.

**Server-side counterpart:** folder-mangement v1.6.0 made the same change at
the API layer. The two were needed together — an honest API is no use behind
a UI that collapses the result.

---

## v1.14.0 · `a9c21d3`

### Mark sealed documents with a Sealed tag again

A regression: the Sealed tag had stopped appearing on documents that were
sealed. Restored.

**Why it matters more here than in the admin app:** this is the portal
clients see. A signed-and-sealed document that does not show as sealed looks
unfinished to the person who just signed it.

---

## Architecture

### Context only — no Redux, no React Query

**Decision:** state is React Context. The provider stack is `BrowserRouter →
ToastProvider → AuthProvider` and nothing else.

**Reasoning:** this app has a narrower job than the admin application — a
client views their documents, invoices, organizers and messages. There is
little cross-screen shared state to justify a store.

**Tradeoff accepted:** no normalised cache, so some screens refetch data the
previous one already had.

**Explicitly not copied from the admin app:** it runs Redux Toolkit, React
Query *and* Context simultaneously, with nothing documenting which owns
what. That is a cost, not a pattern. Adding a second state system here needs
a reason worth writing in this file.

### Document management is a separate implementation

`src/docs-management/` duplicates, rather than shares, the admin app's
document tree — about 5,300 lines across `DocsFolderTree.js` and
`FolderTreeView.js`.

**Why it is separate:** the two portals show different actions to different
audiences. Clients do not get the admin's full action set.

**The cost, and it is real:** a document fix in the admin app does **not**
reach here. When a document bug is reported, establish which portal it was
seen in before investigating — that has already cost a round of work in the
wrong application.

---

## Standing constraints

### No secret may appear in a `REACT_APP_*` variable

Everything prefixed `REACT_APP_` is compiled into the bundle. In this app
that bundle is served to the firm's **clients**, so the audience for any leak
is external. `DOCUSEAL_API_KEY` stays server-side in esignature-backend.

### `DISABLE_ESLINT_PLUGIN=true` in the build is a hazard

Set in `package.json` because the build otherwise fails on pre-existing lint
errors. It also suppresses `no-undef`, so an undefined identifier compiles
cleanly and fails at runtime.

### Capture the real exit code when building

Piping the build through `tail` reports `tail`'s exit status, always 0, so a
failed build looks successful.

---

## Known issues, not yet fixed

| issue | detail |
|---|---|
| `ProtecteRoute.js` is misspelled | Missing the `d`. Searching `ProtectedRoute` finds nothing. Internal, so renameable. |
| Duplicate env vars for one backend | `REACT_APP_AUTH_USER` / `REACT_APP_USER_LOGIN`, and `REACT_APP_PROPOSAL` / `REACT_APP_PROPOSAL_URL`. Two names for one target invites them drifting to different values. |
| Document code duplicated from the admin app | ~5,300 lines maintained separately. Fixes do not cross over. |
| `DISABLE_ESLINT_PLUGIN=true` | Suppresses `no-undef`; undefined identifiers reach production. |
| Hardcoded production URL fallbacks | Of the form `process.env.X \|\| "https://www.snptaxes.com/..."`. A missing variable silently targets production instead of failing. |
