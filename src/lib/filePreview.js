// src/lib/filePreview.js
//
// Where to send a document so it opens rather than downloads (PMS-109,
// client portal v1.21.0; the admin app has had the same since v1.88.0).
//
// Browsers cannot display Excel or Word files: opening one's raw URL in a
// new tab downloads it. Microsoft's Office viewer shows them instead. The
// viewer fetches the file from Microsoft's servers, so it only works for a
// URL reachable from the internet - true today, because /uploads/accounts is
// served without sign-in (see the admin app's decisions.md, v1.88.0).

const OFFICE_EXTS = ["xls", "xlsx", "xlsm", "xlsb", "doc", "docx"];

// What a browser tab shows by itself.
const BROWSER_EXTS = ["pdf", "jpg", "jpeg", "png", "gif", "txt"];

export const extOf = (name) => {
  const clean = String(name || "").split(/[?#]/)[0];
  const dot = clean.lastIndexOf(".");
  return dot > 0 ? clean.slice(dot + 1).toLowerCase() : "";
};

export const isOfficeFile = (name) => OFFICE_EXTS.includes(extOf(name));

export const officeViewerUrl = (fileUrl) =>
  `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}`;

/**
 * The URL to open in a tab: Office files through the viewer, files a browser
 * shows as they are, and null for anything else (which can only download).
 */
export const previewUrl = (fileUrl, name) => {
  if (!fileUrl) return null;
  if (isOfficeFile(name)) return officeViewerUrl(fileUrl);
  if (BROWSER_EXTS.includes(extOf(name))) return fileUrl;
  return null;
};
