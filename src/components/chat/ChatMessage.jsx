import { formatUSDateTime } from "../../lib/usDate";
import { forwardRef } from "react";
import { Check, CheckCheck, MoreVertical, Pencil, Reply, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { cn } from "../../lib/utils";

// One message bubble in the conversation (new client design,
// pms-client-design components/chat/ChatWindow.jsx "Message"). Presentation
// only. The client's messages sit on the right, the firm's on the left.
// Reactions from the design are left out: the chat service has none.

/** Time on the bubble, e.g. "3:04 PM". The day is shown by the date divider. */
const formatTime = (iso) =>
  iso ? new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "Just now";

/** Plain text of a message's HTML, for the quote shown above a reply. */
export const quoteText = (html) =>
  typeof html === "string" ? new DOMParser().parseFromString(html, "text/html").body.textContent.trim() : "";

export default function ChatMessage({
  message,
  mine,
  grouped,
  senderName,
  highlighted,
  canEdit,
  showEditExpired,
  quote, // { name, text } of the message this one replies to, or null
  registerRef,
  onReply,
  onEdit,
  onDelete,
  onJumpToQuote,
}) {
  return (
    <li
      ref={registerRef}
      data-message-id={message._id}
      className={cn(
        "group flex animate-message-in flex-col",
        mine ? "origin-bottom-right items-end" : "origin-bottom-left items-start",
        !grouped && "mt-1.5"
      )}
    >
      <div className={cn("flex max-w-[85%] items-center gap-1.5", mine && "flex-row-reverse")}>
        {/* Bubble */}
        <div
          className={cn(
            "relative min-w-0 rounded-lg px-3 pb-1.5 pt-2 text-[15px] leading-snug shadow-sm transition-shadow",
            mine ? "bg-chat-out" : "bg-chat-in",
            !grouped && (mine ? "rounded-tr-none" : "rounded-tl-none"),
            highlighted && "ring-2 ring-primary"
          )}
        >
          {!mine && !grouped && senderName && <p className="mb-0.5 text-xs font-semibold text-primary">{senderName}</p>}
          {mine && <span className="sr-only">You: </span>}

          {quote && (
            <button
              type="button"
              onClick={onJumpToQuote}
              className="mb-1.5 block w-full rounded-md border-l-4 border-primary bg-foreground/5 px-2.5 py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="block text-xs font-semibold text-primary">{quote.name}</span>
              <span className="line-clamp-2 text-sm text-muted-foreground">{quote.text}</span>
              <span className="sr-only"> — go to original message</span>
            </button>
          )}

          {/* Messages are HTML from the rich-text editor (links, attachments) */}
          <div
            className="chat-rich-text whitespace-pre-wrap break-words"
            dangerouslySetInnerHTML={{
              __html: typeof message.message === "string" ? message.message : "No message available",
            }}
          />

          <span className="mt-0.5 flex items-center justify-end gap-1 text-[11px] text-chat-meta">
            {message.isEdited === true && <span>edited ·</span>}
            {showEditExpired && <span>Edit expired ·</span>}
            <time dateTime={message.time} title={message.time ? formatUSDateTime(message.time) : undefined}>
              {formatTime(message.time)}
            </time>
            {mine &&
              (message.isRead ? (
                <CheckCheck className="h-3.5 w-3.5 text-primary" aria-label="Read" />
              ) : (
                <Check className="h-3.5 w-3.5" aria-label="Delivered" />
              ))}
          </span>
        </div>

        {/* Actions: on hover/focus, always on touch screens */}
        <div
          className={cn(
            "flex shrink-0 items-center gap-0.5 rounded-full border bg-card p-0.5 shadow-sm transition-opacity",
            "opacity-0 focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
          )}
        >
          <ActionButton label="Reply" onClick={onReply}>
            <Reply />
          </ActionButton>

          {mine && canEdit && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <ActionButton label="More options">
                  <MoreVertical />
                </ActionButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={onEdit}>
                  <Pencil /> Edit
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onDelete} className="text-destructive focus:text-destructive">
                  <Trash2 /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </li>
  );
}

/** Small round icon button for the message actions. Forwards ref for the menu trigger. */
const ActionButton = forwardRef(({ label, children, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    aria-label={label}
    title={label}
    className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:h-4 [&_svg]:w-4"
    {...props}
  >
    {children}
  </button>
));
ActionButton.displayName = "ActionButton";
