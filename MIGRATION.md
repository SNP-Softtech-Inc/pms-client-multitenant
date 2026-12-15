# Migration to the new design: progress

Rules and method: see `CLAUDE.md`. Design source: `C:\NewClientDesign\pms-client-design`.

Status: **todo**, **in progress**, **partial** (restyled with the design's tokens and classes, but not yet the exact design: still 14px, old page frame, MUI or old toasts inside, or parts left in the old style) or **done** (matches the design in light and dark mode, 16px, design frame, no MUI, toasts through `sonner`).

Home is marked done for its look; check it for leftover MUI / `material-react-toastify` imports before calling it fully done.

Staging is at **v1.47.0** (2026-12-15). Every page shows a loading skeleton (v1.47.0). Nothing in this file is in production. Production needs "APPROVED FOR PRODUCTION".

## Foundation

| Step | Status | Version / PR | Notes |
|---|---|---|---|
| Tokens, fonts, `ui/` primitives | done | v1.25.0 #6 | `index.css` tokens, Tailwind config, `components/ui/*` |
| Top bar and page frame | partial | v1.25.0 #6 | The fixed 64px top bar and `pt-16` stay (the folder tree is sticky at `top-16`). Only Home uses the design's `<main>` frame. |
| Dark mode (`AppearanceContext`) | done | v1.34.0 #16 | Defaults to **light** until every page is done, then switches to **system** |
| Font choice in Settings | todo | | The design lets the user pick from 6 fonts; the portal doesn't offer this yet |
| React 19 upgrade | todo, **needs approval** | | On React 18.3; Router is already 7 |
| Wrapper components | in progress | v1.44.0 | `RichTextEditor` done (lazy CKEditor). Still to do: `ESignature`, `SignaturePad`, `EmojiPicker`, `FileDropzone`. Phone and OTP wrappers only if a routed screen needs them. |

## Screens

| Screen | Status | Version / PR | Left to do | Libraries it frees |
|---|---|---|---|---|
| Sign in, Forgot / Reset password, Activate account | partial | v1.26.0 #7 | Move to 16px. Known bugs (not fixed): "Request New Reset Link" goes to `/client/client/forgot-password` and shows a blank page; the expired Activate screen has no way back to sign in. | — |
| Register (`Signup.js`), Select account (`AccountSelectPage.js`) | not routed | | Nothing routes to them; leave alone unless they come back | `react-phone-input-2`, `react-otp-input` (only `Signup.js` uses them) |
| Home | **done** | v1.37.0 #20, v1.39.0 #22, v1.40.0 #23 | Reference for the frame, 16px and wide screens. "Your accountant" card left out on purpose. | `react-quill`, `@tanstack/react-query` (only the unused `QuickLinks.js`) |
| Chats & Tasks | **done** | v1.32.0 #14, v1.44.0 | Exact design, 16px, light/dark, sonner toasts, no MUI. Left out: reactions, Undo, due dates, search. Follow-up: the editor's emoji/shortcode pop-ups still use inline colours. | — (CKEditor now behind `RichTextEditor`; `useToast` no longer used here) |
| Documents / Folders, Trash | in progress | v1.33.0 #15, v1.36.0 #18, v1.45.0, v1.46.0 | Main page **done** (v1.45.0: folder sidebar, breadcrumbs, list/grid, waiting panel, sonner, no MUI/heroicons/headlessui). Windows **done** (v1.46.0: New folder, Rename, Upload files/folders, Move, two-step approval, signing and invoice frames; `FolderPicker`). Still to do: Trash page (PR 3). | `@heroicons/react`, `@headlessui/react`, `react-icons` (still in FolderTreeView, ContextMenu, TrashedDocs); `react-dropzone` / `jszip` go behind `FileDropzone` |
| Billing | partial | v1.29.0 #11, v1.41–1.43.0 #24–#26 | Pay Invoices, the invoice view dialog, 16px, frame. Keep the payment-options flow (no card or bank form in the browser). | `dayjs`, `@tanstack/react-table` (`Payment.js`); `jspdf` → `lib/pdf.js` (`Invoice.js`, `invoiceDocuments.js`) |
| Proposals | partial | v1.30.0 #12 | Proposal preview dialog, 16px, frame | `react-signature-canvas` goes behind `SignaturePad` |
| Organizers | partial | v1.31.0 #13 | Organizer dialog, 16px, frame. Organizer progress was left out. | `dayjs`, `react-datepicker`, `@mui/x-date-pickers`, `lodash` (all in `OrganizerDialog.js`) |
| Settings | partial | v1.28.0 #10 | Appearance panel (theme and font), 16px, frame | — |

## Cleanup (after all screens)

| Step | Status | Notes |
|---|---|---|
| Default theme → system | todo | After every screen is done |
| `next-themes` | **done** (v1.44.0) | `ui/sonner.jsx` now uses `AppearanceContext`. It was never installed, so nothing to uninstall. |
| `material-react-toastify` / `useToast` → `sonner` | in progress | `<Toaster />` mounted in `index.js` (v1.44.0); Chats and Documents (v1.45.0, windows v1.46.0) moved. About 24 files still on `material-react-toastify`, and the portal's own `hooks/useToast` on the rest. Uninstall / delete when nothing uses them. |
| MUI (`@mui/*`, `@emotion/*`) → shadcn | todo, screen by screen | About 61 files. Each screen drops MUI when migrated; uninstall when nothing imports it. |
| Dead files | todo | `QuickLinks.js`, `components/Texteditor.js` (react-quill), unrouted `Signup.js` / `AccountSelectPage.js`; ask before deleting |
| Pre-existing build errors | todo | `react-scripts build` without `DISABLE_ESLINT_PLUGIN` fails on `no-undef` in `DocsFolderTree.js:1464` and `Payment.js:66` |
