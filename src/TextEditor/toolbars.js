// CKEditor toolbars (v1.53.0).
//
// FULL: every tool, as before - for longer writing.
// CHAT: the chat message box. Clients write short messages; fonts, headings,
// tables and code blocks only crowded a one-line box (and wrapped onto a
// second toolbar row on phones). Anything that does not fit goes into the
// "⋮" menu instead of wrapping.

export const FULL_TOOLBAR = [
  "undo", "redo", "|",
  "emoji", "shortcodes", "attachFile", "|",
  "heading", "|",
  "fontFamily", "fontSize", "|",
  "fontColor", "fontBackgroundColor", "|",
  "bold", "italic", "underline", "strikethrough", "|",
  "alignment", "|",
  "bulletedList", "numberedList", "|",
  "link", "insertTable", "blockQuote", "code", "codeBlock", "insertImage",
];

export const CHAT_TOOLBAR = {
  items: ["emoji", "attachFile", "|", "bold", "italic", "underline", "|", "bulletedList", "numberedList", "|", "link"],
  shouldNotGroupWhenFull: false,
};

export const toolbarFor = (variant) => (variant === "chat" ? CHAT_TOOLBAR : FULL_TOOLBAR);
