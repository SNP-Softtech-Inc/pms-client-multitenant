// Approve or disapprove a document (v1.46.0), from the new client design's
// ApprovalModal and DisapproveReasonModal
// (pms-client-design/src/components/folders/DocActionModals.jsx).
//
// Step 1 shows the document - a summary card with Open, the firm's note, and
// the preview the old viewer had - with Not now / Disapprove / Approve.
// Step 2 asks why it is being disapproved: quick reasons and details, at
// least 10 characters in all. The reason goes to the firm with the
// disapproval, as before.
//
// Built on OverlayWindow, not the Radix dialog: the preview is an iframe of
// the document, and a focus trap around it gets in the way of the browser's
// own PDF viewer controls.
import React, { useState } from "react";
import { ArrowLeft, Check, CircleAlert, ExternalLink, Maximize2, Minimize2, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import { cn } from "../lib/utils";
import { OverlayWindow } from "./DocumentsExplorer";
import { FileTypeIcon } from "./docStyles";

export const QUICK_REASONS = ["Some figures look wrong", "Information is missing", "Wrong name or details", "I need to discuss this first"];
export const MIN_REASON = 10;
export const MAX_REASON = 500;

/** The reason as sent: the quick reasons picked, then the details. */
export const composeReason = (picked, details) =>
  [...picked.map((r) => `${r}.`), String(details || "").trim()].filter(Boolean).join(" ").trim();

const shortDate = (value) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "";
};

const withFitWidth = (url) => (url ? `${url}${url.includes("#") ? "&" : "#"}view=FitH` : "");

