// Folder picker from the new client design
// (pms-client-design/src/components/folders/FolderPicker.jsx), on our tree:
// folders are identified by their `path`, not an id.
//
// The firm's shared folder (and everything in it) is never offered: the
// client cannot put anything there. A sealed folder is shown but cannot be
// picked. `isDisabled(folder)` can rule out more (e.g. a folder being moved).
import React, { useState } from "react";
import { ChevronRight, House } from "lucide-react";
import { ancestorPaths } from "../lib/recordLinks";
import { isFirmFolder } from "../lib/docsTree";
import { cn } from "../lib/utils";
import { FolderGlyph } from "./DocumentsExplorer";

/** Small radio indicator (design ui/radio-dot.jsx). */
function RadioDot({ on }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex h-4 w-4 flex-none items-center justify-center rounded-full border transition-colors",
        on ? "border-primary" : "border-line-strong bg-card",
      )}
    >
      {on && <span className="h-2 w-2 rounded-full bg-primary" />}
    </span>
  );
}

/** Whether the client may put things in this folder. */
export const canReceive = (folder) =>
  Boolean(folder) && folder.type === "folder" && !isFirmFolder(folder) && !folder.meta?.readOnly;

/** "Tax › Receipts", or `rootLabel` for the top level. */
export const pathLabel = (path, rootLabel = "Top level") =>
  path ? path.split("/").filter(Boolean).join(" › ") : rootLabel;

export default function FolderPicker({
  items = [],
  value,
  onChange,
  isDisabled = () => false,
  label = "Folder",
  showRoot = false,
  rootLabel = "Top level",
  maxHeight = "max-h-60",
  expandTo,
}) {
  const [open, setOpen] = useState(() => {
    const start = expandTo ?? value;
    return new Set(start ? ancestorPaths(start) : []);
  });
  const toggle = (path) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(path)) n.delete(path);
      else n.add(path);
      return n;
    });

  const optionClass = (on, disabled) =>
    cn(
      "flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
      on ? "bg-primary/10 font-medium text-foreground" : "hover:bg-accent",
      disabled && "cursor-not-allowed opacity-40 hover:bg-transparent",
    );

  const folders = (list) => (list || []).filter((n) => n.type === "folder" && !isFirmFolder(n));

  const row = (f, depth) => {
    const kids = folders(f.children);
    const disabled = !canReceive(f) || isDisabled(f);
    const isOpen = open.has(f.path);
    const on = value === f.path;
    return (
      <li key={f.path}>
        <div className="flex items-center" style={{ paddingLeft: depth * 16 }}>
          <button
            type="button"
            aria-label={`${isOpen ? "Collapse" : "Expand"} ${f.name}`}
            disabled={!kids.length}
            onClick={() => toggle(f.path)}
            className={cn(
              "inline-flex h-6 w-6 flex-none items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground",
              !kids.length && "invisible",
            )}
          >
            <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", isOpen && "rotate-90")} />
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            title={f.meta?.readOnly ? "Sealed - nothing can be added" : undefined}
            onClick={() => onChange(f.path)}
            className={optionClass(on, disabled)}
          >
            <RadioDot on={on} />
            <FolderGlyph sealed={f.meta?.readOnly} />
            <span className="truncate">{f.name}</span>
          </button>
        </div>
        {isOpen && kids.length > 0 && <ul>{kids.map((k) => row(k, depth + 1))}</ul>}
      </li>
    );
  };

  return (
    <div role="radiogroup" aria-label={label} className={cn("overflow-y-auto rounded-lg border bg-card p-1.5", maxHeight)}>
      {showRoot && (
        <div className="flex items-center">
          <span className="h-6 w-6 flex-none" aria-hidden="true" />
          <button type="button" role="radio" aria-checked={!value} onClick={() => onChange("")} className={optionClass(!value, false)}>
            <RadioDot on={!value} />
            <House className="h-4 w-4 flex-none text-muted-foreground" aria-hidden="true" />
            {rootLabel}
          </button>
        </div>
      )}
      <ul>{folders(items).map((f) => row(f, 0))}</ul>
    </div>
  );
}
