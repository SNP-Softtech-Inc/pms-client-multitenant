// Look of the Documents page from the new client design
// (pms-client-design/src/components/folders/FolderPicker.jsx and ui/badge.jsx).
// Presentation only: no data, no handlers.
import { File, FileArchive, FileImage, FileSpreadsheet, FileText } from "lucide-react";
import { badgeVariants } from "../components/ui/badge";
import { cn } from "../lib/utils";

const FILE_TYPES = [
  { exts: ["pdf"], icon: FileText, tone: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300" },
  { exts: ["doc", "docx", "txt", "rtf", "odt", "md"], icon: FileText, tone: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300" },
  { exts: ["xls", "xlsx", "csv", "ods", "numbers"], icon: FileSpreadsheet, tone: "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300" },
  { exts: ["jpg", "jpeg", "png", "gif", "webp", "heic", "svg"], icon: FileImage, tone: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300" },
  { exts: ["zip", "rar", "7z", "gz"], icon: FileArchive, tone: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" },
];

const typeOf = (name = "") => {
  const ext = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
  return FILE_TYPES.find((t) => t.exts.includes(ext)) || { icon: File, tone: "bg-muted text-muted-foreground" };
};

/**
 * Coloured file icon picked from the file name's extension: on a soft square
 * by default, or just the coloured icon with tile={false} (list rows).
 */
export function FileTypeIcon({ name, className, tile = true }) {
  const { icon: Icon, tone } = typeOf(name);
  if (!tile) {
    const text = tone.split(" ").filter((c) => c.startsWith("text-") || c.startsWith("dark:text-"));
    return <Icon className={cn("h-4 w-4 flex-none", text, className)} aria-hidden="true" />;
  }
  return (
    <span className={cn("inline-flex h-8 w-8 flex-none items-center justify-center rounded-md", tone, className)} aria-hidden="true">
      <Icon className="h-4 w-4" />
    </span>
  );
}

/** Folder icon colour in the design (amber). */
export const FOLDER_ICON = "h-5 w-5 flex-none fill-amber-100 text-amber-500 dark:fill-amber-400/20 dark:text-amber-400";

/** Badge classes for the old chip colours: orange, green, blue, red, gray. */
const TONE_TO_VARIANT = { orange: "warning", green: "success", blue: "info", red: "danger", gray: "neutral" };
export const chipClass = (color, extra) =>
  cn(badgeVariants({ variant: TONE_TO_VARIANT[color] || "neutral", shape: "pill" }), extra);