function ReviewStep({ doc, busy, onApprove, onDisapprove, onClose }) {
  const [maximized, setMaximized] = useState(false);
  const asked = shortDate(doc.createdAt);
  return (
    <OverlayWindow
      title="Review and approve"
      description="Open the document and check it. Approve it, or tell your accountant what needs to change."
      onClose={busy ? undefined : onClose}
      width="max-w-5xl"
      maximized={maximized}
      headerAside={
        <button
          type="button"
          onClick={() => setMaximized((v) => !v)}
          aria-label={maximized ? "Exit full screen" : "Full screen"}
          title={maximized ? "Exit full screen" : "Full screen"}
          className="hidden rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
        >
          {maximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      }
      bodyClassName="flex flex-col gap-4"
      footer={
        <>
          <Button type="button" variant="ghost" className="sm:mr-auto" onClick={onClose} disabled={busy}>
            Not now
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onDisapprove}
            disabled={busy}
            className="border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800 dark:border-red-500/40 dark:text-red-300 dark:hover:bg-red-500/10"
          >
            <ThumbsDown className="h-4 w-4" aria-hidden="true" /> Disapprove
          </Button>
          <Button type="button" onClick={onApprove} disabled={busy}>
            <ThumbsUp className="h-4 w-4" aria-hidden="true" /> {busy ? "Saving…" : "Approve"}
          </Button>
        </>
      }
    >
      <div className="flex flex-none items-center gap-3.5 rounded-xl border bg-card p-3.5 shadow-xs">
        <FileTypeIcon name={doc.filename} className="h-12 w-12 rounded-lg [&_svg]:h-6 [&_svg]:w-6" />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 break-words font-semibold leading-snug">{doc.filename || "Document"}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            Shared for your approval{asked ? ` · ${asked}` : ""}
          </p>
        </div>
        {doc.fileUrl && (
          <Button asChild variant="outline" size="sm" className="flex-none px-2.5 sm:px-3">
            <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${doc.filename || "the document"}`}>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Open</span>
            </a>
          </Button>
        )}
      </div>

      {doc.description && (
        <div className="flex flex-none gap-3">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-900 dark:bg-blue-500/20 dark:text-blue-200"
          >
            CPA
          </span>
          <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-muted px-4 py-3">
            <p className="text-xs font-semibold text-muted-foreground">Note from your accountant</p>
            <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-foreground">{doc.description}</p>
          </div>
        </div>
      )}

      {doc.fileUrl && (
        <div className={cn("min-h-[16rem] overflow-hidden rounded-xl border bg-muted", maximized ? "flex-1" : "h-[55vh]")}>
          <iframe src={withFitWidth(doc.fileUrl)} title={`Preview of ${doc.filename || "the document"}`} className="h-full w-full" />
        </div>
      )}
    </OverlayWindow>
  );
}

function ReasonStep({ doc, busy, onBack, onClose, onSubmit }) {
  const [picked, setPicked] = useState([]);
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");

  const reason = composeReason(picked, details);

  const togglePick = (r) => {
    setPicked((p) => (p.includes(r) ? p.filter((x) => x !== r) : [...p, r]));
    setError("");
  };

  const submit = (e) => {
    e?.preventDefault();
    if (reason.length < MIN_REASON) {
      setError(reason ? `Please add a little more detail (at least ${MIN_REASON} characters).` : "Choose a reason or describe what needs to change.");
      return;
    }
    onSubmit(reason);
  };

  return (
    <OverlayWindow
      title="Why are you disapproving?"
      description={
        <>
          <span className="font-medium text-foreground">{doc.filename || "This document"}</span> goes back to your accountant with your reason, so
          they can fix it.
        </>
      }
      onClose={busy ? undefined : onClose}
      width="max-w-xl"
      footer={
        <>
          <Button type="button" variant="ghost" className="sm:mr-auto" onClick={onBack} disabled={busy}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
          </Button>
          <Button type="button" variant="destructive" onClick={submit} disabled={busy}>
            <ThumbsDown className="h-4 w-4" aria-hidden="true" /> {busy ? "Sending…" : "Send disapproval"}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <fieldset>
          <legend className="text-sm font-medium">What’s the problem?</legend>
          <p className="text-xs text-muted-foreground">Pick any that apply.</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {QUICK_REASONS.map((r) => {
              const on = picked.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={on}
                  onClick={() => togglePick(r)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    on
                      ? "border-red-300 bg-red-50 font-medium text-red-800 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-200"
                      : "bg-card hover:bg-muted",
                  )}
                >
                  {on && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />}
                  {r}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="disapprove-reason">Details for your accountant</Label>
          <textarea
            id="disapprove-reason"
            autoFocus
            rows={4}
            maxLength={MAX_REASON}
            value={details}
            onChange={(e) => {
              setDetails(e.target.value);
              setError("");
            }}
            placeholder="e.g. Office rent for October ($2,400) is missing from expenses."
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? "reason-err" : "reason-hint"}
            className={cn(
              "w-full resize-none rounded-xl border bg-card px-4 py-3 text-base leading-relaxed text-foreground outline-none transition-shadow placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring",
              error ? "border-destructive" : "border-input",
            )}
          />
          <div className="flex items-start justify-between gap-3">
            {error ? (
              <p id="reason-err" role="alert" className="flex items-center gap-1.5 text-sm font-medium text-destructive">
                <CircleAlert className="h-4 w-4 flex-none" aria-hidden="true" />
                {error}
              </p>
            ) : (
              <p id="reason-hint" className="text-xs text-muted-foreground">
                Be specific - it helps your accountant fix it in one go.
              </p>
            )}
            <span className="flex-none text-xs tabular-nums text-muted-foreground">
              {details.length}/{MAX_REASON}
            </span>
          </div>
        </div>
      </form>
    </OverlayWindow>
  );
}

/**
 * `doc` is the approval record ({ _id, filename, fileUrl, description,
 * createdAt }). `onApprove()` and `onDisapprove(reason)` may return promises;
 * the window stays open, with its buttons disabled, while `busy`.
 */
export default function ApprovalWindow({ doc, busy, onApprove, onDisapprove, onClose }) {
  const [step, setStep] = useState("review");
  if (!doc) return null;
  if (step === "reason") {
    return <ReasonStep doc={doc} busy={busy} onBack={() => setStep("review")} onClose={onClose} onSubmit={onDisapprove} />;
  }
  return <ReviewStep doc={doc} busy={busy} onApprove={onApprove} onDisapprove={() => setStep("reason")} onClose={onClose} />;
}
