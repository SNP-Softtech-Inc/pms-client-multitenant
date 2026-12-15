# pms-client-multitenant: migration to the new design

## Safety rules (these override everything below)
- **Staging only.** Never deploy to, run commands against, or change data on production. A production release needs the user to write "APPROVED FOR PRODUCTION" for that release.
- **Never push to `main`**, and never use an admin token to bypass branch rules. `main` takes changes only through release PRs that the user approves.
- **Branch from a freshly fetched `origin/staging`** (`git fetch` first; local branches go stale). Open a PR into `staging`. Merging into `staging` deploys to staging.
- **Nothing destructive.** No force-push, no `git reset --hard` on shared branches, no deleting branches, files or data without asking. Leave open release PRs to `main` alone.
- **No real side effects while testing.** Don't trigger real emails, payments or data changes on staging to "check" a UI change. Use render tests and the staging UI QA harness, where every API call is faked.
- **Never print secrets** (keys, tokens, `.env` values, GitHub variables) in chat, logs, commits or code.
- Every change bumps the version and gets an entry in `decisions.md` (what and why) and `Flow.md` (how it runs).
- Files here often contain commented-out copies of themselves. Anchor edits to the live code, and check the diff hunks.

## What we are doing
We are moving the live client portal (**pms-client-multitenant**, this repo) to the new design built in **pms-client-design**.

- **pms-client-design** is the source of truth for **look, layout, components and tokens**. It runs on mock data. Its path on disk is `C:\NewClientDesign\pms-client-design`.
- **This repo** is the source of truth for **behaviour**: real API calls, auth, multitenancy, permissions, validation, and features the design project doesn't have (e-signature, rich text, phone/OTP, file uploads, exports).
- The goal is **new presentation, same behaviour**. Never copy mock data or the design's `data/` folder into this repo. Never remove a working feature because the design doesn't show it. Restyle it to match the design instead.

## Target stack (match pms-client-design)
- React **19** + React DOM 19, React Router DOM **7**
- JavaScript (`.jsx`), absolute imports from `src` (`jsconfig.json` with `baseUrl: src`)
- Tailwind CSS **3.4** + PostCSS + Autoprefixer, `tailwindcss-animate`
- shadcn/ui pattern: "new-york" style, slate base, CSS variables, lucide icons (`components.json`)
- `cn()` (`clsx` + `tailwind-merge`) in `lib/utils.js`, `class-variance-authority` for variants
- State: React Context only (`AuthContext`, `DataContext`, `AppearanceContext`). No Redux or Zustand.
- Toasts: `sonner`. Icons: `lucide-react`.
- Dark mode and font choice: the custom **`AppearanceContext`** (light / dark / system, font, tabular figures, saved in localStorage). **Not** `next-themes`.
- Tests: Jest + React Testing Library

## Design system: copy it from pms-client-design, don't recreate it
Port these files from the design project as they are, then adapt imports:
- `src/index.css`: HSL token variables (`:root` + `.dark`), including brand, surfaces, chat and shape tokens
- `tailwind.config.js`: colors mapped to tokens, radius `0.625rem`, the 5 custom shadows (`xs`, `card`, `raised`, `pop`, `inner-highlight`), keyframes (`fade-up`, `fade-in`, `message-in`, `shimmer`), font families
- `src/components/ui/*`: the 19 primitives (avatar, badge, button, card, checkbox, dialog, dropdown-menu, input, label, modal, progress, radio-dot, separator, skeleton, sonner, switch, table, tooltip, plus their Radix deps)
- `src/context/AppearanceContext` and the font list in `config.js`
- Layout shell: `AppLayout`, `Header`, `AccountSwitcher`, skeletons

