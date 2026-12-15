// Pieces of the Documents page from the new client design
// (pms-client-design/src/components/folders/FolderExplorer.jsx, FolderTree.jsx,
// pages/documents/Documents.jsx and ui/modal.jsx). Presentation only: the page
// (DocsFolderTree.js) owns the data and every request.
import React from "react";
import {
  ChevronRight,
  FileCheck2,
  FileSignature,
  Folder,
  FolderLock,
  House,
  LayoutGrid,
  List,
  Lock,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Section } from "../components/page";
import { cn } from "../lib/utils";
import { isFirmFolder } from "../lib/docsTree";
import { FileTypeIcon } from "./docStyles";

/** Folder icon: amber, or a lock for a sealed folder. */
export function FolderGlyph({ sealed, className }) {
  return sealed ? (
    <FolderLock className={cn("h-4 w-4 flex-none text-muted-foreground", className)} aria-hidden="true" />
  ) : (
    <Folder
      className={cn("h-4 w-4 flex-none fill-amber-100 text-amber-500 dark:fill-amber-400/20 dark:text-amber-400", className)}
      aria-hidden="true"
    />
  );
}

const treeRow = (on) =>
  cn(
    "group flex items-center rounded-md transition-colors",
    on ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
  );

/**
 * Folder tree (folders only). Click a name to open the folder; the arrow
 * expands it. The firm's folder shows a lock (read only).
 * `expanded` is the page's { [path]: true } map.
 */
export function FolderSidebarTree({ items, currentPath, expanded, onToggle, onOpen }) {
  const row = (f, depth) => {
    const kids = (f.children || []).filter((c) => c.type === "folder");
    const isOpen = Boolean(expanded[f.path]);
    const on = currentPath === f.path;
    return (
      <li key={f.path} role="treeitem" aria-expanded={kids.length ? isOpen : undefined} aria-selected={on}>
        <div className={treeRow(on)} style={{ paddingLeft: depth * 14 }}>
          <button
            type="button"
            tabIndex={-1}
            aria-hidden={!kids.length}
            onClick={() => onToggle(f.path)}
            aria-label={kids.length ? `${isOpen ? "Collapse" : "Expand"} ${f.name}` : undefined}
            className={cn(
              "inline-flex h-6 w-6 flex-none items-center justify-center rounded text-muted-foreground hover:text-foreground",
              !kids.length && "invisible",
            )}
          >
            <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", isOpen && "rotate-90")} />
          </button>
          <button
            type="button"
            onClick={() => onOpen(f.path)}
            title={f.name}
            className={cn(
              "flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md pr-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
              on && "font-medium",
            )}
          >
            <FolderGlyph sealed={f.meta?.readOnly} />
            <span className="truncate">{f.name}</span>
            {depth === 0 && isFirmFolder(f) && (
              <span className="ml-auto flex-none" title="Read only">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span className="sr-only"> (read only)</span>
              </span>
            )}
          </button>
        </div>
        {isOpen && kids.length > 0 && (
          <ul role="group" className="flex flex-col gap-px">
            {kids.map((k) => row(k, depth + 1))}
          </ul>
        )}
      </li>
    );
  };
  return (
    <ul role="tree" aria-label="Folders" className="flex flex-col gap-px">
      <li role="treeitem" aria-selected={!currentPath}>
        <button
          type="button"
          onClick={() => onOpen(null)}
          className={cn(
            treeRow(!currentPath),
            "h-8 w-full gap-2 px-2 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
            !currentPath && "font-medium",
          )}
        >
          <House className="h-4 w-4 flex-none" aria-hidden="true" />
          All folders
        </button>
      </li>
      {items.filter((n) => n.type === "folder").map((f) => row(f, 0))}
    </ul>
  );
}

const crumb = (on) =>
  cn(
    "inline-flex h-7 max-w-[280px] items-center gap-1.5 truncate rounded-md px-2 transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
    on ? "font-medium text-foreground" : "text-muted-foreground",
  );

/** "All folders › Tax › Receipts"; each part opens that folder. */
export function FolderBreadcrumbs({ chain, onOpen }) {
  const last = chain[chain.length - 1];
  return (
    <nav aria-label="Folder path" className="flex min-w-0 flex-1 basis-full flex-wrap items-center gap-0.5 text-sm sm:basis-auto">
      <button type="button" onClick={() => onOpen(null)} className={crumb(!last)}>
        <House className="h-3.5 w-3.5 flex-none" aria-hidden="true" />
        All folders
      </button>
      {chain.map((f) => (
        <span key={f.path} className="flex min-w-0 items-center gap-0.5">
          <ChevronRight className="h-3.5 w-3.5 flex-none text-muted-foreground/60" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onOpen(f.path)}
            aria-current={f === last ? "page" : undefined}
            className={crumb(f === last)}
          >
            {f.name}
          </button>
        </span>
      ))}
    </nav>
  );
}

const segBtn = (on) =>
  cn(
    "inline-flex h-[26px] items-center rounded px-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
    on ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
  );

