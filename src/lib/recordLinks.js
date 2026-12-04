// src/lib/recordLinks.js
//
// Documents and folders as real links, so the browser's right-click
// "Open link in new tab / new window" is offered (PMS-109, client portal
// v1.21.0; the admin app's v1.85.0 does the same).

/**
 * A left click with no modifier key - the one click the screen handles
 * itself. Ctrl/Cmd/Shift/Alt-click and the middle button are the browser's
 * ("open in new tab / window"), as is right-click, which never fires click.
 */
export const isPlainLeftClick = (e) =>
  Boolean(e) &&
  (e.button === 0 || e.button === undefined) &&
  !e.metaKey &&
  !e.ctrlKey &&
  !e.shiftKey &&
  !e.altKey;

/**
 * Every folder from the top of the tree down to `path`, so a folder opened
 * from a link can be shown expanded:
 * "acc/Firm docs/E-File" → ["acc", "acc/Firm docs", "acc/Firm docs/E-File"].
 */
export const ancestorPaths = (path) => {
  const parts = String(path || "").split("/").filter(Boolean);
  return parts.map((_, i) => parts.slice(0, i + 1).join("/"));
};

/** `pathname?key=value`, the value encoded. */
export const withQuery = (pathname, key, value) =>
  `${pathname}?${key}=${encodeURIComponent(value)}`;

const SIGNABLE_STATUSES = ["pendingSignature", "partiallySigned"];

/**
 * Whether a document opens straight away when clicked. One that is locked
 * behind an invoice, waiting for the client's approval or waiting for a
 * signature first shows the payment, approval or signing step - so it gets
 * no link, or the browser's "Open in new tab" would go round that step.
 * Mirrors the checks at the top of handleFileClick in DocsFolderTree.js.
 */
export const opensDirectly = (meta = {}) =>
  !(meta.invoiceLock?.length > 0) &&
  !(meta.authStatus === "pendingApproval" && meta.approvalId) &&
  !(meta.esignRequestId && SIGNABLE_STATUSES.includes(meta.signStatus));
