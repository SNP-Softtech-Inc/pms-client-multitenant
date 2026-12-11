import { Banknote, CalendarCheck, FileSignature, FileText, MessageSquare } from "lucide-react";

import { cn } from "../../lib/utils";
import { Skeleton } from "../ui/skeleton";
import { HOME_TONES } from "./HomeSection";

// The count cards at the top of Home, from the new client design
// (pms-client-design/src/pages/Home.jsx). Display only (user, 12-11): they show
// the numbers but do not link anywhere. Each value is null until its list has
// loaded, and shows a placeholder until then.

const CARDS = [
  { key: "chats", label: "Chats", icon: MessageSquare, tone: HOME_TONES.chats },
  { key: "invoices", label: "Invoices", icon: Banknote, tone: HOME_TONES.invoices },
  { key: "proposals", label: "Proposals & ELs", icon: FileSignature, tone: HOME_TONES.proposals },
  { key: "organizers", label: "Organizers", icon: CalendarCheck, tone: HOME_TONES.organizers },
  { key: "documents", label: "Documents", icon: FileText, tone: HOME_TONES.documents },
];

export const formatMoney = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(n) || 0);

/** values: { chats: {value, extra} | null, invoices: ..., ... } */
export default function HomeSummary({ values }) {
  return (
    <section aria-label="Pending work by category" className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-6 xl:grid-cols-5">
      {CARDS.map((card, i) => {
        const { key, label, icon: Icon, tone } = card;
        const v = values[key];
        return (
          <div
            key={key}
            className={cn(
              "flex min-w-0 flex-col justify-between gap-3 rounded-xl border bg-card p-4 shadow-card sm:gap-4 sm:p-5 xl:col-span-1",
              // 2 per row on phones (last one full width); 3 + 2 on tablets; 5 in a row on desktop
              i < 3 ? "md:col-span-2" : "md:col-span-3",
              i === CARDS.length - 1 && "col-span-2"
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5 text-sm font-medium leading-tight text-muted-foreground">
              <span
                className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ring-black/5 dark:ring-white/10", tone)}
                aria-hidden="true"
              >
                <Icon className="h-4 w-4" />
              </span>
              {label}
            </span>
            {v ? (
              <span className="flex flex-wrap items-baseline gap-x-2 text-xl font-semibold tracking-tight tabular-nums text-foreground sm:text-2xl">
                {v.value}
                <span className="text-sm font-normal tracking-normal text-muted-foreground">{v.extra}</span>
              </span>
            ) : (
              <Skeleton className="h-7 w-20" aria-label={`Loading ${label}`} />
            )}
          </div>
        );
      })}
    </section>
  );
}
