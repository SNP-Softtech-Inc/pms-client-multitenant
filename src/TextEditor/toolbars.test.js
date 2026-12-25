// CKEditor toolbars (v1.53.0).
import { CHAT_TOOLBAR, FULL_TOOLBAR, toolbarFor } from "./toolbars";

test("the chat box has a short toolbar: emoji, attach, basic formatting, lists, link", () => {
  expect(toolbarFor("chat")).toBe(CHAT_TOOLBAR);
  expect(CHAT_TOOLBAR.items).toEqual(expect.arrayContaining(["emoji", "attachFile", "bold", "italic", "underline", "bulletedList", "numberedList", "link"]));
  for (const tool of ["heading", "fontFamily", "fontSize", "insertTable", "codeBlock", "insertImage"]) {
    expect(CHAT_TOOLBAR.items).not.toContain(tool);
  }
  // Groups overflow into "⋮" rather than wrapping onto a second row.
  expect(CHAT_TOOLBAR.shouldNotGroupWhenFull).toBe(false);
});

test("everywhere else keeps the full toolbar", () => {
  expect(toolbarFor(undefined)).toBe(FULL_TOOLBAR);
  expect(FULL_TOOLBAR).toEqual(expect.arrayContaining(["heading", "fontFamily", "insertTable", "attachFile"]));
});

test("the editor uses toolbarFor and the chat screens ask for the chat toolbar", () => {
  const fs = require("fs");
  const path = require("path");
  const read = (p) => fs.readFileSync(path.join(__dirname, p), "utf8");
  expect(read("TextEditor.js")).toMatch(/toolbar: toolbarFor\(variant\)/);
  expect(read("../pages/Chat&Tasks/UpdateChat.js")).toMatch(/<RichTextEditor[\s\S]{0,80}variant="chat"/);
  expect(read("../pages/Chat&Tasks/NewChat.js")).toMatch(/<RichTextEditor[\s\S]{0,80}variant="chat"/);
});

test("new attachments are saved on one line (no blank lines in the bubble)", () => {
  const fs = require("fs");
  const path = require("path");
  const src = fs.readFileSync(path.join(__dirname, "TextEditor.js"), "utf8");
  expect(src).toMatch(/const buildFileHtml = \(file\) => oneLine\(buildFileHtmlLines\(file\)\)/);
});
