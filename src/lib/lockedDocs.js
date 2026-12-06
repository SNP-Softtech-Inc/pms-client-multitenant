// src/lib/lockedDocs.js
//
// PMS-38 (v1.23.0): which documents an invoice is locking.
//
// A locked document carries the invoice ids in meta.invoiceLock. When an
// invoice is paid, invoice-backend removes its id from every such list and
// the document unlocks once its list is empty. So paying one invoice unlocks
// only the documents that invoice alone locks; a document also locked by
// another unpaid invoice stays locked and must not be opened.

const idOf = (v) => (v == null ? "" : String(v));

/**
 * tree: the client view's folder tree (items with type, name, path, meta,
 * children). Returns { unlocks, stillLocked }, each a list of { name, path }.
 */
export const documentsLockedBy = (tree, invoiceId) => {
  const id = idOf(invoiceId);
  const unlocks = [];
  const stillLocked = [];
  if (!id) return { unlocks, stillLocked };

  const walk = (items) => {
    for (const item of items || []) {
      const locks = (item?.meta?.invoiceLock || []).map(idOf);
      if (item?.type === "file" && locks.includes(id)) {
        const doc = { name: item.name, path: item.path };
        (locks.every((l) => l === id) ? unlocks : stillLocked).push(doc);
      }
      walk(item?.children);
    }
  };

  walk(tree);
  return { unlocks, stillLocked };
};
