import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Receipt, CreditCard } from "lucide-react";
import { PageHeader } from "../../components/page";
import { cn } from "../../lib/utils";

// New client design: page title, then one card with the tabs along its top
// edge and the tab's table inside. Same two routes as before.
const tabClass = ({ isActive }) =>
  cn(
    "-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-t-md",
    isActive
      ? "border-primary text-foreground"
      : "border-transparent text-muted-foreground hover:text-foreground"
  );

export default function BillingLayout() {
  // /billing shows the invoice list (index route), so mark that tab there too.
  const { pathname } = useLocation();
  const onIndex = /\/billing\/?$/.test(pathname);

  return (
    <div className="w-full min-h-screen bg-background text-foreground">
      <div className="page-container py-6 sm:py-8 flex flex-col gap-6">
        <PageHeader title="Billing" description="Manage invoices and payment history." />

        <div className="min-w-0 overflow-hidden rounded-xl border bg-card shadow-card">
          {/* Tabs */}
          {/* overflow-y-hidden: the tabs sit 1px over the divider (-mb-px),
              which with overflow-x-auto alone made the bar scroll
              vertically and show a scrollbar beside the tabs. */}
          <nav aria-label="Billing" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b px-2 pt-2 sm:px-3">
            <NavLink
              to="/billing/invoices"
              end
              className={({ isActive }) => tabClass({ isActive: isActive || onIndex })}
              aria-current={onIndex ? "page" : undefined}
            >
              <Receipt className="h-4 w-4" aria-hidden="true" />
              Invoices
            </NavLink>

            <NavLink to="/billing/payments" className={tabClass}>
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              Payments
            </NavLink>
          </nav>

          {/* Child Pages */}
          <Outlet />
        </div>
      </div>
    </div>
  );
}
