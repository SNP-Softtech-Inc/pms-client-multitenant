// Chat message display (v1.53.0).
import { isPlainText, oneLine, parseFileLabel, renderMessageHtml } from "./chatHtml";

// An attachment exactly as TextEditor.buildFileHtml wrote it before v1.53.0.
const fileHtml = (name, size, href = `https://files.example.test/${encodeURIComponent(name)}`) => `<div>
  <a href="${href}" target="_blank" rel="noopener noreferrer" style="color:#1976d2;">
    📎 ${name} <span style="color:#666;font-size:12px;">(${size})</span>
  </a>
</div>`;

const toDom = (html) => {
  const el = document.createElement("div");
  el.innerHTML = renderMessageHtml(html);
  return el;
};

test("plain text is left alone (its line breaks are kept by the bubble)", () => {
  expect(isPlainText("Hi\nthere")).toBe(true);
  expect(isPlainText("<p>Hi</p>")).toBe(false);
  expect(renderMessageHtml("Hi\nthere")).toBe("Hi\nthere");
});

test("a missing message says so", () => {
  expect(renderMessageHtml(undefined)).toBe("No message available");
});

test("oneLine removes the whitespace between tags", () => {
  expect(oneLine("<div>\n  <a>x</a>\n</div>\n")).toBe("<div><a>x</a></div>");
});

test("the file label is split into name and size", () => {
  expect(parseFileLabel("📎 2024 chat.pdf (52 KB)")).toEqual({ name: "2024 chat.pdf", size: "52 KB" });
  expect(parseFileLabel("📎 notes (final).pdf (1.2 MB)")).toEqual({ name: "notes (final).pdf", size: "1.2 MB" });
  expect(parseFileLabel("📎 scan.pdf")).toEqual({ name: "scan.pdf", size: "" });
});

test("attachments become file cards with no blank lines or indents around them", () => {
  const el = toDom(fileHtml("SNP Tax & Financials-2022.pdf", "36 KB") + "\n\n" + fileHtml("2024 chat.pdf", "52 KB"));
  const cards = el.querySelectorAll("a.chat-file");
  expect(cards).toHaveLength(2);
  expect(cards[0].querySelector(".chat-file__name").textContent).toBe("SNP Tax & Financials-2022.pdf");
  expect(cards[0].querySelector(".chat-file__size").textContent).toBe("36 KB");
  expect(cards[0].getAttribute("href")).toBe("https://files.example.test/SNP%20Tax%20%26%20Financials-2022.pdf");
  expect(cards[0].getAttribute("target")).toBe("_blank");
  expect(cards[0].getAttribute("rel")).toBe("noopener noreferrer");
  // The cards are siblings: nothing (no text nodes, no wrappers) between them.
  expect(el.childNodes).toHaveLength(2);
  expect(el.innerHTML).not.toMatch(/\n/);
});

test("a dangerous link on an attachment is dropped, the card stays", () => {
  const el = toDom(fileHtml("x.pdf", "1 KB", "javascript:alert(1)"));
  expect(el.querySelector(".chat-file").tagName).toBe("SPAN");
  expect(el.innerHTML).not.toMatch(/javascript:/i);
});

test("a file name is text, never markup", () => {
  const el = toDom('<div><a href="https://x.test/f">📎 &lt;img src=x onerror=alert(1)&gt;.pdf (1 KB)</a></div>');
  expect(el.querySelector("img")).toBeNull();
  expect(el.querySelector(".chat-file__name").textContent).toBe("<img src=x onerror=alert(1)>.pdf");
});

test("ordinary links and image attachments are not turned into cards", () => {
  const el = toDom('<p>See <a href="https://irs.gov">irs.gov</a></p><div><a href="https://x.test/a.png"><img src="https://x.test/a.png" alt="a.png"></a></div>');
  expect(el.querySelector(".chat-file")).toBeNull();
  expect(el.querySelector('a[href="https://irs.gov"]')).not.toBeNull();
  expect(el.querySelector("img")).not.toBeNull();
});

test("text and files in one message keep their order", () => {
  const el = toDom("<p>Here are the forms:</p>" + fileHtml("w2.pdf", "10 KB"));
  expect(el.firstChild.tagName).toBe("P");
  expect(el.lastChild.className).toBe("chat-file");
});

test("a file without a link (upload had no address) still shows as a card", () => {
  const el = toDom('<div>📎 scan.pdf <span style="color:#666;">(2 KB)</span></div>');
  expect(el.querySelector("span.chat-file .chat-file__name").textContent).toBe("scan.pdf");
});

test("empty paragraphs left by the editor are removed", () => {
  expect(toDom("<p>Hi</p><p>&nbsp;</p><p></p>").querySelectorAll("p")).toHaveLength(1);
});
