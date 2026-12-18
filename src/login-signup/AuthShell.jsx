import { AlertCircle, CheckCircle2, ShieldCheck, X, XCircle } from "lucide-react";

// v1.52.0: the transparent logo trimmed of its empty margin, so its size is
// the logo's own.
import snpLogo from "../Images/snplogo-trimmed.png";
import { Input } from "../components/ui/input";
import { cn } from "../lib/utils";

// Sign-in screens layout from the new client design
// (pms-client-design/src/components/AuthShell.jsx): navy panel with the brand on
// the left, the form on the right. Below 1024px the panel shrinks to a compact
// bar so the form is on screen straight away. Wording is the portal's own.

/**
 * The SNP logo (v1.52.0: larger, and no white tile - asked 2026-12-17). The
 * image is transparent and its blue and orange read on the navy panel.
 */
export function BrandMark({ className }) {
  return (
    <span className={cn("inline-flex items-center", className)}>
      <img src={snpLogo} alt="SNP Tax & Financials" className="h-16 w-auto object-contain lg:h-20" />
    </span>
  );
}

const INTRO =
  "Welcome to SNP Tax & Financials, where tax management meets simplicity. Securely share documents, track your returns, and stay in touch with your tax team - all in one place.";

export const DEFAULT_PANEL = (
  <>
    <h2 className="text-4xl font-semibold leading-[1.1] tracking-tight text-white xl:text-5xl">Client Portal</h2>
    <p className="mt-6 text-lg leading-relaxed text-navy-muted">{INTRO}</p>
  </>
);

export default function AuthShell({ panel = DEFAULT_PANEL, mobileIntro = "Client Portal", children }) {
  return (
    <div className="flex min-h-screen flex-col bg-background lg:flex-row">
      {/* Phones & tablets: compact bar */}
      <section className="relative overflow-hidden bg-navy px-6 py-6 text-navy-foreground sm:px-10 lg:hidden">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative">
          <BrandMark />
          {mobileIntro && <p className="mt-4 max-w-md text-base leading-relaxed text-navy-muted">{mobileIntro}</p>}
        </div>
      </section>

      {/* Laptops & desktops: full brand panel */}
      <section className="relative hidden flex-col gap-12 overflow-hidden bg-navy px-12 py-12 text-navy-foreground lg:flex lg:w-1/2 xl:px-16">
        <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-blue-500/25 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-48 -left-32 h-[26rem] w-[26rem] rounded-full bg-indigo-500/20 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <BrandMark />
        </div>
        <div className="relative my-auto max-w-md animate-fade-up xl:max-w-lg">{panel}</div>
        <p className="relative flex items-center gap-2 text-sm text-navy-muted">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Secure tax preparation platform
        </p>
      </section>

      <main className="flex flex-1 justify-center px-6 py-10 sm:items-center sm:px-10 sm:py-12 lg:px-12">
        <div className="stagger w-full max-w-sm sm:max-w-md">{children}</div>
      </main>
    </div>
  );
}

/** Page title + one line under it. */
export function AuthHeading({ title, children }) {
  return (
    <div>
      <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-foreground">{title}</h1>
      {children && <div className="mt-1.5 text-[0.9375rem] text-muted-foreground">{children}</div>}
    </div>
  );
}

/** Error or success message. onClose adds a dismiss button. */
export function AuthAlert({ tone = "error", onClose, children }) {
  const error = tone === "error";
  const Icon = error ? AlertCircle : CheckCircle2;
  return (
    <div
      role={error ? "alert" : "status"}
      className={cn(
        "mt-6 flex items-start gap-3 rounded-lg border px-4 py-3 text-sm animate-fade-in",
        error
          ? "border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
          : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" />
      <span className="min-w-0 flex-1">{children}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss"
          className="-m-1 flex-none rounded-md p-1 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/**
 * Input with an icon on the left and, optionally, something on the right
 * (the show-password button). `invalid` turns the border red.
 */
export function IconInput({ icon: Icon, invalid = false, trailing, className, ...props }) {
  return (
    <div className="relative">
      {Icon && (
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      )}
      <Input
        aria-invalid={invalid || undefined}
        className={cn(
          "h-11",
          Icon && "pl-10",
          trailing && "pr-11",
          invalid && "border-destructive hover:border-destructive focus-visible:border-destructive focus-visible:ring-destructive/15",
          className
        )}
        {...props}
      />
      {trailing && <div className="absolute right-1.5 top-1/2 -translate-y-1/2">{trailing}</div>}
    </div>
  );
}

/** Eye button that shows or hides a password field. */
export function RevealButton({ shown, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={shown ? "Hide password" : "Show password"}
      className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </button>
  );
}

/** Small message under a field. */
export function FieldError({ children }) {
  return (
    <p className="flex items-center gap-1.5 text-xs font-medium text-destructive">
      <AlertCircle className="h-3.5 w-3.5 flex-none" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

/** One line of the password rules list. */
export function RequirementItem({ valid, text }) {
  const Icon = valid ? CheckCircle2 : XCircle;
  return (
    <li className={cn("flex items-center gap-2 py-0.5 text-sm", valid ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
      <Icon className={cn("h-4 w-4 flex-none", valid ? "text-emerald-600" : "text-muted-foreground/60")} aria-hidden="true" />
      <span>{text}</span>
    </li>
  );
}

export function PasswordRules({ children }) {
  return <ul className="rounded-lg border bg-muted/50 px-3.5 py-2.5">{children}</ul>;
}

export function Spinner({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent", className)}
    />
  );
}

/** Loading / checking-a-link state inside the layout. */
export function AuthStatus({ children }) {
  return (
    <div role="status" className="flex flex-col items-center gap-4 py-10 text-center text-muted-foreground">
      <Spinner className="h-8 w-8 text-primary" />
      <p>{children}</p>
    </div>
  );
}
