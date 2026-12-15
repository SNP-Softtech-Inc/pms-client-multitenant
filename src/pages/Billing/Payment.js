import React from 'react'
import { useState } from 'react'
import { useEffect ,useMemo} from 'react'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {Card} from "../../components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { Badge } from "../../components/ui/badge";
import dayjs from "dayjs";
import { MoreVertical, Receipt, CreditCard } from "lucide-react";

import { invoiceAPI, accountsAPI } from '../../services/api'
import { useAutoRefresh } from "../../hooks/useAutoRefresh";
import logger from "../../lib/logger";
import { EmptyState, TableSkeletonRows } from "../../components/page";
const Payment = () => {
      const [accountId] = useState(sessionStorage.getItem("accountId"));
    const [account, setAccount] = useState(null);
const [accountInvoicesData, setAccountInvoicesData] = useState([]);
const [invoiceLoading, setInvoiceLoading] = useState(false);
const [accountLoading, setAccountLoading] = useState(false);
 const [payments, setPayments] = useState([]);
  // True from the start when there is an account to load, so the first paint
  // is the skeleton rather than "No payments found".
  const [loading, setLoading] = useState(Boolean(accountId));

  // silent (auto refresh): no skeleton, the rows on screen stay.
  const fetchPayments = async ({ silent = false } = {}) => {
    if (!accountId) return;

    try {
      if (!silent) setLoading(true);

      const res =
        await invoiceAPI.getOfflinePaymentsByAccountId(accountId);

      setPayments(res.data.payments || []);
    } catch (err) {
      logger.log(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [accountId]);

 const fetchInvoices = async () => {
  if (!accountId) return;

  try {
    setInvoiceLoading(true);

    const res = await invoiceAPI.getInvoiceListByAccountId(accountId);

    const updatedInvoices = await Promise.all(
      (res.data?.invoice || []).map(async (invoice) => {
        const overdue = isInvoiceOverdue(invoice);

        if (overdue && invoice.invoiceStatus !== "Overdue") {
          try {
            await invoiceAPI.updateInvoiceStatus(invoice.invoicenumber, {
              invoiceStatus: "Overdue",
            });

            return {
              ...invoice,
              invoiceStatus: "Overdue",
            };
          } catch (err) {
            logger.error(err);
          }
        }

        return invoice;
      })
    );

    setAccountInvoicesData(updatedInvoices);
  } catch (err) {
    logger.log(err);
  } finally {
    setInvoiceLoading(false);
  }
};

const fetchAccount = async () => {
  if (!accountId) return;

  try {
    setAccountLoading(true);

    const res = await accountsAPI.getAccountById(accountId);

    setAccount(res.data);
  } catch (err) {
    logger.log(err);
  } finally {
    setAccountLoading(false);
  }
};
useEffect(() => {
  if (!accountId) return;

  fetchPayments();
  fetchInvoices();
  fetchAccount();
}, [accountId]);

// Payments and the credit balance only. fetchInvoices is left out on purpose:
// it is written to PATCH overdue invoices, so it must not run on a timer.
useAutoRefresh(() => Promise.all([fetchPayments({ silent: true }), fetchAccount()]), {
  enabled: Boolean(accountId),
});
    const invoiceSummary = accountInvoicesData.reduce(
    (acc, invoice) => {
      const total = Number(invoice.summary?.total || 0);
      const paid = Number(invoice.paidAmount || 0);
      const balance = total - paid;

      acc.totalInvoices += 1;
      acc.totalPaid += paid;
      acc.totalUnpaid += balance > 0 ? balance : 0;
      acc.netDue += balance;

      return acc;
    },
    {
      totalInvoices: 0,
      totalPaid: 0,
      totalUnpaid: 0,
      netDue: 0,
    },
  );
  const availableCredit = account?.creaditAval || 0;
  const columns = useMemo(
    () => [
      {
        accessorKey: "paymentNumber",
        header: "Payment #",
      },
      {
        accessorKey: "paymentDate",
        header: "Date",
        cell: ({ row }) =>
          dayjs(row.original.paymentDate).format("MMM-DD-YYYY"),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const status = row.original.status;

          return (
            // New client design: Badge variants instead of solid fills.
            <Badge
              variant={
                status === "Successful"
                  ? "success"
                  : status === "Pending"
                  ? "warning"
                  : status === "Refunded"
                  ? "info"
                  : "danger"
              }
              dot={status === "Successful"}
            >
              {status}
            </Badge>
          );
        },
      },
      {
        accessorKey: "amount",
        header: "Amount",
        cell: ({ row }) =>
          `$${Number(row.original.amount || 0).toFixed(2)}`,
      },
      {
        accessorKey: "paymentMode",
        header: "Payment Method",
      },
      {
        accessorKey: "invoices",
        header: "Invoices Paid",
        cell: ({ row }) =>
          row.original.invoices?.length
            ? row.original.invoices
                .map((item) => item.invoicenumber)
                .join(", ")
            : "-",
      },
      {
        accessorKey: "refundAmt",
        header: "Refund",
        cell: ({ row }) =>
          row.original.refundAmt > 0 ? (
            <span className="text-red-500 font-medium">
              ${Number(row.original.refundAmt).toFixed(2)}
            </span>
          ) : (
            "-"
          ),
      },
      {
        accessorKey: "description",
        header: "Description",
        cell: ({ row }) => (
          <div className="max-w-[250px] truncate">
            {row.original.description || "-"}
          </div>
        ),
      },
      {
        accessorKey: "paymentProvider",
        header: "Payment Provider",
        cell: ({ row }) =>
          row.original.paymentProvider || "Offline",
      },
    ],
    []
  );

  const table = useReactTable({
    data: payments,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  // Money columns line up on the right.
  const RIGHT = new Set(["amount", "refundAmt"]);

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[960px] text-sm">
        <thead>
          <tr className="border-b bg-subtle">
            {table.getHeaderGroups()[0].headers.map((header) => (
              <th
                key={header.id}
                className={`h-10 whitespace-nowrap px-4 text-xs font-medium uppercase tracking-wide text-muted-foreground first:pl-5 ${
                  RIGHT.has(header.column.id) ? "text-right" : "text-left"
                }`}
              >
                {flexRender(
                  header.column.columnDef.header,
                  header.getContext()
                )}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {loading ? (
            <TableSkeletonRows columns={columns.length} label="Loading payments" />
          ) : table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className="border-b transition-colors last:border-0 hover:bg-muted/40"
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={`px-4 py-3.5 first:pl-5 first:font-semibold first:text-foreground ${
                      RIGHT.has(cell.column.id)
                        ? "text-right tabular-nums text-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    {flexRender(
                      cell.column.columnDef.cell,
                      cell.getContext()
                    )}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={columns.length}>
                <EmptyState
                  icon={CreditCard}
                  title="No payments found"
                  description="Payment history will appear here once a payment is received."
                />
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default Payment
