import { MessageSquare, SquarePen } from "lucide-react";
import { Button } from "../ui/button";
import { Skeleton } from "../ui/skeleton";
import { cn } from "../../lib/utils";

// Left pane of Chats & Tasks (new client design, pms-client-design
// components/chat/ChatList.jsx). Presentation only: the page loads the chats
// and decides what happens on click.

/** Messages from the firm that the client hasn't read yet. */
export const countUnread = (chat) =>
  (chat.description || []).filter((msg) => !msg.isRead && msg.fromwhome === "Admin").length;

/** "You: …" / "Ana: …" preview of the last message, HTML decoded, 40 characters. */
export function lastMessagePreview(chat) {
  const messages = chat.description || [];
  const latest = messages[messages.length - 1];
  if (!latest) return "No messages yet";
  // Read .textContent instead of stripping tags with a regex, so entities
  // such as &nbsp; are decoded rather than shown literally.
  const text = latest.message
    ? new DOMParser().parseFromString(latest.message, "text/html").body.textContent.trim()
    : "";
  const sender = latest.fromwhome === "client" ? "You" : latest.senderid || "";
  return `${sender}: ${text.length > 40 ? text.slice(0, 40) + "..." : text}`;
}

const shortDate = (iso) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "2-digit" }).replace(",", "");

export default function ChatList({ chats, loading, selectedId, onSelect, onNewChat }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <h2 className="text-base font-semibold">Chats</h2>
        <Button size="sm" onClick={onNewChat}>
          <SquarePen />
          New Chat
        </Button>
      </div>

      {loading ? (
        <div className="flex flex-col" role="status" aria-label="Loading chats">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-start gap-3 border-b border-border/60 px-4 py-3.5">
              <Skeleton className="h-11 w-11 rounded-full" />
              <div className="flex-1 space-y-2 pt-1">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
          <span className="sr-only">Loading chats...</span>
        </div>
      ) : chats.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">No chats found</p>
      ) : (
        <ul className="flex-1 overflow-y-auto" aria-label="Chats">
          {chats.map((chat) => {
            const unread = countUnread(chat);
            const active = chat._id === selectedId;
            return (
              <li key={chat._id}>
                <button
                  type="button"
                  onClick={() => onSelect(chat._id)}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "flex w-full items-start gap-3 border-b border-border/60 px-4 py-3.5 text-left transition-colors focus-visible:bg-muted focus-visible:outline-none",
                    active ? "bg-accent dark:bg-primary/15" : "hover:bg-muted"
                  )}
                >
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary dark:bg-primary/20"
                    aria-hidden="true"
                  >
                    <MessageSquare className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-semibold">{chat.chatsubject}</span>
                      <span className={cn("shrink-0 text-xs", unread ? "font-semibold text-primary" : "text-muted-foreground")}>
                        {shortDate(chat.updatedAt)}
                      </span>
                    </span>
                    <span className="mt-0.5 flex items-center justify-between gap-2">
                      <span className={cn("truncate text-sm", unread ? "font-medium text-foreground" : "text-muted-foreground")}>
                        {lastMessagePreview(chat)}
                      </span>
                      {unread > 0 && (
                        <span
                          title={`${unread} unread`}
                          className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground"
                        >
                          {unread}
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">Chat with {chat.accountid?.accountName}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
