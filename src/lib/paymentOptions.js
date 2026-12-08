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
