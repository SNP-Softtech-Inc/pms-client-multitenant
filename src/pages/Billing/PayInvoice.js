import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { CheckCircle2, CreditCard, ExternalLink, Loader2 } from "lucide-react";

import { invoiceAPI } from "../../services/api";
import { isSafePaymentLink, prefilledPaymentLink } from "../../lib/paymentOptions";
import { balanceDue, payableRows, totalDueOf, withLatest } from "../../lib/payInvoiceStatus";
import { clearWaiting, readWaiting, startWaiting, waitOutcome } from "../../lib/payWaiting";
import logger from "../../lib/logger";

// Current status, not the copy the page was opened with (2026-12-12): asked
// on open, every 20 s while the tab is visible and something is owed, and
// when the client comes back to the tab after paying.
const STATUS_POLL_MS = 20000;
const STATUS_MIN_GAP_MS = 5000;
const MAX_STATUS_LOOKUPS = 50;
// While waiting for a payment to be confirmed, ask more often.
const WAITING_POLL_MS = 10000;
const WAIT_TICK_MS = 15000;

// Go-live #7 (Option B, 2026-12-08): clients pay on their firm's own payment
// page. The firm lists its payment links in the admin portal (Settings →
// Payment options); each one is a button here that opens in a new tab.
// Nothing is charged from this page and nothing here changes an invoice: the
// firm marks the invoice paid once the money arrives. (The old page charged
// AffiniPay from the browser with a key built into the page and then marked
// the invoices Paid itself.)
//
// Renders either as the /payinvoice page or embedded in a dialog. When
// embedded, `onCancel` closes the dialog. `onPaid` is still accepted from the
// embedding screens but is not called: payment is confirmed by the firm.
const PayInvoice = ({
  invoices: invoicesProp = null,
  accountName: accountNameProp = null,
  // eslint-disable-next-line no-unused-vars
  onPaid = null,
  onCancel = null,
}) => {
  const location = useLocation();
  const routeState = location.state || {};
  const selectedInvoices = invoicesProp ?? routeState.selectedInvoices ?? [];
  const accountName = accountNameProp ?? routeState.accountName ?? "";

  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await invoiceAPI.getPaymentOptions();
        const list = (res.data?.options || []).filter((o) => isSafePaymentLink(o.url));
        if (alive) setOptions(list);
      } catch (err) {
        logger.error("Could not load payment options:", err);
        if (alive) setLoadFailed(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // ----- the invoices as they are now -----
  const [latest, setLatest] = useState({});
  const [checked, setChecked] = useState(false);
  const lastAsked = useRef(0);
  const asking = useRef(false);
  const alive = useRef(true);
  const idsKey = selectedInvoices
    .map((row) => (row?._id ? String(row._id) : ""))
    .filter(Boolean)
    .slice(0, MAX_STATUS_LOOKUPS)
    .join(",");

  const refreshStatus = useCallback(async () => {
    const ids = idsKey ? idsKey.split(",") : [];
    if (!ids.length) {
      setChecked(true);
      return;
    }
    if (asking.current) return;
    asking.current = true;
    lastAsked.current = Date.now();
    try {
      const results = await Promise.allSettled(ids.map((id) => invoiceAPI.getInvoiceById(id)));
      const fresh = {};
      results.forEach((r, i) => {
        const inv = r.status === "fulfilled" ? r.value?.data?.invoice : null;
        if (inv && String(inv._id) === ids[i]) fresh[ids[i]] = inv;
      });
      if (alive.current) setLatest((prev) => ({ ...prev, ...fresh }));
    } catch (err) {
      logger.error("Could not refresh invoice status:", err);
    } finally {
      asking.current = false;
      // Even when the server could not be asked, the page still works on
      // the copy it was given, as before.
      if (alive.current) setChecked(true);
    }
  }, [idsKey]);

  const rows = withLatest(selectedInvoices, latest);
  const toPay = payableRows(rows);
  const totalDue = totalDueOf(rows);
  const allPaid = checked && rows.length > 0 && toPay.length === 0;

  // ----- waiting for the payment to be confirmed (2026-12-13) -----
  const [waiting, setWaiting] = useState(() => (idsKey ? readWaiting(idsKey) : null));
  const [received, setReceived] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const outcome = checked
    ? waitOutcome({ waiting, totalDue, now })
    : waiting
      ? "waiting"
      : "idle";
  const isWaiting = outcome === "waiting" || outcome === "slow";

  useEffect(() => {
    if (outcome === "paid" || outcome === "received") {
      clearWaiting(idsKey);
      setWaiting(null);
      if (outcome === "received") setReceived(true);
    }
  }, [outcome, idsKey]);

  useEffect(() => {
    if (!isWaiting) return undefined;
    const tick = setInterval(() => setNow(Date.now()), WAIT_TICK_MS);
    return () => clearInterval(tick);
  }, [isWaiting]);

  const stopWaiting = () => {
    clearWaiting(idsKey);
    setWaiting(null);
  };

  useEffect(() => {
    alive.current = true;
    refreshStatus();
    const again = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastAsked.current < STATUS_MIN_GAP_MS) return;
      refreshStatus();
    };
    document.addEventListener("visibilitychange", again);
    window.addEventListener("focus", again);
    return () => {
      alive.current = false;
      document.removeEventListener("visibilitychange", again);
      window.removeEventListener("focus", again);
    };
  }, [refreshStatus]);

  useEffect(() => {
    if (allPaid) return undefined;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refreshStatus();
    }, isWaiting ? WAITING_POLL_MS : STATUS_POLL_MS);
    return () => clearInterval(timer);
  }, [allPaid, isWaiting, refreshStatus]);

  // CPACharge / LawPay / AffiniPay pages open with the total still due and
  // the number(s) of the invoices still owing (editable - a client may pay
  // part). Any other link opens exactly as the firm saved it. Nothing opens
  // until the current status is known, or when everything is paid.
  const openOption = (savedUrl) => {
    if (!checked || toPay.length === 0) return;
    if (!isSafePaymentLink(savedUrl)) return;
    const url = prefilledPaymentLink(savedUrl, {
      amount: totalDue,
      invoiceNumbers: toPay.map((row) => row.invoicenumber),
    });
    if (!isSafePaymentLink(url)) return;
    window.open(url, "_blank", "noopener,noreferrer");
    // Wait here until the server shows less owed than now.
    const since = Date.now();
    startWaiting(idsKey, totalDue, since);
    setWaiting({ since, baseline: totalDue });
    setReceived(false);
    setNow(since);
  };

  return (
    <div className="w-full max-w-[1700px] flex-1 h-[90vh] overflow-auto bg-background text-foreground">
      <div className="p-4 sm:p-6 flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 border border-primary/20 shadow-sm">
              <CreditCard size={16} className="text-primary" strokeWidth={1.8} />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">Pay Invoices</h1>
          </div>
          {accountName && (
            <p className="text-[13px] text-muted-foreground pl-11">
              Paying as <span className="font-semibold text-foreground">{accountName}</span>
            </p>
          )}
        </div>

        {/* Invoice table */}
        <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-muted/40">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">
              Selected Invoices
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  {["Invoice #", "Status", "Balance due"].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {rows.map((row) => (
                  <tr key={row._id} className="transition-colors hover:bg-muted/40">
                    <td className="px-4 py-3 font-medium text-foreground">{row.invoicenumber}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.invoiceStatus}</td>
                    <td className="px-4 py-3 font-semibold text-foreground">${balanceDue(row).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end px-4 py-3 border-t border-border bg-muted/30 text-sm font-semibold">
            Total due: ${totalDue.toFixed(2)}
          </div>
        </div>

        {/* How to pay */}
        <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden max-w-lg">
          <div className="px-5 py-3.5 border-b border-border bg-muted/40">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">
              Choose how to pay
            </p>
          </div>
          {allPaid ? (
          <div className="p-5 flex items-center gap-2 text-sm">
            <CheckCircle2 size={16} className="text-green-600 shrink-0" />
            <span>{rows.length === 1 ? "This invoice is paid." : "These invoices are paid."} Thank you.</span>
          </div>
          ) : outcome === "waiting" ? (
          <div className="p-5 flex flex-col gap-3 text-sm" role="status" aria-live="polite">
            <div className="flex items-center gap-2 font-medium">
              <Loader2 size={18} className="animate-spin text-primary shrink-0" />
              <span>Waiting for your payment to be confirmed…</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Finish paying in the tab that opened. Card payments usually show here within 2 minutes. You can keep
              this page open; it updates by itself.
            </p>
            <button type="button" onClick={stopWaiting} className="self-start text-xs underline text-muted-foreground hover:text-foreground">
              I didn't complete the payment
            </button>
          </div>
          ) : outcome === "slow" ? (
          <div className="p-5 flex flex-col gap-3 text-sm" role="status" aria-live="polite">
            <p className="font-medium">We haven't received confirmation yet.</p>
            <p className="text-xs text-muted-foreground">
              If you completed the payment, there's nothing more to do: card payments can take a few minutes and bank
              payments a few business days. The invoice will show as paid once your firm receives it.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => refreshStatus()} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-muted/50">
                Check again
              </button>
              <button type="button" onClick={stopWaiting} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-muted/50">
                Show payment options
              </button>
            </div>
          </div>
          ) : (
          <div className="p-5 flex flex-col gap-4">
            {received && (
              <p role="status" className="flex items-center gap-2 text-sm">
                <CheckCircle2 size={16} className="text-green-600 shrink-0" />
                Payment received, thank you. ${totalDue.toFixed(2)} is still owed.
              </p>
            )}
            {loading && <p className="text-sm text-muted-foreground">Loading payment options…</p>}
            {!loading && !checked && <p className="text-sm text-muted-foreground">Checking the latest status…</p>}

            {!loading && (loadFailed || options.length === 0) && (
              <p className="text-sm text-muted-foreground">
                Online payment isn't available. Please contact your firm.
              </p>
            )}

            {!loading &&
              !loadFailed &&
              options.map((o) => (
                <div key={o._id} className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => openOption(o.url)}
                    disabled={!checked}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {o.label}
                    <ExternalLink size={14} />
                  </button>
                  {o.note && <p className="text-xs text-muted-foreground">{o.note}</p>}
                </div>
              ))}

            {!loading && !loadFailed && options.length > 0 && (
              <p className="text-xs text-muted-foreground border-t border-border pt-3">
                Your payment page opens in a new tab. Once your payment is received, your invoice will be
                marked as paid{onPaid ? ", and any document waiting on it will open" : ""}.
              </p>
            )}
          </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => (onCancel ? onCancel() : window.history.back())}
            className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted/50 transition-colors"
          >
            {onCancel ? "Close" : "Back"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PayInvoice;
