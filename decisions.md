# Decisions

Why things were done the way they were. A diff shows *what* changed; this
records *why*, and what was rejected.

Newest first. Add an entry when a reader would otherwise ask "why was it done
this way?" — not for routine edits. Update it in the same commit as the code.

---

## 2026-12-25 · v1.53.0 · Chats & Tasks: message box no longer hides messages; attachments as file cards; readable bubbles · staging only

**Asked 2026-12-24 (client portal QA):** the input box overlapped the
messages, attachments had large gaps around them, and the chat looked
unprofessional. Reproduced with the QA harness (local build, all APIs faked)
before changing anything.

**Causes and decisions:**
- **Overlap.** The message box grows as the client types, and the
  conversation above shrinks, but nothing kept the newest messages in view,
  so they ended up behind the box. The whole editor (toolbar included) was
  also inside a 300px scroll box, where CKEditor's sticky toolbar could
  detach. Now only the text area scrolls (max ~6 lines, `.chat-composer` in
  index.css), the sticky toolbar is pinned in place, and a ResizeObserver on
  the box keeps the conversation at the bottom when the client was already
  there. If they had scrolled back to read older messages, it leaves them there.
- **Gaps around attachments.** Every bubble had `whitespace-pre-wrap`, and
  `buildFileHtml` writes each file as several indented lines, so those
  showed as blank lines and indents. Now only plain-text messages keep their
  whitespace. `src/lib/chatHtml.js` tidies editor HTML at display time, so
  messages sent before this look right too (stored data is not touched). New
  attachments are also saved on one line (`oneLine`).
- **File cards.** An attachment link ("📎 name (size)") is shown as a card
  with a file icon, name (shortened if long) and size. Only http(s), blob and
  relative links are kept on a card. A `javascript:` link becomes a plain
  card with no link. Names are set as text, never markup. Image attachments
  and ordinary links are unchanged.
