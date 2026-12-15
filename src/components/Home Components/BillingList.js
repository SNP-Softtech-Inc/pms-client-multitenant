import React, { useState, useEffect } from "react";
// import Box from "@mui/material/Box";
// import Paper from "@mui/material/Paper";
// import { useTheme } from "@mui/material/styles";
// import { Stack, Typography } from "@mui/material";
// import PaymentIcon from "@mui/icons-material/Payment";
import { useNavigate } from "react-router-dom";
import { invoiceAPI, accountDocsAPI } from "../../services/api"; // ✅ adjust path if needed
import { useAutoRefresh } from "../../hooks/useAutoRefresh";
import { useToast } from "../../hooks/useToast";
import { CreditCard, Lock, X } from "lucide-react";
import { HomeSection, HomeRows, HomeRow, HOME_TONES } from "../home/HomeSection";
import PayInvoice from "../../pages/Billing/PayInvoice";
import { documentsLockedBy } from "../../lib/lockedDocs";
import { previewUrl } from "../../lib/filePreview";
import logger from "../../lib/logger";
import { formatMoney } from "../home/HomeSummary";

// PMS-38 (v1.23.0): open a document whose lock was just paid off. Office
// files go through the Office viewer (PMS-109); anything a tab cannot show,
// or a tab the popup blocker refused, downloads instead.
const openPaidDocument = ({ path, name }) => {
  const fileUrl = `${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${path}`;
  const download = () => {
    const link = document.createElement("a");
    link.href = fileUrl;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  const tabUrl = previewUrl(fileUrl, name);
  if (!tabUrl) return download();
  // No "noopener" in the features: it makes window.open return null even on
  // success, and a blocked tab could no longer be told apart.
  const tab = window.open(tabUrl, "_blank");
  if (!tab) return download();
  try {
    tab.opener = null;
  } catch {
    // Cross-origin tabs will not allow this; nothing to do.
  }
};

// "Sent Nov 28" under a row title, when the item has a date.
const sentOn = (v) => {
  const d = v ? new Date(v) : null;
  return d && !isNaN(d) ? `Sent ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : null;
};

// What is still owed on an invoice: the balance the server keeps, else total less paid.
const balanceOf = (inv) =>
  typeof inv?.balanceDueAmount === "number"
    ? inv.balanceDueAmount
    : (Number(inv?.summary?.total) || 0) - (Number(inv?.paidAmount) || 0);

const BillingList = ({ accountId, onSummary }) => {
  // const theme = useTheme();
  const navigate = useNavigate();
  const toast = useToast();

  const [billingInvoices, setBillingInvoices] = useState([]);
  // Shown (with "All done") once loaded, as in the design; hidden while loading or on error.
  const [loaded, setLoaded] = useState(false);
  // Home count cards (display only): report what is pending once loaded.
  useEffect(() => {
    if (loaded) onSummary?.({ count: billingInvoices.length, amount: billingInvoices.reduce((sum, inv) => sum + balanceOf(inv), 0) });
  }, [loaded, billingInvoices, onSummary]);
  // PMS-38: the invoice being checked for locked documents, and the pay
  // dialog ({ invoice, unlocks, stillLocked }) when paying it unlocks one.
  const [checkingId, setCheckingId] = useState(null);
  const [payDialog, setPayDialog] = useState(null);

  const fetchInvoices = async () => {
    try {
      const response = await invoiceAPI.getPendingInvoicesByAccountId(accountId);
logger.log("responce",response.data)
      // Axios response structure
      setBillingInvoices(response.data?.invoice || []);
      setLoaded(true);
      
    } catch (error) {
      logger.error("Error fetching invoices:", error);
    }
  };

  useEffect(() => {
    if (accountId) {
      fetchInvoices();
    }
  }, [accountId]);

  useAutoRefresh(fetchInvoices, { enabled: Boolean(accountId) });

  const goToPayPage = (invoice) => {
    navigate("/payinvoice", {
      state: {
        selectedInvoices: [invoice],
        accountName: invoice?.account?.accountName,
      },
    });
  };

  // PMS-38: if paying this invoice unlocks a document, pay in a dialog here
  // and open the document afterwards, as Documents does. Otherwise - or if
  // the documents cannot be checked - the pay page as before.
  const handlePayInvoice = async (invoice) => {
    if (checkingId) return;
    setCheckingId(invoice?._id || "checking");
    try {
      const res = await accountDocsAPI.clientListFoldersAndFiles(accountId);
      const { unlocks, stillLocked } = documentsLockedBy(res?.data?.contents, invoice?._id);
      if (unlocks.length) {
        setPayDialog({ invoice, unlocks, stillLocked });
        return;
      }
    } catch (err) {
      logger.error("Could not check for locked documents:", err);
    } finally {
      setCheckingId(null);
    }
    goToPayPage(invoice);
  };

  const closePayDialog = () => setPayDialog(null);

  const handlePaidInline = async () => {
    const unlocks = payDialog?.unlocks || [];
    setPayDialog(null);

    // Straight away, before any await, so a popup blocker is less likely to
    // stop it. One tab only: browsers block the rest.
    if (unlocks[0]) openPaidDocument(unlocks[0]);
    if (unlocks.length > 1) {
      toast.info(
        `${unlocks.length - 1} more document${unlocks.length > 2 ? "s are" : " is"} now unlocked. Open ${unlocks.length > 2 ? "them" : "it"} from Documents.`
      );
    }

    try {
      await fetchInvoices();
    } catch (err) {
      logger.error("Failed to refresh invoices after payment:", err);
    }
  };

  return (
    // <>
    //   {billingInvoices.length > 0 && (
    //     <Box>
    //       <Stack
    //         sx={{
    //           display: "flex",
    //           alignItems: "center",
    //           justifyContent: "space-between",
    //           flexDirection: "row",
    //         }}
    //       >
    //         <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
    //           Billing ({billingInvoices.length})
    //         </Typography>
    //       </Stack>

    //       <Box mt={2}>
    //         {billingInvoices.map((invoice) => (
    //           <Stack key={invoice._id} mb={1.5}>
    //             <Paper
    //               onClick={() => handlePayInvoice(invoice)}
    //               sx={{
    //                 p: 2,
    //                 borderRadius: 2,
    //                 boxShadow: 1,
    //                 cursor: "pointer",
    //                 transition: "all 0.3s",
    //                 "&:hover .paysign-link": {
    //                   opacity: 1,
    //                   visibility: "visible",
    //                 },
    //               }}
    //             >
    //               <Box display="flex" alignItems="center" gap={1}>
    //                 <PaymentIcon
    //                   fontSize="small"
    //                   sx={{ color: theme.palette.success.main }}
    //                 />
    //                 <Typography variant="subtitle2">
    //                   Pay Invoice ${invoice?.summary?.total}
    //                 </Typography>
    //               </Box>

    //               <Box
    //                 sx={{
    //                   display: "flex",
    //                   justifyContent: "space-between",
    //                   mt: 1,
    //                 }}
    //               >
    //                 <Typography variant="body2" color="text.secondary">
    //                   # {invoice.invoicenumber}
    //                 </Typography>

    //                 <Typography
    //                   className="paysign-link"
    //                   color="primary"
    //                   variant="subtitle2"
    //                   sx={{
    //                     fontSize: 14,
    //                     opacity: 0,
    //                     visibility: "hidden",
    //                     transition: "all 0.3s",
    //                     fontWeight: 600,
    //                   }}
    //                 >
    //                   Pay
    //                 </Typography>
    //               </Box>
    //             </Paper>
    //           </Stack>
    //         ))}
    //       </Box>
    //     </Box>
    //   )}
    // </>
     <>
      {/* New client design: one card per category (components/home/HomeSection) */}
      {(loaded || billingInvoices.length > 0) && (
        <HomeSection
          id="billing"
          icon={CreditCard}
          tone={HOME_TONES.invoices}
          title="Invoices"
          subtitle={billingInvoices.length ? `${billingInvoices.length} unpaid` : "All done"}
          viewAllTo="/billing"
          empty={billingInvoices.length === 0 && "No unpaid invoices."}
        >
          <HomeRows>
            {billingInvoices.map((invoice, index) => (
              <HomeRow
                key={index}
                onClick={() => handlePayInvoice(invoice)}
                title={`Invoice # ${invoice.invoicenumber}${invoice.description ? ` · ${invoice.description}` : ""}`}
                meta={
                  [
                    sentOn(invoice.invoicedate),
                    Number(invoice.paidAmount) > 0 ? `${formatMoney(invoice.paidAmount)} already paid` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Pay Invoice"
                }
                aside={
                  <span className="font-semibold tabular-nums text-foreground">
                    {formatMoney(balanceOf(invoice))}
                  </span>
                }
                action="Pay"
                busy={Boolean(checkingId && checkingId === (invoice?._id || "checking"))}
              />
            ))}
          </HomeRows>
        </HomeSection>
      )}

      {/* PMS-38: paying here unlocks a document, which opens afterwards. */}
      {payDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-md p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pay invoice"
            className="bg-card text-foreground border border-border rounded-xl shadow-xl w-[min(760px,95vw)] max-h-[95vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-border">
              <div className="min-w-0">
                <h3 className="font-semibold">Pay invoice # {payDialog.invoice?.invoicenumber}</h3>
                <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
                  <Lock size={13} className="shrink-0" />
                  <span className="truncate">
                    Paying this unlocks{" "}
                    {payDialog.unlocks.length === 1
                      ? payDialog.unlocks[0].name
                      : `${payDialog.unlocks.length} documents`}
                    , which opens when payment succeeds.
                  </span>
                </p>
                {payDialog.stillLocked.length > 0 && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {payDialog.stillLocked.length === 1
                      ? `${payDialog.stillLocked[0].name} is also locked by another invoice and stays locked until that is paid.`
                      : `${payDialog.stillLocked.length} other documents are also locked by another invoice and stay locked until that is paid.`}
                  </p>
                )}
              </div>
              <button
                onClick={closePayDialog}
                aria-label="Close"
                className="h-9 w-9 shrink-0 rounded-lg hover:bg-muted flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <div className="px-2 py-2">
              <PayInvoice
                invoices={[payDialog.invoice]}
                accountName={payDialog.invoice?.account?.accountName}
                onPaid={handlePaidInline}
                onCancel={closePayDialog}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default BillingList;