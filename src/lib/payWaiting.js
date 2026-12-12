// "Waiting for your payment to be confirmed" on Pay Invoices (2026-12-13).
// When the client opens the payment page, the page remembers (per browser
// tab, sessionStorage) what was owed at that moment. It waits until the
// server shows less owed - the CPACharge check records card payments within
// about 2 minutes - and survives a refresh. Bank payments can take days, so
// after 10 minutes the wait turns into a calm "not confirmed yet" message.

export const WAIT_SLOW_AFTER_MS = 10 * 60 * 1000;
const FORGET_AFTER_MS = 24 * 60 * 60 * 1000;
const PREFIX = "pms-pay-waiting:";

const defaultStore = () => {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
};

export function startWaiting(key, baseline, now = Date.now(), store = defaultStore()) {
  try {
    store?.setItem(PREFIX + key, JSON.stringify({ since: now, baseline: Number(baseline) || 0 }));
  } catch {
    // Private mode: the wait still works until the page is refreshed.
  }
}

export function readWaiting(key, now = Date.now(), store = defaultStore()) {
  try {
    const raw = store?.getItem(PREFIX + key);
    if (!raw) return null;
    const w = JSON.parse(raw);
    const since = Number(w?.since);
    const baseline = Number(w?.baseline);
    if (!Number.isFinite(since) || !Number.isFinite(baseline)) return null;
    if (now - since > FORGET_AFTER_MS) return null;
    return { since, baseline };
  } catch {
    return null;
  }
}

export function clearWaiting(key, store = defaultStore()) {
  try {
    store?.removeItem(PREFIX + key);
  } catch {
    // nothing to do
  }
}

const cents = (n) => Math.round(Number(n || 0) * 100);

// idle | waiting | slow | received (less owed, not all) | paid (nothing owed)
export function waitOutcome({ waiting, totalDue, now = Date.now() }) {
  if (!waiting) return "idle";
  const due = cents(totalDue);
  if (due <= 0) return "paid";
  if (due < cents(waiting.baseline)) return "received";
  return now - waiting.since > WAIT_SLOW_AFTER_MS ? "slow" : "waiting";
}