Rules:
- Use ONLY theme tokens (`bg-background`, `bg-card`, `text-muted-foreground`, `bg-primary`, chat tokens, custom shadows). Never hardcode colors (`#2850DB`, `text-blue-500`, `bg-[#...]`). Arbitrary values are allowed only for layout sizes that the design itself uses (for example the page frame `max-w-[1240px]`) or that are recorded in `decisions.md` (for example the Home wide-screen frame `2xl:max-w-[1760px]`). Never use them for colors, font sizes or spacing that a token or Tailwind step covers.
- Page frame: use the design's `<main>` frame (`mx-auto flex w-full max-w-[1240px] flex-col gap-6 px-4 py-6 text-base sm:gap-8 sm:px-8 sm:py-10`) plus the wide-screen growth Home uses from `2xl`. Home (v1.40.0) is the reference.
- Body text is **16px** in the new design (the old portal used 14px). Only Home is on 16px so far. Move each page to 16px when it is migrated. Don't shrink text to fit old layouts; rework the layout instead. Global `h1`–`h6` sizes in `index.css` apply to unsized headings (`h2` is `text-3xl`), so always give headings an explicit size.
- Every screen must work in light and dark mode and with every font in the font list.
- Mobile-first responsive classes.
- If a needed component isn't in the design's `ui/` folder, build it in the same shadcn new-york style with tokens, and put it in `components/ui/`.

## Libraries
**Carry over** from the old portal (the features still need them). Restyle each one to the tokens and wrap it in ONE shared component in `src/components/`. Feature code imports the wrapper, never the library:

| Job | Library | Wrapper |
|---|---|---|
| E-signature | `@docuseal/react` | `components/ESignature.jsx` |
| Rich text | CKEditor 5 | `components/RichTextEditor.jsx` |
| Phone input | `react-phone-number-input` | `components/PhoneInput.jsx` (build only when a routed screen needs it; today only the unrouted `Signup.js` has a phone field) |
| OTP | `react-otp-input` | `components/OtpInput.jsx` (same: only the unrouted `Signup.js` uses OTP today) |
| Signature pad | `react-signature-canvas` | `components/SignaturePad.jsx` |
| Emoji picker | `emoji-picker-react` | `components/EmojiPicker.jsx` |
| File upload | `react-dropzone` | `components/FileDropzone.jsx` |
| Dates | `date-fns` 4 + `@date-fns/tz` (multitenant time zones), through `lib/dates.js` | |
| Date picker | shadcn Calendar (`react-day-picker`) + Popover | `components/ui/calendar` |
| PDF | `html2pdf.js` through `lib/pdf.js`, as the design does. Keep `jspdf-autotable` only for table-heavy exports that need it. | |
| Zip | `jszip` | |
| HTML rendering | `html-react-parser`, sanitize first | |

