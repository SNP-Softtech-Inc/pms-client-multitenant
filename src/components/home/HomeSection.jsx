import { Link } from "react-router-dom";
import { ArrowRight, Check, Loader2 } from "lucide-react";

import { cn } from "../../lib/utils";

// Home cards from the new client design (pms-client-design/src/pages/Home.jsx:
// Section / Row / RowText). Presentation only: each list keeps its own data and
// click handling and passes them in.

/** Icon colours per category, as in the design. */
export const HOME_TONES = {
  chats: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
  invoices: "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300",
  proposals: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  organizers: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  documents: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  work: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
};

/** A category card: icon, title, count line, optional "View all" link, then its rows. */
export function HomeSection({ id, icon: Icon, tone, title, subtitle, viewAllTo, className, empty, children }) {
  const headingId = `home-${id}-title`;
  return (
    <section
      aria-labelledby={headingId}
      className={cn("min-w-0 flex-[1_1_24rem] overflow-hidden rounded-xl border bg-card text-card-foreground shadow-card", className)}
    >
      <div className="flex items-center gap-3 border-b px-4 py-4 sm:px-5">
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", tone)} aria-hidden="true">
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={headingId} className="text-[0.9375rem] font-semibold leading-tight tracking-tight text-foreground">
            {title}
          </h2>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {viewAllTo && (
          <Link
            to={viewAllTo}
            className="group/link flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-primary transition-colors hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            View all
            <ArrowRight className="h-4 w-4 transition-transform group-hover/link:translate-x-0.5" aria-hidden="true" />
            <span className="sr-only"> {title}</span>
          </Link>
        )}
      </div>
      {empty ? (
        <p className="flex items-center gap-2 px-5 py-5 text-sm text-muted-foreground">
          <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={3} aria-hidden="true" />
          {empty}
        </p>
      ) : (
        children
      )}
    </section>
  );
}

export function HomeRows({ children }) {
  return <ul>{children}</ul>;
}

/**
 * One pending item. The whole row is a button (as before, clicking anywhere on
 * it opens the item); `action` is the label drawn as a button on the right.
 */
export function HomeRow({ onClick, leading, title, badge, quote, meta, aside, action, primary = false, busy = false }) {
  return (
    <li className="border-b border-border/60 last:border-0">
      <button
        type="button"
        onClick={onClick}
        aria-busy={busy || undefined}
        className="group flex w-full flex-wrap items-start gap-x-4 gap-y-3 px-4 py-4 text-left transition-colors hover:bg-muted/30 focus-visible:bg-muted/30 focus-visible:outline-none sm:items-center sm:px-5"
      >
        {leading}
        <span className="min-w-0 flex-1 basis-48">
          <span className="flex flex-wrap items-center gap-2 font-medium leading-snug text-foreground">
            <span className="min-w-0 break-words">{title}</span>
            {badge}
          </span>
          {quote && <span className="mt-0.5 block truncate text-sm italic text-muted-foreground">“{quote}”</span>}
          {meta && <span className="mt-1 block text-sm text-muted-foreground">{meta}</span>}
        </span>
        <span className="flex shrink-0 items-center gap-3">
          {aside}
          {action && (
            <span
              className={cn(
                "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors",
                primary
                  ? "bg-primary text-primary-foreground shadow-xs group-hover:bg-primary/90"
                  : "border border-input bg-card shadow-xs group-hover:bg-accent group-hover:text-accent-foreground"
              )}
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-label="Opening" />}
              {action}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

/** Small count pill next to a row title (e.g. unread messages). */
export function CountPill({ children, title }) {
  return (
    <span title={title} className="rounded-full bg-primary px-1.5 text-[11px] font-semibold leading-5 text-primary-foreground">
      {children}
    </span>
  );
}
