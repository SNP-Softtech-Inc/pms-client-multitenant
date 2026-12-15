import { useState } from "react";
import { CheckSquare, ChevronDown, X } from "lucide-react";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { Skeleton } from "../ui/skeleton";
import { cn } from "../../lib/utils";

// Right pane of Chats & Tasks (new client design, pms-client-design
// components/chat/TasksPanel.jsx). Presentation only: onToggle(taskId) saves
// the change; the client's tasks have no due dates, so none are shown.
// loading: the chat is still on its way - placeholders, not "No tasks".
export default function TasksPanel({ tasks, onToggle, onClose, loading = false }) {
  const [showDone, setShowDone] = useState(false);
  const open = tasks.filter((t) => !t.checked);
  const done = tasks.filter((t) => t.checked);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <div>
          <h2 className="text-base font-semibold">Tasks</h2>
          {loading ? (
            <Skeleton className="mt-1.5 h-3.5 w-24" />
          ) : (
            <p className="text-sm text-muted-foreground">
              {open.length} open · {done.length} done
            </p>
          )}
        </div>
        {onClose && (
          <Button variant="ghost" size="icon" className="xl:hidden" onClick={onClose} aria-label="Close tasks">
            <X />
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex flex-col gap-4 px-4 py-4" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-4 w-4 flex-none rounded" />
                <Skeleton className={cn("h-4", i === 1 ? "w-2/3" : "w-4/5")} />
              </div>
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center text-muted-foreground">
            <CheckSquare className="h-7 w-7 opacity-30" aria-hidden="true" />
            <p className="text-sm">No tasks assigned</p>
          </div>
        ) : open.length === 0 ? (
          <p className="px-4 py-5 text-sm text-muted-foreground">All tasks in this chat are done.</p>
        ) : (
          <ul>
            {open.map((t) => (
              <TaskRow key={t.id} task={t} onToggle={onToggle} />
            ))}
          </ul>
        )}

        {done.length > 0 && (
          <div className="border-t">
            <button
              type="button"
              onClick={() => setShowDone((s) => !s)}
              aria-expanded={showDone}
              className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-muted-foreground hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
            >
              Completed ({done.length})
              <ChevronDown className={cn("h-4 w-4 transition-transform", showDone && "rotate-180")} aria-hidden="true" />
            </button>
            {/* Kept in the page while collapsed (hidden), so the list doesn't
                reflow and a ticked task can still be found and unticked. */}
            <ul hidden={!showDone}>
              {done.map((t) => (
                <TaskRow key={t.id} task={t} onToggle={onToggle} />
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function TaskRow({ task, onToggle }) {
  const id = `task-${task.id}`;
  return (
    <li className="flex items-start gap-3 border-b border-border/60 px-4 py-3.5 last:border-0">
      <Checkbox id={id} checked={Boolean(task.checked)} onCheckedChange={() => onToggle(task.id)} className="mt-1" />
      <label htmlFor={id} className="flex-1 cursor-pointer">
        <span className={cn("block font-medium leading-snug", task.checked && "text-muted-foreground line-through")}>
          {task.text}
        </span>
      </label>
    </li>
  );
}
