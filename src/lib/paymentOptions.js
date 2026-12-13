// Payment options (go-live #7, Option B): the same rules invoice-backend
// applies (utils/paymentOptionInput.js), so the form can show mistakes
// before saving. The server still checks everything.

export const PAYMENT_OPTION_LIMITS = { labelMin: 2, labelMax: 60, urlMax: 2000, noteMax: 200, maxOptions: 5 };

// A full public https:// address with no username or password in it.
export function paymentLinkError(raw) {
  const url = typeof raw === "string" ? raw.trim() : "";
  if (!url) return "Payment link is required.";
  if (url.length > PAYMENT_OPTION_LIMITS.urlMax) return `Payment link must be at most ${PAYMENT_OPTION_LIMITS.urlMax} characters.`;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return "Payment link must be a full web address starting with https://";
  }
  if (parsed.protocol !== "https:") return "Payment link must start with https://";
  if (parsed.username || parsed.password) return "Payment link must not contain a username or password.";
  if (!parsed.hostname.includes(".")) return "Payment link must be a public web address.";
  return "";
}

export const isSafePaymentLink = (url) => paymentLinkError(url) === "";

// Payment pages that take prefilled fields in the link (8am / AffiniPay:
// CPACharge, LawPay, AffiniPay) - developers.8am.com/pagelink/create-payment-page-link.
// `amount` and `Invoice` (capital I) fill those boxes; nothing is made
// read-only, so the client can still change the amount.
const PREFILL_HOSTS = new Set(["secure.cpacharge.com", "secure.lawpay.com", "secure.affinipay.com"]);

// "150" for whole dollars, "150.50" otherwise; "" when there is nothing to fill.
export function formatPrefillAmount(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "";
  const cents = Math.round(n * 100);
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

// CPACharge automatic payments (Option C, 2026-12-12): the payment carries
// "PMS-INV:12,13" in its reference so invoice-backend can find the invoices
// and mark them paid (utils/cpachargeReference.js - keep the two in step).
// Only plain invoice numbers; "" when there are none or it would not fit in
// the gateway's 128 characters (then staff record the payment by hand).
export const PAYMENT_REFERENCE_PREFIX = "PMS-INV:";
export function paymentReference(invoiceNumbers = []) {
  const numbers = [];
  for (const raw of Array.isArray(invoiceNumbers) ? invoiceNumbers : []) {
    const text = raw == null ? "" : String(raw).trim();
    if (!/^\d{1,12}$/.test(text)) return "";
    const n = Number(text);
    if (n > 0 && !numbers.includes(n)) numbers.push(n);
  }
  if (!numbers.length) return "";
  const ref = PAYMENT_REFERENCE_PREFIX + numbers.join(",");
  return ref.length <= 128 ? ref : "";
}

// The firm's link with the invoice's amount and number filled in, for the
// payment pages above. Any other link is returned exactly as saved.
// The reference is read-only on the page; the amount stays editable.
export function prefilledPaymentLink(url, { amount, invoiceNumbers = [] } = {}) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (!PREFILL_HOSTS.has(parsed.hostname.toLowerCase())) return url;

  const amountText = formatPrefillAmount(amount);
  const invoices = invoiceNumbers.map((v) => (v == null ? "" : String(v).trim())).filter(Boolean);
  if (!amountText && invoices.length === 0) return url;

  if (amountText) parsed.searchParams.set("amount", amountText);
  if (invoices.length) parsed.searchParams.set("Invoice", invoices.join(", "));
  const reference = paymentReference(invoiceNumbers);
  if (reference) {
    parsed.searchParams.set("reference", reference);
    // Keep any fields the firm's own link already locks.
    const locked = (parsed.searchParams.get("readOnlyFields") || "").split(",").map((f) => f.trim()).filter(Boolean);
    if (!locked.includes("reference")) locked.push("reference");
    parsed.searchParams.set("readOnlyFields", locked.join(","));
  } else if ((parsed.searchParams.get("reference") || "").startsWith(PAYMENT_REFERENCE_PREFIX)) {
    // A PMS reference saved in the link would pay the wrong invoices.
    parsed.searchParams.delete("reference");
  }
  // URLSearchParams writes spaces as "+"; the payment pages' own examples
  // use %20. (A real "+" is already %2B, so this only touches spaces.)
  parsed.search = parsed.searchParams.toString().replace(/\+/g, "%20");
  return parsed.toString();
}

// Returns { label, url, note } error messages ("" when fine).
export function paymentOptionErrors({ label, url, note }) {
  const L = PAYMENT_OPTION_LIMITS;
  const l = (label || "").trim();
  const n = (note || "").trim();
  return {
    label: l.length < L.labelMin || l.length > L.labelMax ? `Label must be ${L.labelMin} to ${L.labelMax} characters.` : "",
    url: paymentLinkError(url),
    note: n.length > L.noteMax ? `Note must be at most ${L.noteMax} characters.` : "",
  };
}

export const hasErrors = (errors) => Object.values(errors).some(Boolean);