/** List / grid switch. */
export function LayoutToggle({ layout, onChange }) {
  return (
    <div role="group" aria-label="Layout" className="inline-flex h-8 items-center gap-0.5 rounded-md border bg-muted p-0.5">
      <button type="button" aria-pressed={layout === "list"} aria-label="List view" title="List view" onClick={() => onChange("list")} className={segBtn(layout === "list")}>
        <List className="h-4 w-4" />
      </button>
      <button type="button" aria-pressed={layout === "grid"} aria-label="Grid view" title="Grid view" onClick={() => onChange("grid")} className={segBtn(layout === "grid")}>
        <LayoutGrid className="h-4 w-4" />
      </button>
    </div>
  );
}

/** "Waiting for your approval or signature (n)", above the explorer. */
export function WaitingPanel({ waiting, onReview }) {
  if (!waiting.length) return null;
  return (
    <Section title={`Waiting for your approval or signature (${waiting.length})`}>
      <ul>
        {waiting.map(({ item, kind, chain }) => {
          const isSign = kind === "signature";
          const by = item.meta?.uploadedBy;
          return (
            <li key={item.path} className="flex flex-wrap items-center gap-4 border-b border-border/60 px-6 py-4 last:border-0">
              <span
                aria-hidden="true"
                className={
                  isSign
                    ? "flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                    : "flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                }
              >
                {isSign ? <FileSignature className="h-5 w-5" /> : <FileCheck2 className="h-5 w-5" />}
              </span>
              <span className="min-w-0 flex-1 basis-56">
                <span className="font-semibold">{item.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {isSign ? "Signature" : "Approval"} requested
                  {by && by !== "System" ? ` by ${by}` : ""}
                  {chain.length > 0 && ` · ${chain.map((f) => f.name).join(" › ")}`}
                </span>
              </span>
              <Button onClick={() => onReview(item)}>
                {isSign ? <FileSignature /> : <FileCheck2 />}
                {isSign ? "Review & sign" : "Review & approve"}
              </Button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/**
 * Design modal (ui/modal.jsx): title, description, body, footer with the
 * actions. Built on the Radix dialog, so use it only for our own controls.
 * `contentProps` go on the dialog panel (e.g. a drop target's handlers).
 */
export function Modal({ open = true, title, description, onClose, width = "max-w-lg", className, footer, children, contentProps }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose?.()}>
      <DialogContent className={cn("gap-0 p-0", width, className)} {...contentProps}>
        <DialogHeader className="border-b px-6 py-5">
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : (
            <DialogDescription className="sr-only">{title}</DialogDescription>
          )}
        </DialogHeader>
        {children && <div className="px-6 py-5">{children}</div>}
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t bg-muted/30 px-6 py-4">{footer}</div>}
      </DialogContent>
    </Dialog>
  );
}

/**
 * The same window as Modal, without the Radix dialog: no focus trap and
 * nothing outside it made unclickable. For windows that hold someone else's
 * code (DocuSeal's signing form, the payment step), which may open pop-ups
 * of their own outside the window. Escape closes it, unless `closeOnEscape`
 * is false (a form inside may use Escape for its own pop-ups).
 */
export function OverlayWindow({ title, description, onClose, width = "max-w-lg", maximized = false, headerAside, footer, children, bodyClassName, closeOnEscape = true }) {
  const titleId = React.useId();
  React.useEffect(() => {
    if (!onClose || !closeOnEscape) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, closeOnEscape]);
  return (
    <div className={cn("fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px]", maximized ? "p-0" : "p-4")}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "flex w-full flex-col overflow-hidden border bg-card text-card-foreground shadow-pop",
          maximized ? "h-full max-w-none rounded-none" : cn("max-h-[90vh] rounded-2xl", width),
        )}
      >
        <div className="flex flex-none items-start gap-3 border-b px-6 py-5">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-semibold leading-tight tracking-tight">
              {title}
            </h2>
            {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
          </div>
          {headerAside}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className={cn("min-h-0 flex-1 overflow-y-auto px-6 py-5", bodyClassName)}>{children}</div>
        {footer && <div className="flex flex-none flex-wrap items-center justify-end gap-2 border-t bg-muted/30 px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

/**
 * "Move to Trash?" - replaces the browser's confirm(). `items` are what is
 * being trashed (one row each, at most 5 listed).
 */
export function ConfirmTrashDialog({ items, busy, onCancel, onConfirm }) {
  if (!items) return null;
  const one = items.length === 1;
  const title = one ? `Move “${items[0].name}” to Trash?` : `Move ${items.length} items to Trash?`;
  return (
    <Modal
      title={title}
      description="You can restore it from Trash later."
      onClose={busy ? undefined : onCancel}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={onConfirm} disabled={busy}>
            <Trash2 />
            Move to Trash
          </Button>
        </>
      }
    >
      <ul className="flex flex-col gap-2">
        {items.slice(0, 5).map((it) => (
          <li key={it.path} className="flex items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2.5 text-sm">
            {it.type === "folder" ? <FolderGlyph /> : <FileTypeIcon name={it.name} tile={false} />}
            <span className="min-w-0 flex-1 truncate font-medium">{it.name}</span>
          </li>
        ))}
        {items.length > 5 && <li className="px-1 text-sm text-muted-foreground">and {items.length - 5} more</li>}
      </ul>
    </Modal>
  );
}
