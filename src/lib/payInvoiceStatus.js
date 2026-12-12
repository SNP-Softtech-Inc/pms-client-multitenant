// Pay Invoices shows each invoice as it is NOW, not as it was when the
// client clicked Pay (2026-12-12). With CPACharge automatic payments an
// invoice can turn Paid a minute after the client pays; the page must then
// stop offering to take the money again.

export const isPaid = (row) => String(row?.invoiceStatus || "").trim().toLowerCase() === "paid";

const cents = (n) => Math.round(Number(n) * 100);

// What is still owed on one invoice, in dollars. Paid owes nothing.
export function balanceDue(row) {
  if (!row || isPaid(row)) return 0;
  const stored = Number(row.balanceDueAmount);
  if (row.balanceDueAmount !== undefined && row.balanceDueAmount !== null && Number.isFinite(stored)) {
    return Math.max(cents(stored), 0) / 100;
  }
  const total = Number(row.summary?.total);
  if (!Number.isFinite(total)) return 0;
  const paid = Number(row.paidAmount || 0);
  return Math.max(cents(total) - cents(Number.isFinite(paid) ? paid : 0), 0) / 100;
}

// The rows the page was given, with the server's current status and amounts.
const FRESH = ["invoiceStatus", "balanceDueAmount", "paidAmount", "summary", "lastPaid"];
export function withLatest(rows, latestById) {
  return (Array.isArray(rows) ? rows : []).map((r) => {
    const fresh = latestById?.[r?._id];
    if (!fresh) return r;
    const merged = { ...r };
    for (const k of FRESH) if (k in fresh) merged[k] = fresh[k];
    return merged;
  });
}

export const payableRows = (rows) => (Array.isArray(rows) ? rows : []).filter((r) => balanceDue(r) > 0);

export const totalDueOf = (rows) =>
  (Array.isArray(rows) ? rows : []).reduce((sum, r) => sum + cents(balanceDue(r)), 0) / 100;
