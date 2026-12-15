// src/lib/docsTree.js
//
// Reading the client's documents tree for the Documents page (v1.45.0):
// which folder is open, what is inside it, what the client may change, and
// what is waiting for them. Pure functions - no requests, no React.
//
// Tree items come from accountDocsAPI.clientListFoldersAndFiles:
//   { type: "folder" | "file", name, path, meta: {...}, children: [...] }
// `path` is the item's full path ("Tax/Receipts/scan.pdf"), top-level items
// have no "/".

/** The folder the firm shares with the client. Read only, for the client. */
export const FIRM_FOLDER_NAME = "firm docs shared with client";

export const isFirmFolder = (item) =>
  item?.type === "folder" &&
  String(item.name || "").trim().toLowerCase() === FIRM_FOLDER_NAME;

/** The item at `path`, or null. */
export const itemAtPath = (items = [], path) => {
  for (const item of items) {
    if (item.path === path) return item;
    if (item.children?.length) {
      const found = itemAtPath(item.children, path);
      if (found) return found;
    }
  }
  return null;
};

/**
 * The folders from the top of the tree down to `path`, both ends included
 * ([] for the top level, null when `path` is not in the tree).
 */
export const folderChain = (items = [], path) => {
  if (!path) return [];
  for (const item of items) {
    if (item.type !== "folder") continue;
    if (item.path === path) return [item];
    if (path.startsWith(`${item.path}/`)) {
      const rest = folderChain(item.children || [], path);
      if (rest) return [item, ...rest];
    }
  }
  return null;
};

/** What is directly inside the folder at `path` (the top level when empty). */
export const childrenAt = (items = [], path) => {
  if (!path) return items;
  const folder = itemAtPath(items, path);
  return folder?.type === "folder" ? folder.children || [] : [];
};

/** Folders first, then by name. */
export const sortItems = (items = []) =>
  [...items].sort((a, b) => {
    if (a.type === "folder" && b.type !== "folder") return -1;
    if (a.type !== "folder" && b.type === "folder") return 1;
    return String(a.name).localeCompare(String(b.name));
  });

/** Whether any folder in the chain is the firm's shared folder. */
export const isInsideFirm = (chain = []) => chain.some(isFirmFolder);

/**
 * Whether the client may select (and so move, delete or download in bulk)
 * an item: not sealed, not the firm's folder, not inside it.
 */
export const isSelectable = (item, insideFirm = false) =>
  !insideFirm && !isFirmFolder(item) && !item?.meta?.readOnly;

/** "3 items" for a folder. */
export const itemsLabel = (folder) => {
  const n = folder?.children?.length || 0;
  return `${n} item${n === 1 ? "" : "s"}`;
};

const SIGNABLE_STATUSES = ["pendingSignature", "partiallySigned"];
const sameEmail = (a, b) =>
  String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

/**
 * What a file is waiting on the client for: "approval", "signature" or null.
 * Matches the checks in handleFileClick: a signature request the client has
 * already signed (their entry in meta.signers is signed) is not waiting.
 */
export const waitingFor = (item, email) => {
  if (item?.type !== "file") return null;
  const meta = item.meta || {};
  if (meta.authStatus === "pendingApproval" && meta.approvalId) return "approval";
  if (meta.esignRequestId && SIGNABLE_STATUSES.includes(meta.signStatus)) {
    const mine = (meta.signers || []).find((s) => sameEmail(s.email, email));
    return mine?.signed ? null : "signature";
  }
  return null;
};

/** Every file waiting for the client, with the folders it sits in. */
export const waitingForClient = (items = [], email, chain = []) =>
  items.flatMap((item) => {
    if (item.type === "folder") return waitingForClient(item.children || [], email, [...chain, item]);
    const kind = waitingFor(item, email);
    return kind ? [{ item, kind, chain }] : [];
  });
