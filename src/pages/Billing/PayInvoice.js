import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { CreditCard, ExternalLink } from "lucide-react";

import { invoiceAPI } from "../../services/api";
import { isSafePaymentLink, prefilledPaymentLink } from "../../lib/paymentOptions";
import logger from "../../lib/logger";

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

  const balanceOf = (row) => Number(row?.balanceDueAmount || 0);
  const totalDue = selectedInvoices.reduce((sum, row) => sum + balanceOf(row), 0);

  // CPACharge / LawPay / AffiniPay pages open with the total due and the
  // invoice number(s) already filled in (editable - a client may pay part).
  // Any other link opens exactly as the firm saved it.
  const openOption = (savedUrl) => {
    if (!isSafePaymentLink(savedUrl)) return;
    const url = prefilledPaymentLink(savedUrl, {
      amount: totalDue,
      invoiceNumbers: selectedInvoices.map((row) => row.invoicenumber),
    });
    if (!isSafePaymentLink(url)) return;
    window.open(url, "_blank", "noopener,noreferrer");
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
                {selectedInvoices.map((row) => (
                  <tr key={row._id} className="transition-colors hover:bg-muted/40">
                    <td className="px-4 py-3 font-medium text-foreground">{row.invoicenumber}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.invoiceStatus}</td>
                    <td className="px-4 py-3 font-semibold text-foreground">${balanceOf(row).toFixed(2)}</td>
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
          <div className="p-5 flex flex-col gap-4">
            {loading && <p className="text-sm text-muted-foreground">Loading payment options…</p>}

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
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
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
