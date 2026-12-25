// How a chat message's HTML is shown in the client portal (v1.53.0).
//
// Messages are HTML from the rich-text editor. Two things made them look
// broken:
//   - Attachments are written as several indented lines (TextEditor
//     buildFileHtml). The bubble kept every space and line break
//     (whitespace-pre-wrap), so each file showed blank lines and an indent.
//   - Files were plain blue links, hard to tell apart from text.
//
// renderMessageHtml tidies the markup and turns each attachment link
// ("📎 name (size)") into a file card. Only the display changes: stored
// messages are not touched, so messages sent before this look right too.

const PAPERCLIP = "📎";
const SAFE_URL = /^(https?:|blob:|\/)/i;

/** True when the message has no HTML tags: plain text keeps its line breaks. */
export const isPlainText = (value) => typeof value === "string" && !/<\/?[a-z][^>]*>/i.test(value);

/** HTML on one line: no whitespace between tags. New attachments are saved like this. */
export const oneLine = (html) => String(html || "").replace(/>\s+</g, "><").trim();

/** "📎 2024 chat.pdf (52 KB)" → { name: "2024 chat.pdf", size: "52 KB" } */
export const parseFileLabel = (text) => {
  const label = String(text || "").replace(PAPERCLIP, "").replace(/\s+/g, " ").trim();
  const m = label.match(/^(.*?)\s*\(([^()]*)\)$/);
  return m ? { name: m[1].trim(), size: m[2].trim() } : { name: label, size: "" };
};

const fileCard = (doc, href, { name, size }) => {
  const card = doc.createElement(href ? "a" : "span");
  card.className = "chat-file";
  if (href) {
    card.setAttribute("href", href);
    card.setAttribute("target", "_blank");
    card.setAttribute("rel", "noopener noreferrer");
    card.setAttribute("title", `Open ${name}`);
  }
  const icon = doc.createElement("span");
  icon.className = "chat-file__icon";
  icon.setAttribute("aria-hidden", "true");
  const text = doc.createElement("span");
  text.className = "chat-file__text";
  const nameEl = doc.createElement("span");
  nameEl.className = "chat-file__name";
  nameEl.textContent = name;
  text.appendChild(nameEl);
  if (size) {
    const sizeEl = doc.createElement("span");
    sizeEl.className = "chat-file__size";
    sizeEl.textContent = size;
    text.appendChild(sizeEl);
  }
  card.append(icon, text);
  return card;
};

/** The message's HTML as shown in the bubble. Plain text is returned as it is. */
export const renderMessageHtml = (value) => {
  if (typeof value !== "string") return "No message available";
  if (isPlainText(value)) return value;

  const doc = new DOMParser().parseFromString(`<body>${oneLine(value)}</body>`, "text/html");
  const { body } = doc;

  // Attachment links: <a> whose text starts with the paperclip.
  for (const a of Array.from(body.querySelectorAll("a"))) {
    if (a.querySelector("img") || !a.textContent.trim().startsWith(PAPERCLIP)) continue;
    const href = a.getAttribute("href") || "";
    const card = fileCard(doc, SAFE_URL.test(href.trim()) ? href.trim() : "", parseFileLabel(a.textContent));
    // The editor wraps each file in its own <div>: replace the wrapper, so
    // the cards are siblings and stack with even spacing.
    const wrapper = a.parentElement;
    if (wrapper && wrapper !== body && wrapper.tagName === "DIV" && wrapper.textContent.trim() === a.textContent.trim()) {
      wrapper.replaceWith(card);
    } else {
      a.replaceWith(card);
    }
  }
  // Files without a link ("📎 name (size)" in a bare <div>).
  for (const div of Array.from(body.querySelectorAll("div"))) {
    if (div.children.length <= 1 && !div.querySelector("a, img, .chat-file") && div.textContent.trim().startsWith(PAPERCLIP)) {
      div.replaceWith(fileCard(doc, "", parseFileLabel(div.textContent)));
    }
  }
  // Empty paragraphs the editor leaves behind add blank space.
  for (const p of Array.from(body.querySelectorAll("p"))) {
    if (!p.textContent.trim() && !p.querySelector("img, br + br")) p.remove();
  }
  return body.innerHTML;
};
