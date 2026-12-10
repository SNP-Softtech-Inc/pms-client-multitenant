// Shared page pieces from the new client design (pms-client-design/src/components/page.jsx). Presentation only.

/** Page title row used at the top of every portal page. */
export function PageHeader({ title, description, action }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[1.75rem] sm:leading-9">{title}</h1>
        {description && <p className="mt-1.5 text-[0.9375rem] text-muted-foreground">{description}</p>}
      </div>
      {action && (
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">{action}</div>
      )}
    </div>
  )
}

/** A titled white panel with a divider under the title. */
export function Section({ title, aside, children, className = "" }) {
  return (
    <section className={`rounded-xl border bg-card shadow-card ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-6 py-4">
        <h2 className="text-base font-semibold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

/** Title + description for a settings-style section, with an optional action on the right. */
export function SectionHeading({ title, description, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  )
}

/** Centered empty message with an icon and optional actions. */
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      {Icon && (
        <span
          className="relative mb-2 inline-flex h-12 w-12 items-center justify-center rounded-xl border bg-card text-muted-foreground shadow-raised before:absolute before:-inset-2 before:-z-10 before:rounded-2xl before:bg-muted/60"
          aria-hidden="true"
        >
          <Icon className="h-5 w-5" />
        </span>
      )}
      <p className="font-semibold">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-3 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}
