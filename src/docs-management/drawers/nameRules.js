// Name checks for new folders and renames (v1.46.0), from the design's
// lib/folderTree.js nameError. Only what is certainly wrong is caught here;
// the server still decides (for example when the name is already taken),
// and its reason is shown as it gives it.

const BAD_CHARS = /[\\/:*?"<>|]/;

/** Why `name` can't be used, or "" if it can. */
export const nameError = (name, kind = "folder") => {
  const n = String(name || "").trim();
  if (!n) return `Enter a ${kind} name.`;
  if (BAD_CHARS.test(n)) return 'A name can’t contain \\ / : * ? " < > |';
  if (n === "." || n === "..") return "That name can’t be used.";
  return "";
};