- **Readability.** Bubbles: rounded-2xl, leading-relaxed, a little more
  padding. Width 88% on phones, 75% from sm and 65% from lg. Tight spacing
  within one sender's run, 12px between senders. Paragraph, list and link
  styles for editor HTML (Tailwind's reset had removed them). On touch
  screens the always-visible reply buttons are plain icons, not white circles.
- **Chat toolbar.** `TextEditor` takes `variant="chat"` (UpdateChat,
  NewChat): emoji, attach, bold, italic, underline, lists and link, with
  overflow into "⋮" rather than a second row (`src/TextEditor/toolbars.js`).
  Everywhere else keeps the full toolbar. The text area uses the page font.
- **Dark mode (found while checking).** Typed text in CKEditor stayed
  near-black, almost invisible on the dark box, in every editor. It now uses
  `--foreground`.
- The GPL "Powered by CKEditor" badge cannot be removed. It is placed inside
  the box's corner instead of across its border.

**Not changed:** the admin chat screen; sending, replies, edit/delete, tasks,
polling; stored messages. **Pre-existing, not fixed here:** message HTML is
still injected without sanitising (CLAUDE.md wants html-react-parser +
sanitize), which needs its own change on both portals.

## 2026-12-17 · v1.52.0 · Sign-in screens: larger SNP logo, no white tile · staging only

**Decision:** `BrandMark` (login-signup/AuthShell.jsx, used on the navy panel
of Sign in, Forgot / Reset password and Activate) shows the logo alone:
64px tall on phones, 80px from 1024px wide, from a new
`Images/snplogo-trimmed.png` - the transparent logo cropped to its own edges.

**Why:** asked 2026-12-17: the logo was too small and sat on a white tile.
The old file was 329x153 with empty margin all round, shown at 36px, so the
logo itself was about 26px tall. The tile was added for "dark lettering", but
the logo is blue and orange on a transparent background and reads on navy.

**Kept:** the original `snplogo-removebg-preview.png`, which other screens may
use; the panel layout.

## 2026-12-16 · v1.51.0 · One US date format everywhere (as admin v1.112.0) · staging only

**Problem:** a few client screens showed dates in the viewer's computer
format (16/12/2026 on an Indian or UK PC): the Billing invoice list date,
Settings dates, "Signed on" in the proposal window, the chat message hover
time, the document approval date and the calendar's month list. Payments
showed "Dec-16-2026".

**Decision:** the same helper as the admin portal, `src/lib/usDate.js`
(`formatUSDate` 12/16/2026, `formatUSDateTime` 12/16/2026 3:05 PM,
`formatUSMonthDay` Dec 16). Labels that were already explicit "en-US"
(e.g. "Dec 16, 2026") are kept.

**Kept exactly as before:** the local day shown, values sent to the
servers, number formatting.

**Guard:** `src/lib/usDateGuard.test.js` (as admin, plus an `undefined`
locale rule) fails if a screen goes back to a computer-format or day-first
date. Commented-out lines are ignored.

---

## 2026-12-15 · v1.50.0 · Organizer window on theme colours; signature ink light on dark · staging only

**Organizer window.** It had not been reskinned yet: a fixed `bg-white` panel
and `text-gray-*` labels. On dark mode, text with no colour of its own (the
section title, plain editor text, radio/checkbox options, dropdown text)
took the theme's light colour and was white-on-white. In the live render
code, the fixed neutrals now map to theme tokens:
- `bg-white` → `bg-card` (panel) or `bg-background` (fields)
- `text-gray-700/800` → `text-foreground`
- `text-gray-400/500/600` → `text-muted-foreground`
- `border-gray-*` → `border-input` / `border-border`
- `bg-gray-*` → `bg-muted`

Light mode stays close to before (labels slightly darker, fields on the page
grey). Text Editor blocks go through `markInkForDarkMode` (v1.49.0), so inline
black text stays readable. This is not the full reskin to the design; that
is still to come.

**Organizer render loop (found while testing).** The effect that tracks visible
sections depended on `previousVisibleSections` and stored a new array on
every run. It re-ran forever, so the open window re-rendered non-stop (CPU and
battery; the first test hung on it). It now keeps the previous array when the
visible section ids are unchanged. The value it fed (`sectionsToClear`) is
already unused, so behaviour is unchanged.

**Signature in dark mode.** A drawn signature is black ink on a transparent
PNG, so it was invisible on dark. Only the display is inverted
(`dark:invert`): the saved image under its card, and the drawing pad while
signing. The stored signature stays black, so PDFs, the firm's side and light
mode are unchanged. We considered switching the pen to white on dark, but that
would save white ink, which disappears on white PDFs.

---

## 2026-12-15 · v1.49.0 · Proposal text readable in dark mode; plain message for a missing signature request · staging only

**Proposal text in dark mode.** The proposal intro and terms are HTML from the
firm's editor, with inline colours, mostly `color: rgb(0,0,0)` or near-black.
On the dark theme that text disappeared. `lib/darkSafeHtml.js` checks each
inline colour and tags text whose relative luminance is under 0.1
(`data-ink="dark"`) and highlight backgrounds over 0.7
(`data-ink-bg="light"`). `index.css` overrides only those, and only under
`.dark`. Light mode is unchanged, and deliberate colours such as editor red
(0.17) keep their colour. We considered stripping every inline colour, but that
would lose the firm's deliberate colours. The HTML is parsed with `DOMParser`
(an inert document), not a detached `div`, because `innerHTML` on a div
would load images and run their `onerror` handlers.

**Missing signature request.** If a document's `esignRequestId` points at a
record the e-sign service no longer has, `/signature/byid/:id` answers 404.
The Documents page now shows an info toast, "This signature request is no
longer available.", asking the client to contact the firm, instead of the
error "Error loading signature request.". Home does the same, and when it
builds its pending list it logs a warning instead of an error (those
documents never showed in that list). Other failures still show the
original error. The browser still prints its own 404 line for the request;
only the server data can stop that.

---

## 2026-12-15 · v1.48.0 · Toasts top right; no scrollbar beside the Billing tabs · staging only

**Toasts.** The user wants toasts at the top right. sonner (`components/ui/sonner.jsx`)
defaulted to bottom right; it is now `top-right`, 76px down (under the 64px
top bar, so the account menu stays visible), 16px in; 72px / 12px on phones.
The older `hooks/useToast` container was already top right but sat over the
top bar (`top-4`); it moved to the same 76px.

**Billing scrollbar.** The tab bar has `overflow-x-auto` (scrolls sideways on
phones) and each tab sits 1px over the divider (`-mb-px`). That 1px counted
as vertical overflow, and an `overflow-x` of auto makes `overflow-y` auto too,
so Windows browsers drew a scrollbar beside the tabs. Added
`overflow-y-hidden`. No other tab bar has this combination.

---

## 2026-12-15 · v1.47.0 · Loading skeletons on every page · staging only

**What.** The user asked for skeleton loading on every page ("missing in
billing, chats, proposals"). Checked each page with every data request held
open (QA harness `HOLD=`), on live staging:
- Already had one: Home, Documents, Organizers, the Proposals list, the Chats
  list. Proposals needed nothing (its window uses the list's data).
- Billing › Invoices said "No invoices found" until the list arrived; Trash
  said "Trash is empty."; an opened chat said "Chat" / "No messages yet" /
  "No tasks assigned". All three now show a skeleton until the first answer.
- Billing › Payments showed "Loading..." text, Settings a spinner (after a
  blank first frame): both now show skeletons in the page's own shape.
- Chats list, Payments, Settings: `loading` now starts true when there is an
  account, so the first paint is the skeleton rather than an empty state.

**How.** `components/page.jsx` gained `TableSkeletonRows` (placeholder rows
for a table) and `LoadingNote` (role=status, e.g. "Loading invoices", for
screen readers; the skeleton is aria-hidden). A failed request also ends the
loading state, so a page never stays grey for ever. Auto refreshes stay
silent (no skeleton), as before.

**Found, not fixed:** `Payment.js` calls `isInvoiceOverdue`, which is not
defined (lint no-undef); with any invoice the summary fetch throws and is
caught. Its result is not shown anywhere today. `Payment.js` also fetches
payments twice on load (two effects).

---

## 2026-12-15 · v1.46.0 · Documents windows in the design · staging only

**What.** The Documents page's windows now follow the design
(`pms-client-design` `NameModal`, `MoveModal`, `UploadModal`,
`ApprovalModal`, `DisapproveReasonModal`): New folder, Rename, Upload files,
Upload folders, Move, Review and approve (two steps), Review and sign, and the
invoice window for a locked document. New pieces: `FolderPicker.jsx` (the
design's radio folder picker, by path), `ApprovalWindow.jsx`,
`drawers/nameRules.js`, and `OverlayWindow` in `DocumentsExplorer.jsx`.

**Kept, unchanged:** every request and payload (`createFolder`, `renameItem`,
`uploadFile`, `uploadFolderZip` / `uploadMultiFolderZip`, `moveItem` /
`bulkMoveItems`, `updateApprovalStatus` + `updateStatus`, DocuSeal's
`onComplete`, `PayInvoice onPaid`); the upload limits (50 MB a file, no audio
or video; 500 MB a folder selection in 40 MB batches); all of the folder
upload's reading, checking, zipping and retry logic (v1.20.0), moved over
line for line. File names stayed (`CreteFolderDrawer.js` etc.) so imports and
tests did not move.

**Two kinds of window, on purpose.**
- Our own controls (New folder, Rename, Upload, Move, Move to Trash) use the
  Radix `Modal`: focus is kept inside and the page behind can't be clicked.
- Windows holding someone else's content (the approval preview iframe,
  DocuSeal's signing form, the payment form) use `OverlayWindow`, which looks
  the same but has no focus trap: DocuSeal and the PDF viewer open pop-ups of
  their own, and a trap fights them. Escape is left to the signing form and
  to the payment form while it is open.

**Changed on purpose:**
- Disapproving is a second step with quick reasons ("Some figures look
  wrong", ...) and details; at least 10 characters in all, at most 500 typed.
  The reason sent is the reasons picked plus the details, as one sentence.
- A failed approve / disapprove now says so and keeps the window open (it
  only went to the console). Success says so too.
- Sealed folders can't be chosen as a destination anywhere. (Before: New
  folder and Upload file let you pick one and the server refused.)
- Upload files: choosing again adds to the list, each file can be removed,
  and refused files are listed in the window instead of one `alert()` each.
  Files can also be dropped on the box.
- Move is disabled when everything chosen is already in that folder.
- Names: empty, `\ / : * ? " < > |`, `.` and `..` are caught before the
  request. A duplicate name is still the server's call, and its reason is
  shown as it gives it.
- Windows opened from a ⋮ menu open on the next tick, as Delete did in
  v1.45.0 (a dialog opening as the menu closes fights it for focus).

**Bugs fixed** (each has a test that failed on the old drawers):
4. New folder, Upload file and Upload folder offered the firm's shared folder:
   their filter looked for "firm documents shared with client", but the folder
   is "Firm docs shared with client". The picker now hides it by the same
   check the page uses (`isFirmFolder`).
7. Move for a single item re-rendered for ever: `selectedPaths = []` made a new
   array each render and an effect copied it into state. Found by the new
   tests (they hung). The items to move are now computed, not copied. This bug
   is on production too (Move from a ⋮ menu).
8. Disapproving sent the page's `cancelReason` state to `updateStatus`, not
   the reason passed in. Same text in practice, but only because the old
   dialog happened to fill that state.

**Removed from these files:** `react-icons`, `hooks/useToast`, the `<dialog>`
element, the hand-built backdrops and slide classes.

**Not done here:** Trash page (next PR). The design's in-app signature
(typed name) is not used: signing stays with DocuSeal.

---

## 2026-12-15 · v1.45.0 · Documents in the design's folder explorer · staging only

**What.** `/document` (`docs-management/DocsFolderTree.js`) now has the
design's layout (`pms-client-design` `FolderExplorer` + `Documents`): a folder
tree on the left, breadcrumbs, a list / grid switch, and a "Waiting for your
approval or signature (n)" panel above it. The user chose this over the
expandable table kept on 11 Dec ("Sidebar + grid switch", "Yes, add it").
New pieces: `docs-management/DocumentsExplorer.jsx` (presentation only) and
`lib/docsTree.js` (pure tree helpers, unit tested).

**Kept, unchanged:** every request and payload (list, view audit, New-tag
removal, approval, DocuSeal signing, invoice lock + inline PayInvoice, trash,
bulk trash/move/download, rename/move/upload drawers); the per-item menu rules
(top-level folders only "Create New Folder"; sealed items readable but not
changeable; nothing changeable in "Firm docs shared with client", whose files
only download); `?folder=` links (now open that folder); real links on file
and folder names (PMS-109); the 5 s auto refresh, paused while anything is
open; the approval, cancel, signing and invoice windows (restyled in the next
PR).

**Changed on purpose:**
- One folder at a time instead of a tree that expands in place. Selection is
  per open folder and clears when another folder opens. A folder's checkbox
  selects the folder, not every item inside it (the server moves, trashes and
  zips a folder with its contents anyway).
- Toolbar New folder / Upload start in the open folder (at the top level, in
  "Client Uploaded Documents"). They used to start in whatever item's menu was
  opened last. Inside the firm's folder or a sealed one the toolbar shows
  "Read only" and a notice instead.
- Status words from the design: Needs signature / Needs approval / Needs
  payment / Signed / Approved / Disapproved / Paid / Partially signed (n/m).
- `alert()` / `confirm()` → sonner toasts and a "Move to Trash?" dialog.
- Loading skeleton; "We couldn't load your documents" with Try again (it used
  to say "Loading folder data..." for ever); empty-folder states.
- Grid view has no checkboxes (as in the design); select in list view.

**Bugs fixed** (each has a test that failed on the old page):
1. "Upload Folder" in a folder's menu called `setFolderUploadDrawerOpen`,
   which does not exist - the click threw.
2. A bulk move refreshed the tree without the account id.
3. The page defined an inner component on every render, so any state change
   (a toast, `setError`) remounted it and lost the open folder and selection.
4. (v1.46.0: the drawers' firm-folder name check)
5. Select all ticked every item in the tree, sealed and firm ones included.
6. A plain document waited for the New-tag removal and the view audit before
   `window.open`, so the popup blocker could stop it. It now opens first.

**Removed from this page:** `@mui/icons-material`, `@heroicons/react`,
`@headlessui/react`, `react-icons`, `axios` (unused here), `hooks/useToast`.
Not uninstalled: other files still use them.

**Found while testing:** opening the Trash dialog in the same render as the
Radix menu closes made the two fight over focus (jsdom hung). The dialog now
opens on the next tick. Checked in a real browser: the page is clickable
again after Cancel.

**Not done here:** drawers and dialogs in the design (next PR, with bug 4);
Trash page (PR after). "Lock" is still one-way, as before.

---

## 2026-12-15 · v1.44.0 · Chats & Tasks in the exact design · staging only

**Decision:** Chats & Tasks follows pms-client-design exactly: full-height
panes (chat list, conversation, tasks), WhatsApp-style bubbles, 16px text,
light and dark. Behaviour and API calls are unchanged; tests written against
the old screen pass unchanged on the new one.

- **Kept from the old screen (the design lacks them):** the rich-text editor
  (CKEditor, with attach file, emoji and shortcodes), the New Chat drawer, the
  5-minute edit/delete window, "Edit expired", read ticks, the 15 s refresh,
  "completed client tasks" posted when the last task is ticked.
- **Left out of the design (no server support):** reactions, Undo after delete,
  task due dates, chat search (left out on 10 Dec too).
- **Changed on purpose:** Edit happens in the message box (design) instead of a
  dialog. The open chat is kept in the address (`?chat=<id>`), so a refresh
  keeps it open; `/updatechat/:id` from Home redirects there.
- **Toasts move to sonner** for this screen (the migration rule). `<Toaster />`
  is mounted once in index.js; `ui/sonner.jsx` takes light/dark from
  AppearanceContext instead of next-themes (which was imported but never
  installed). Other screens keep `useToast` until they are migrated.
- **CKEditor is lazy-loaded** through `components/RichTextEditor.jsx`: the main
  bundle is about 413 KB smaller. Its colours now come from the theme tokens
  (CSS variables in index.css), so it is dark in dark mode.
- **New packages (approved 2026-12-15):** `sonner`, `@radix-ui/react-dropdown-menu`
  2.1.16 and `@radix-ui/react-checkbox` 1.3.3, pinned exactly. *Rejected:* their
  2026 releases, which import `@radix-ui/utils/...` sub-paths that CRA's Jest 27
  can't resolve (the test suite fails to load).
- **Reply quotes are plain text** (decoded from the HTML) instead of HTML cut at
  100 characters, which could break the markup.
- **Not fixed here:** message HTML is still inserted without sanitising (needs
  DOMPurify, not on the approved list); the editor's emoji and shortcode pop-ups
  keep their own inline colours.

---

## 2026-12-15 · docs only · Migration guide (CLAUDE.md) and progress tracker (MIGRATION.md)

**Decision:** the move to the new design (C:\NewClientDesign\pms-client-design)
is governed by CLAUDE.md in the repo root, and tracked screen by screen in
MIGRATION.md. No app code changes, so no version bump.

- **Design is the source of truth for the look; this repo for behaviour.**
  The design runs on mock data, so its data/ folder and fetch calls are never copied.
- **MUI and material-react-toastify go, screen by screen.** When a screen is
  migrated, its MUI components become shadcn/Radix components from
  components/ui/ and its toasts move to sonner. A screen is not done while it
  imports either. They are uninstalled only when nothing imports them.
  *Rejected:* removing MUI in one go (about 61 files): too large to review or roll back.
- **axios stays** (services/api.js). *Rejected:* rewriting calls to native fetch
  to match the design; that changes no UI and risks the real API layer.
- **React 19 waits for explicit approval.** Today's screens stay on React 18.
- **Safety rules lead the file:** staging only, no pushes to main, nothing
  destructive, no real emails or payments while testing, never print secrets.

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

## 2026-12-12 · v1.40.0 · Home fills big monitors · staging only

**Problem (user, 12-12, 1920px monitor):** still a lot of whitespace. The
prototype's frame stops at 1440px (2xl), leaving ~270px empty each side at
1920px and ~560px at 2560px.

**Decision:** below 1536px nothing changes (exactly the design). From 2xl
(≥1536px) the Home frame grows to 1760px with 40px sides, and to 2080px from
2240px; the Recently completed column widens 320 → 380px. At 1920px the
margins are 120px, and long invoice/document rows fit on one line.

**Rejected:** full width with no cap - lines get too long to read on
ultrawide screens; more columns of cards - the design's 2-column section
grid is kept.

---

## 2026-12-12 · v1.39.0 · Home sizes as the prototype · staging only

**Problem (user, 12-11):** Home's cards were not the design's size and the
page had a lot of whitespace.

**Measured against the prototype's own build at 1440px** (same dummy data,
headless Chrome): design content 1176px wide (max 1240 + 32px sides), cards
222×122, 40px above the title, 32px between header / cards / sections, 16px
base text, and side-by-side section cards stretched to equal height. Home was
1216px wide (`page-container`, max 1280), 24px gaps, 14px text, and each card
kept its own height (`items-start`), which left the holes.

**Decision:** Home only (one page at a time): its wrapper is now the design's
`<main>` frame (`max-w-[1240px] px-4 sm:px-8 py-6 sm:py-10 gap-6 sm:gap-8
2xl:max-w-[1440px]`) with `text-base`; the section grid no longer has
`items-start`; section titles are `text-base`. After: title, cards and
sections line up with the prototype in light and dark.

**Why `text-base` on the title and not just removing the size:** index.css
still has global `h2 { text-3xl }` (old pages rely on it), which the
prototype doesn't have, so an unsized `<h2>` came out at 30px.

**Not changed:** the 14px body font and `page-container` used by the other
pages; they get the same frame when each page is done. The right column still
ends after "Recently completed" ("Your accountant" was left out on purpose).

---

## 2026-12-12 · v1.38.0 · activation email logo · staging only

**Decision:** `public/email/snp-logo.png` - the SNP logo (from
`src/Images/snp.png`, white space cropped) at a fixed address,
`<CLIENT_URL>/client/email/snp-logo.png`.

**Why:** the new activation email (mail-service v0.20.0, design from
SNP_PMS_Activation_Email_Templates-v3.pdf) shows the logo. Email needs an
image at a stable public https address; `src/Images` files get hashed names
at build time. Served by the client portal so it comes from the same site as
the activation link. Nothing in the app uses it.

---

## 2026-12-11 · v1.37.0 · Home exactly as the prototype (except "Your accountant") · staging only

**Decision (user, 12-11):** Home follows the prototype exactly, apart from the
"Your accountant" card. The user chose: count cards **display only** (no
links), "Recently completed" **from existing data**, Quick Links / Balance /
Contact Info **removed**, Work in Progress **kept** full width.

- **Count cards** (`components/home/HomeSummary.jsx`): Chats unread, Invoices
  due (sum of balances: `balanceDueAmount`, else total less paid), Proposals to
  sign, Organizers to finish, Documents to sign or approve. No extra requests:
  each Home list reports its numbers through an `onSummary` prop once loaded; a
  card shows a placeholder until then. The header shows "N things need your
  attention" once all five are known, "You're all caught up" at zero.
- **Recently completed** (`components/home/RecentlyCompleted.jsx`): the
  portal keeps no activity history, so it combines what the Billing, Proposals
  and Organizers pages already load, with the same calls: paid invoices
  (`lastPaid`), signed proposals (`signedAt`), completed organizers
  (`updatedAt`); newest five. Each list fails on its own.
- **Sections** use the prototype's titles and lines: Chats ("Reply"),
  Invoices ("N unpaid"; "Invoice # n · description", sent date, amount already
  paid, balance on the right), Organizers ("N to finish"), Documents; proposal
  and organizer rows show their sent date when there is one.

**Not copied, because the data does not exist:** "N due this week" and due
dates (invoices, proposals and organizers carry no due date), organizer
progress ("42% done") and progress bars. Greeting keeps the account name.

**Tests:** `homeLists.test.js` - Home test updated (no Quick Links); new: the
cards' numbers and total from the lists, that the cards hold no link or button,
Recently completed on Home, and `buildRecentlyCompleted` (finished only,
newest first, max five). Full suite 347/348 (known `brandAssets.test.js`).

---

## 2026-12-11 · v1.36.0 · new client design: Documents and Trash in full · staging only

**Decision:** Documents now uses the prototype's look throughout, light and
dark: page title "Documents" with the prototype's description; one explorer
card whose toolbar (sticky under the top bar, as the old header was) holds
"All folders", Synced, Trash, New folder, Upload folder and Upload file -
the same four actions and handlers as before, moved from the old header card;
the prototype's table header; amber folder icons and coloured file-type tiles
(`docs-management/docStyles.jsx`, copied from the prototype's
FileTypeIcon); status chips, "Sealed" and the row menu in the prototype's badge
and menu styles; muted dates and a small avatar for "Uploaded by". The five
side panels (New folder, Upload file, Upload folder, Rename, Move) become the
prototype's centred dialogs - their outer box's classes only. The page's own
dialogs (approval viewer, cancel reason, invoices, signing) get the design's
surfaces, borders, text colours and sizes. Trash gets a page title, the
60-day notice as an amber strip, and the design's empty state.

**Kept, although the prototype differs:** our expanding tree table, columns
(Status, Uploaded, Uploaded by), checkboxes, bulk bar, drag and drop and
upload-folder - the prototype's folder sidebar, breadcrumbs and grid view would
change how the page works, so they were not copied.

**How "no behaviour change" was checked:** the five panels and the
rest of `TrashedDocs.js` outside its frame are class-only (old and new files are
identical with every className removed). `DocsFolderTree.js` differs only in:
the file-icon function (now `FileTypeIcon`), colour props/inline colours
removed, menu icon colour strings, and the header buttons moved into the
toolbar with the same onClick handlers. Full suite 342/343 (known
`brandAssets.test.js`). Screenshots on fake data (tree expanded, every status
chip, the dialogs, Trash) at 1440/1024/375 px in light and dark.

---

## 2026-12-11 · v1.35.0 · new client design: Home layout as in the prototype · staging only

**Decision:** Home now follows the prototype's layout: page title with an
"Upload documents" button (a link to Documents), then Chats & Tasks full width,
then Billing, Proposals & ELs, Organizers and Documents in two columns, with the
320px right column. As in the prototype, a category with nothing pending still
shows, marked "All done" with a short line ("No unpaid invoices." etc.), instead
of disappearing. It shows only after its list has loaded, so it never flashes
"All done" while loading and stays hidden if the list cannot be loaded (as
before). Chat rows get the sender's initials and the message in quotes; Pay
becomes an outline button as in the prototype. The "Waiting for action /
Priority items" line (not in the prototype) is gone.

**Kept although not in the prototype:** Work in Progress (now plain rows in the
design's row style, full width at the top) and the right column's Quick Links,
Balance and Contact Info - they are real features of the portal.

**Not added (user, 12-11: no features or cards the portal does not have):** the
prototype's count cards, "16 things need your attention · 5 due this week",
"Your accountant" and "Recently completed".

**Tests:** `homeLists.test.js` updated for the two intended changes (quoted
preview; empty Organizers shows "All done"), plus a test that a failed load
still shows nothing.

---

## 2026-12-11 · v1.34.0 · new client design: dark mode · staging only

**Decision:** The user asked (12-11) for the design to match the prototype
exactly, including its dark mode, without adding features or cards the portal
does not have. This step adds the design's light/dark switch: a moon/sun button
in the top bar (as in the prototype's header) that toggles the `dark` class on
`<html>`; the dark colour set was already in `index.css` from phase 1.
`context/AppearanceContext.js` keeps the choice in `localStorage`
(`client-portal-appearance`, same key as the prototype), and a small script in
`public/index.html` applies it before the page paints so there is no light
flash. MUI pieces (drawers, dialogs, menus) get a matching MUI theme: MUI's
default in light mode, so light mode looks exactly as before.

**Default is light, not "system" as in the prototype:** some inner screens still
have hard-coded light colours (Documents rows, the chat message box, dialogs
not yet restyled). Until each page's design pass is done, nobody should land in
a half-dark portal without choosing it. Switch the default to "system" once all
pages are done.

**Left out:** the prototype's Settings appearance panel (font choice, number
alignment) - features the portal does not have.

**Tests:** `context/appearance.test.js` (5): default light, toggle and save,
saved choice applied, corrupt value ignored, system follows the device.

---

## 2026-12-10 · v1.33.0 · new client design, phase 4 (Documents) · staging only

**Decision:** Documents (`docs-management/DocsFolderTree.js`) and Trash
(`TrashedDocs.js`) get the design's frame by changing class names only: the
standard page width and spacing on a plain background, a flat header card
(title, description, Create Folder in blue; Upload File, Upload Folder and
Trash as outline buttons, Trash in red text), the bulk-selection bar in a light
blue tint, and the explorer as a flat card with a grey table header in small
uppercase. The sticky header keeps its position under the top bar.

**Why class names only:** this is the largest and most fragile page (uploads,
drag and drop, folder tree, approvals, signing, bulk actions). Rebuilding its
markup would risk behaviour, so no element, handler, text or condition was
added, removed or moved.

**How "no behaviour change" was checked:** for both files, every
`className="..."` and ``className={`...`}`` was stripped from the old and new
versions and the rest compared: identical. The full test suite (including the
existing documents tests) gives the same result as before (one known failure in
`brandAssets.test.js`, unrelated, fixed on the PMS-116 branch). Screenshots at
1440, 1024 and 375 px on fake data were compared before and after.

**Left out:** the folder-tree rows, menus, upload drawers and dialogs inside the
page keep their current look.

---

## 2026-12-10 · v1.32.0 · new client design, phase 4 (Chats & Tasks) · staging only

**Decision:** As in the design, the thread list and the open conversation
share one card (list on the left, conversation and Client Tasks on the right;
stacked on phones), with the design's page title and a blue New Chat button.
Threads are buttons with an icon tile, subject, time, last message, an unread
pill and "Chat with ...". With nothing open, the right side shows the chat-wall
"No conversation selected" placeholder. In `UpdateChat.js` only class names
changed: no second frame when it is embedded in the card, the chat-wall
background, the design's in/out bubble colours (blue for "You" instead of
green), white date chips, and Send / Save Changes / reply markers in `primary`
(they used `accent`, which became grey-blue with the phase 1 colours).
`NewChat.js`: its Create button likewise moves from `accent` to `primary`.
Fetching, mark-as-read, refresh, editing, replies, uploads and tasks are
untouched.

**Left out:** the design's chat search box (new behaviour) and its
list-or-chat switching on phones (the page keeps stacking both).

**How "no behaviour change" was checked:** `pages/Chat&Tasks/chatTasksPage.test.js`
(5 tests) passed on the old page, then unchanged on the new one.

---

## 2026-12-10 · v1.31.0 · new client design, phase 4 (Organizers) · staging only

**Decision:** As in the design, organizers are a two-column grid of cards
(name, status badge, date, then "Open organizer" - or a lock and "Sealed" for
sealed ones) instead of a table. A card is a button that opens the same
`OrganizerDialog` as the old row; closing refetches as before. The design's
progress bar and "n of m questions answered" are left out - the list API does
not return those counts. Fetching and auto refresh (paused while an organizer
is open) are untouched; `OrganizerDialog.js` is not touched.

**How "no behaviour change" was checked:** `pages/Organizers/organizersPage.test.js`
(4 tests) passed on the old page, then unchanged on the new one.

---

## 2026-12-10 · v1.30.0 · new client design, phase 4 (Proposals & ELs) · staging only

**Decision:** As in the design, the list is split into "Waiting for your
signature (n)" (status Pending or Partially Signed) and "Signed & past"
(everything else), one row per proposal: name, status badge, date, and
"Review & sign" or "View" on the right. The whole row is a button that opens
the same `ProposalPreviewDialog` as before; closing it refetches as before.
The table header row (Proposal Name / Status / Date) is gone - each row
carries the same three things. Only markup and the status colours changed;
fetching, auto refresh (paused while a proposal is open) and the dialog are
untouched. `ProposalPreviewDialog.jsx` (the signing flow) is not touched.

**How "no behaviour change" was checked:** `pages/Proposals/proposalsPage.test.js`
(5 tests) passed on the old page, then unchanged on the new one.

---

## 2026-12-10 · v1.29.0 · new client design, phase 4 (Billing) · staging only

**Decision:** Billing follows the design: page title, then one card with the
Invoices / Payments tabs along its top edge and the tab's table inside
(`Billing.js` draws the title and card; `Invoice.js` and `Payment.js` now draw
only their table). Money columns are right-aligned, statuses are `Badge`
variants with the same text, empty tables use `EmptyState` with the same
wording. Only markup changed: fetching, auto refresh, selection, Pay Invoice
(→ `/payinvoice` with the same state), the row menu (View / Download / Print,
PMS-116 rules) and the view dialog are untouched.

**Small visible changes:** the Invoices tab is also highlighted at `/billing`
(it already showed the invoice list there, with no tab marked); checkboxes
and the row menu button got accessible names.

**How "no behaviour change" was checked:** `pages/Billing/billingPages.test.js`
(8 tests) passed on the old pages, then unchanged on the new ones; the
existing `payInline` / `payInvoiceOptions` tests still pass.

**Not touched:** `PayInvoice.js` (the payment-link page, also embedded in the
PMS-38 dialogs) and `InvoiceViewDialog.js`.

---

## 2026-12-10 · v1.28.0 · new client design, phase 4 (Settings) · staging only

**Decision:** Settings takes the design's layout - page title, a profile
banner (photo, name, "Signed in", email · account), then the Personal Details
and Account Details panels - using the design's shared `PageHeader` /
`SectionHeading` (`src/components/page.jsx`, copied from the design) and the
`ui` Button / Input / Label / Badge. Only the returned markup changed; the
fetches, auto refresh, edit form state and the contact update are the same.
`ProfilePictureUpload` only got a smaller avatar (80px, was 120px) and a round
edit button; its upload logic is untouched.

**How "no behaviour change" was checked:** `pages/settingsPage.test.js` (7
tests) passed on the old page, then unchanged on the new one.

**Left out (as agreed):** the design's Reminders switches, Theme and Font
panels, and its "Your accounts" list - the portal has no backend for the
first three, and account switching already lives in the top bar.

---

## 2026-12-10 · v1.27.0 · new client design, phase 4 (Home) · staging only

**Decision:** Home follows the design's layout - a card per category (icon
tile, title, count line, "View all"), rows with a labelled action button on
the right - built once in `src/components/home/HomeSection.jsx` and used by
`OrganizersList`, `BillingList`, `ChatsList`, `ProposalsList`,
`ClientFacingJobs` and the pending list in `DocuSealMultiSigner`. Only the
returned markup changed in each; fetching, auto refresh, click handlers, the
PMS-38 locked-document pay dialog and every dialog are as before.
`QuickLinks` keeps its content (Quick Links, Balance, Contact Info, New Chat
modal); only its card frame and header changed, and the extra card Home used
to draw around it is gone.

**How "no behaviour change" was checked:** `homeLists.test.js` (14 render
tests) was written and run against the *old* Home components first - all
pass - then unchanged against the new ones - all pass. It covers what each
list fetches (with which account), what it shows, and what a click does
(opens the organizer / proposal dialog, marks a chat read and opens it,
billing's straight-to-pay vs. pay-inside-a-dialog when the invoice locks a
document, refetch after a dialog closes).

**Small visible changes, on purpose:**
- Each row is now a real `<button>` (it was a clickable `<div>`), so it can
  be reached with Tab and opened with Enter. Same handler, same target.
- Billing rows read "Invoice # INV-…" with the amount on the right and a
  "Pay" button, instead of "Pay Invoice $…" over "# INV-…". Same data.
- "View all" links on each card go to that category's existing page
  (`/organizers`, `/billing`, `/chatstasks`, `/proposalsels`, `/document`) -
  the same places the top bar already links to.
- `DocuSealMultiSigner` drew an empty `<div>` when nothing was pending; it
  now draws nothing, so it does not leave a gap in the card grid.

**Left out (as agreed for the whole refresh):** count cards at the top of
Home, pending-count badges, the design's Upload button in the header, dark
mode.

**Found, not fixed (outside this change):** a local build with ESLint on
fails on two undefined names already on staging - `setFolderUploadDrawerOpen`
(`docs-management/DocsFolderTree.js:1464`) and `isInvoiceOverdue`
(`pages/Billing/Payment.js:66`). `npm run build` sets
`DISABLE_ESLINT_PLUGIN=true`, so the deploy still builds; each would throw
when its line runs.

---

## 2026-12-10 · v1.26.0 · new client design, phase 3 (sign-in screens) · staging only

**Decision:** Sign in, Forgot password, Reset password and Activate account
(the four routed sign-in screens) take the design's split layout - navy brand
panel, form on the right, a compact navy bar on phones - through one shared
`src/login-signup/AuthShell.jsx`. In each file only the returned markup was
replaced: everything above it (state, validation, API calls, toasts,
redirects and their delays) is byte-for-byte the same, and so is the
commented-out old copy at the top of each file.

**How "no behaviour change" was checked:** `signInScreens.test.js` (16
render tests) was written and run against the *old* screens first - all
pass - and then unchanged against the new ones - all pass. It drives each
screen by placeholder and button text and checks the API calls, messages
and where it navigates.

**Kept on purpose:** the portal's own wording (no new marketing lines such as
the design's "bank-level encryption" claims); the SNP logo, on a white tile
so its dark lettering reads on navy; the browser's own email check on submit
(no `noValidate`); the choose-account dialog after sign-in (the design uses a
separate page) with Cancel, Continue and backdrop-click as before.

**Not touched:** `AccountSelectPage.js` and `Signup.js` - neither is routed
or imported anywhere.

**Found, not fixed (behaviour, out of scope):**
- Reset password → "Request New Reset Link" links to `/client/forgot-password`;
  with the router's `/client` basename that becomes `/client/client/...`
  and shows a blank page.
- Activate account → an expired link shows only the error, with no way back
  to sign in or to ask for a new link.

---

## 2026-12-10 · v1.25.0 · new client design, phases 1–2 · staging only

**Decision:** bring the new client design (`C:\NewClientDesign\pms-client-design`,
a React 19 + shadcn prototype on sample data) into this app as a **reskin**:
markup and Tailwind classes change; API calls, context, hooks, routes and
behaviour do not. Copying the prototype's app over was rejected: every
screen in it reads sample data (`src/data/*`), and it carries a placeholder
brand ("Harbor Client Portal").

**Phases** (each to staging and QA before the next): 1 colours/fonts/shared
components · 2 top bar and page frame · 3 sign-in screens · 4 pages one at a
time (Home, Settings, Billing, Proposals, Organizers, Chats & Tasks, then
Documents last) · 5 release. This entry covers 1 and 2.

**Left out on purpose (user, 2026-12-10)**, because each would be a feature,
not a look:
- the design's in-browser bank-account payment form — Pay Invoice stays on
  Option B (the firm's payment page, v1.23.x/v1.24.0);
- dark mode and the Settings appearance panel (theme, font, number style) —
  the dark colour values are in `index.css` but nothing switches them on;
- pending-count badges on the menu and Home's count cards — they need totals
  the app does not load at that level.

**Kept from this app, not taken from the design:** the SNP logo; the fixed
64px bar with `pt-16` (Documents' sticky toolbar depends on it - the design
uses a sticky header); body text at 14px and the heading base styles (every
page relies on them - revisit page by page in phase 4); the success/warning
colours and the existing utilities; "Settings"/"Logout" wording; all
accounts listed in Switch Account with the open one marked Active (the design
lists only the others); React 18 and lucide 0.546 (no upgrades).

**One new package:** `tailwindcss-animate` (dev). The app already used its
`animate-in`/`fade-in-0` classes in dialogs, tooltips and the document
context menus, where they did nothing; they now animate as written. No Radix
dropdown package was added: the account menu stays the app's own
click-outside menu, restyled, with Escape added.

**Render tests are possible again:** `Navbar.test.js` loads react-router-dom
from `dist/index.js` and react-router/dom from its CommonJS build via
`jest.mock(..., { virtual: true })` and polyfills `TextEncoder` - Jest 27
(Create React App) does not read package `exports`, and react-router-dom
7's `main` names a file it does not ship. Copy that header for later page
tests.

**Known look changes beyond the bar:** the page background is the design's
off-white; `--accent` is now a grey-blue tint, so buttons styled `bg-accent`
(e.g. Chats & Tasks "New Chat") are grey rather than light blue until their
page is done in phase 4; tables using `components/ui/table` (Payments) get
small upper-case headers.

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
