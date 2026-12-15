import { useEffect, useState } from "react";
import { Check } from "lucide-react";

import { invoiceAPI, organizerAPI, proposalAPI } from "../../services/api";
import logger from "../../lib/logger";
import { Skeleton } from "../ui/skeleton";
import { formatMoney } from "./HomeSummary";

// "Recently completed" from the new client design. The portal has no activity
// history, so (user, 12-11) it is built from what the Billing, Proposals and
// Organizers pages already load, with the same calls: paid invoices (paid
// date), signed proposals (signed date) and completed organizers (last update).
// Read only.

const MAX_ITEMS = 5;

const toDate = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d) ? null : d;
};

const formatDate = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

export function buildRecentlyCompleted({ invoices = [], proposals = [], organizers = [] }) {
  const items = [];
  invoices.forEach((inv) => {
    const date = toDate(inv.lastPaid) || toDate(inv.updatedAt);
    if (String(inv.invoiceStatus || "").toLowerCase() === "paid" && date) {
      items.push({
        id: `inv-${inv._id}`,
        title: `Paid Invoice # ${inv.invoicenumber} · ${formatMoney(inv.summary?.total ?? inv.paidAmount)}`,
        date,
      });
    }
  });
  proposals.forEach((p) => {
    const date = toDate(p.signedAt) || toDate(p.updatedAt);
    if (p.status === "Signed" && date) {
      items.push({ id: `prop-${p._id}`, title: `Signed ${p.general?.proposalName || "proposal"}`, date });
    }
  });
  organizers.forEach((o) => {
    const date = toDate(o.updatedAt);
    if (o.status === "Completed" && date) {
      items.push({ id: `org-${o._id}`, title: `Completed ${o.organizerName || "organizer"}`, date });
    }
  });
  return items.sort((a, b) => b.date - a.date).slice(0, MAX_ITEMS);
}

export default function RecentlyCompleted({ accountId }) {
  const [items, setItems] = useState(null);

  useEffect(() => {
    if (!accountId) return undefined;
    let alive = true;
    // Each list on its own: one failing must not hide the others.
    const safe = (p, pick) => p.then(pick).catch((err) => {
      logger.error("Recently completed: a list could not be loaded", err);
      return [];
    });
    Promise.all([
      safe(invoiceAPI.getInvoiceListByAccountId(accountId), (r) => r.data?.invoice || []),
      safe(proposalAPI.getAccountProposalsByAccountIds([accountId]), (r) => r.data?.proposallist || []),
      safe(organizerAPI.getActiveOrganizerByAccountId(accountId, true), (r) => r.data?.organizerAccountWise || []),
    ]).then(([invoices, proposals, organizers]) => {
      if (alive) setItems(buildRecentlyCompleted({ invoices, proposals, organizers }));
    });
    return () => {
      alive = false;
    };
  }, [accountId]);

  return (
    <section aria-labelledby="home-recent-title" className="rounded-xl border bg-card text-card-foreground shadow-card">
      <div className="p-6 pb-4">
        <h2 id="home-recent-title" className="text-base font-semibold leading-none tracking-tight">
          Recently completed
        </h2>
      </div>
      <div className="p-6 pt-0">
        {items === null ? (
          <div className="space-y-3">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-4/5" />
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing completed yet.</p>
        ) : (
          <ul className="space-y-3.5">
            {items.map((c) => (
              <li key={c.id} className="grid grid-cols-[22px_1fr] gap-2.5 text-sm">
                <span
                  className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-600/15 dark:bg-emerald-500/10 dark:text-emerald-400"
                  aria-hidden="true"
                >
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                <span className="font-medium text-foreground">
                  {c.title}
                  <span className="block text-xs font-normal text-muted-foreground">{formatDate(c.date)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