**Remove** as each screen migrates (uninstall a library once nothing imports it):
`react-quill`, `quill-emoji` (they don't support React 19), `react-phone-input-2`, `react-flags-select` (use a Combobox), `dayjs`, `react-datepicker`, `@mui/x-date-pickers`, `@heroicons/react`, `next-themes`, any second toast library, unused `@tanstack/react-table`, full `lodash` (use native JS or `lodash-es` per-function imports).

**MUI and the old toasts go, screen by screen (decided 2026-12-15).**
- When a screen is migrated, replace **every** MUI component in it (`@mui/material`, `@mui/icons-material`, `@mui/x-date-pickers`) with the shadcn/Radix equivalent in `components/ui/`, and MUI icons with `lucide-react`. Behaviour stays the same: test it before and after.
- When a screen is migrated, replace every `material-react-toastify` call in it (`toast.success`, `toast.error`, `<ToastContainer>` …) with `sonner` (`import { toast } from "sonner"`), using the one `<Toaster />` from `components/ui/sonner.jsx` mounted at the app root. Keep the same messages and when they appear.
- A screen is not **done** while any file in it imports MUI or `material-react-toastify`.
- Don't remove MUI in bulk or outside the screen being migrated. Uninstall `@mui/*`, `@emotion/*` and `material-react-toastify` only when nothing imports them anymore.
- If a needed component isn't in `components/ui/` (for example Combobox, Popover-based date picker, Menu), build it shadcn-style first. Ask before adding a new Radix package.

`next-themes` is imported by `components/ui/sonner.jsx`. Switch that file to `AppearanceContext` before uninstalling it.

**Undecided: ask before removing or replacing any of these.** They are in wide use and not covered above:
| Library | Use today | Note |
|---|---|---|
| `axios` | about 17 files plus `services/api.js` | **Keep.** It is the real API layer (see Data and state). |
| `framer-motion`, `react-icons`, `@headlessui/react` | a few files each | Prefer the design's `tailwindcss-animate` keyframes and `lucide-react` icons on migrated screens. |
| `@tanstack/react-query` | only `components/QuickLinks.js`, which nothing imports | Can go with the cleanup step. |
| `js-cookie`, `jwt-decode` | auth | Keep (auth is out of scope). |

- Do NOT add a dependency that isn't listed here without asking.
- **The React 19 upgrade needs the user's explicit approval before it starts.** Until then, stay on React 18 and restyle only. Before asking, check that every carried-over library supports React 19. `react-quill` does not, but only the unused `components/QuickLinks.js` imports it.

## Data and state
- Keep this repo's real API layer and auth flow: `axios` through `src/services/api.js` and the existing contexts. Do **not** rewrite calls to native `fetch` to match the design; the design's `fetch` only feeds its mock data. Expose data to screens through Context providers or props, as the design does.
- Presentational components receive data through props or context. No fetching inside `components/ui/` or feature display components.
- Every data view handles loading (design skeletons), empty and error states.
- Secrets never go in frontend code. Only public config may use `REACT_APP_*` (this is a Create React App project; there is no Vite).

## Performance
Lazy-load heavy libraries. Never import them at the top level of a route:
CKEditor, `@docuseal/react`, `html2pdf.js` / `jspdf`, `jszip`, `emoji-picker-react` → `React.lazy` or dynamic `import()` on user action.

## Migration order
1. **Foundation** (mostly done on staging in v1.25.0–v1.34.0, on React 18 and Router 7; the React 19 upgrade waits for approval): port tokens, Tailwind config, `ui/` primitives, `AppearanceContext` and the layout shell. Build and run the tests.
2. **Shared wrappers:** build the wrapper components listed above in the new style.
3. **Screens, one at a time**, in this order: Login/Register/SelectAccount → Home → Chats & Tasks → Documents/Folders → Billing → Proposals → Organizers → Settings.
4. **Cleanup:** remove the banned libraries, dead components and old CSS.

Track progress in `MIGRATION.md`: one line per screen with status (todo / in progress / done) and the libraries it frees up.

## How to migrate a screen (follow every time)
1. Open the matching page in pms-client-design (`src/pages/...` and `src/components/<feature>/`) and the current page in this repo.
2. List the behaviour in the current page: API calls, permissions, validation, edge cases, features missing from the design. Show the list before writing code.
3. Rebuild the presentation from the design's components and tokens. Wire it to the existing logic and API calls. Don't change API contracts.
4. Keep features the design lacks, restyled to match.
5. Delete the old components for that screen and any library that nothing imports anymore.
6. Write render or behaviour tests against the **old** screen first, confirm they pass, then restyle and run the same tests again.
7. Check it in light and dark mode at 375, 1440 and 1920 px widths, and compare with the design's own build at the same widths.
8. Run `npm run build`, `npm test -- --watchAll=false` and `npx eslint src`, and fix errors. (There is no `lint` script. `npm run build` sets `DISABLE_ESLINT_PLUGIN=true`, so the build does not lint.)

## Things to ignore
- `Homeold.jsx` in the design project is an unused old copy. Don't port it.
- The design project's `data/` folder is mock data only.

## Workflow rules for the AI
- One screen or one step per task. Keep diffs small and reviewable.
- Never change backend contracts, auth or tenant handling as part of a UI change.
- Don't rename or move files outside the screen being migrated unless asked.
- If the design and the current behaviour conflict, stop and ask.
