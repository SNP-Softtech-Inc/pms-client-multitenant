/* eslint-disable testing-library/no-node-access --
   the helpers find a message bubble by its markup so the same tests run on
   the old screen (no labels) and the new one. Assertions use roles/text. */
// Behaviour of the open conversation (UpdateChat): load, send, reply, edit
// within 5 minutes, delete, and the client tasks. Written against the old
// screen first and run again, assertions unchanged, against the new design.
// Only the small "how do I reach the button" helpers differ between the two.
import { TextEncoder, TextDecoder } from "util";
import React from "react";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";

global.TextEncoder = global.TextEncoder || TextEncoder;
global.TextDecoder = global.TextDecoder || TextDecoder;
// Radix menus measure themselves; jsdom has no ResizeObserver
global.ResizeObserver =
  global.ResizeObserver ||
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
window.HTMLElement.prototype.scrollIntoView = function () {};
window.HTMLElement.prototype.hasPointerCapture = () => false;
window.HTMLElement.prototype.releasePointerCapture = () => {};

// Same router workaround as src/Navbar.test.js (CRA's Jest can't read
// react-router 7's package "exports").
jest.mock("react-router-dom", () => jest.requireActual("react-router-dom/dist/index.js"), { virtual: true });
jest.mock("react-router/dom", () => jest.requireActual("react-router/dist/development/dom-export.js"), { virtual: true });
const { MemoryRouter } = require("react-router-dom");

jest.mock("../../hooks/useAutoRefresh", () => ({ useAutoRefresh: () => {} }));

// Toasts: the old screen used hooks/useToast, the new one uses sonner.
const mockToast = { success: jest.fn(), error: jest.fn(), warning: jest.fn(), info: jest.fn() };
jest.mock("../../hooks/useToast", () => ({ useToast: () => mockToast }));
jest.mock("sonner", () => ({ toast: mockToast, Toaster: () => null }));

// CKEditor can't run in jsdom: a plain textarea stands in for the editor,
// whichever module the screen imports it from.
const mockEditor = ({ value, onChange }) => (
  <textarea aria-label="Message editor" value={value} onChange={(e) => onChange(e.target.value)} />
);
jest.mock("../../TextEditor/TextEditor", () => mockEditor);
jest.mock("../../components/RichTextEditor", () => mockEditor);

jest.mock("../../services/api", () => ({
  accountsAPI: { getAccountById: jest.fn() },
  chatAPI: {
    getChatById: jest.fn(),
    sendMessageFromClient: jest.fn(),
    updateMessage: jest.fn(),
    deleteMessageForClient: jest.fn(),
    updateTaskCheckedStatus: jest.fn(),
  },
}));
const { accountsAPI, chatAPI } = require("../../services/api");
const UpdateChat = require("./UpdateChat").default;

const minutesAgo = (n) => new Date(Date.now() - n * 60 * 1000).toISOString();

const chatFixture = () => ({
  chat: {
    _id: "c1",
    chatsubject: "Missing 1099-B",
    updatedAt: minutesAgo(1),
    accountid: { accountName: "Acme Holdings" },
    description: [
      { _id: "m1", message: "<p>Please upload the 1099-B</p>", fromwhome: "Admin", senderid: "Ana", time: minutesAgo(60), isRead: true },
      { _id: "m2", message: "<p>Uploading it now</p>", fromwhome: "client", senderid: "Acme Holdings", time: minutesAgo(1), isRead: true },
      { _id: "m3", message: "<p>Old note</p>", fromwhome: "client", senderid: "Acme Holdings", time: minutesAgo(30), isRead: false },
    ],
    clienttasks: [[
      { id: "t1", text: "Upload W-2", checked: false },
      { id: "t2", text: "Sign 8879", checked: true },
    ]],
  },
});

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  sessionStorage.setItem("accountId", "acc1");
  accountsAPI.getAccountById.mockResolvedValue({ data: { accountName: "Acme Holdings" } });
  chatAPI.getChatById.mockResolvedValue({ data: chatFixture() });
  chatAPI.sendMessageFromClient.mockResolvedValue({});
  chatAPI.updateMessage.mockResolvedValue({});
  chatAPI.deleteMessageForClient.mockResolvedValue({});
  chatAPI.updateTaskCheckedStatus.mockResolvedValue({});
});

const renderChat = () =>
  render(
    <MemoryRouter>
      <UpdateChat chatId="c1" embedded />
    </MemoryRouter>
  );

// ---- helpers: the only part that depends on the screen's markup ----------

// New screen: each bubble has data-message-id, a "Reply" button and, for your
// own editable messages, a "More options" menu. Old screen: one unlabeled ⋮
// button per bubble opening a list of plain buttons (Reply / Edit / Delete).

/** The message bubble that contains this text. */
const bubble = (text) => {
  const el = screen.getByText(text);
  return el.closest("[data-message-id]") || el.closest(".rounded-2xl");
};

const isNewScreen = () => document.querySelector("[data-message-id]") !== null;
const OLD_MENU_LABELS = ["Reply", "Edit", "Delete"];
const openOldMenu = (text) => fireEvent.click(within(bubble(text)).getByRole("button"));
const oldMenuButtons = () =>
  screen.queryAllByRole("button").filter((b) => OLD_MENU_LABELS.includes(b.textContent.trim()));

/** Opens Reply for a message. */
const startReply = (text) => {
  if (isNewScreen()) {
    fireEvent.click(within(bubble(text)).getByRole("button", { name: "Reply" }));
  } else {
    openOldMenu(text);
    fireEvent.click(oldMenuButtons().find((b) => b.textContent.trim() === "Reply"));
  }
};

/** Names of the own-message actions (Edit / Delete) offered for a message. */
const ownActions = (text) => {
  if (!isNewScreen()) {
    openOldMenu(text);
    const names = oldMenuButtons().map((b) => b.textContent.trim()).filter((n) => n !== "Reply");
    fireEvent.mouseDown(document.body); // the old menu closes on an outside click
    return names;
  }
  const more = within(bubble(text)).queryByRole("button", { name: "More options" });
  if (!more) return [];
  fireEvent.keyDown(more, { key: "Enter" });
  const names = screen.queryAllByRole("menuitem").map((i) => i.textContent.trim());
  fireEvent.keyDown(document.activeElement || document.body, { key: "Escape" });
  return names;
};

const chooseOwnAction = (text, action) => {
  if (!isNewScreen()) {
    openOldMenu(text);
    fireEvent.click(oldMenuButtons().find((b) => b.textContent.trim() === action));
    return;
  }
  fireEvent.keyDown(within(bubble(text)).getByRole("button", { name: "More options" }), { key: "Enter" });
  fireEvent.click(screen.getByRole("menuitem", { name: action }));
};

/** Ticks or unticks a task (new: a real checkbox; old: clicking the row). */
const toggleTask = async (name) => {
  await screen.findByText(name);
  let box = screen.queryByRole("checkbox", { name });
  // New screen: ticked tasks sit in a collapsed "Completed (n)" list
  const completed = screen.queryByRole("button", { name: /^Completed/ });
  if (!box && completed) {
    fireEvent.click(completed);
    box = screen.queryByRole("checkbox", { name });
  }
  fireEvent.click(box || screen.getByText(name));
};

const typeMessage = (text) => fireEvent.change(screen.getByLabelText("Message editor"), { target: { value: text } });

/** Types into whichever editor currently holds this text (the edit dialog or the message box). */
const replaceText = (current, next) => fireEvent.change(screen.getByDisplayValue(current), { target: { value: next } });

// ---- tests ---------------------------------------------------------------

test("loads the chat for the client and shows its messages and tasks", async () => {
  renderChat();
  expect(await screen.findByText("Uploading it now")).toBeInTheDocument();
  expect(chatAPI.getChatById).toHaveBeenCalledWith("c1", "client");
  expect(screen.getByText("Missing 1099-B")).toBeInTheDocument();
  expect(screen.getByText("Please upload the 1099-B")).toBeInTheDocument();
  expect(screen.getByText("Ana")).toBeInTheDocument();
  expect(screen.getByText("Upload W-2")).toBeInTheDocument();
  expect(screen.getByText("Sign 8879")).toBeInTheDocument();
});

test("v1.53.0 layout: the conversation scrolls on its own and the message box is not a scroll box", async () => {
  renderChat();
  await screen.findByText("Uploading it now");
  const log = screen.getByRole("log");
  expect(log.className).toMatch(/\bmin-h-0\b/);
  expect(log.className).toMatch(/\boverflow-y-auto\b/);
  const composer = screen.getByLabelText("Message editor").closest(".chat-composer");
  expect(composer).not.toBeNull();
  // The old wrapper scrolled the whole editor, toolbar included, which let the toolbar float.
  expect(composer.className).not.toMatch(/overflow-y-auto|max-h-/);
});

test("sending posts the message as the client and reloads the chat", async () => {
  renderChat();
  await screen.findByText("Uploading it now");
  typeMessage("Here you go");
  fireEvent.click(screen.getByRole("button", { name: /^send/i }));
  await waitFor(() =>
    expect(chatAPI.sendMessageFromClient).toHaveBeenCalledWith("c1", {
      newDescriptions: [{ message: "Here you go", fromwhome: "client", senderid: "Acme Holdings", isHTML: false }],
    })
  );
  expect(mockToast.success.mock.calls[0][0]).toBe("Message sent");
  await waitFor(() => expect(chatAPI.getChatById).toHaveBeenCalledTimes(2));
});

test("the send button is disabled while the message box is empty", async () => {
  renderChat();
  await screen.findByText("Uploading it now");
  expect(screen.getByRole("button", { name: /^send/i })).toBeDisabled();
});

test("a reply carries the id of the message it answers", async () => {
  renderChat();
  await screen.findByText("Please upload the 1099-B");
  startReply("Please upload the 1099-B");
  expect(screen.getByText(/Replying to/)).toBeInTheDocument();
  typeMessage("Done");
  fireEvent.click(screen.getByRole("button", { name: /^send/i }));
  await waitFor(() => expect(chatAPI.sendMessageFromClient).toHaveBeenCalled());
  expect(chatAPI.sendMessageFromClient.mock.calls[0][1].newDescriptions[0].replyTo).toBe("m1");
});

test("own messages can be edited within 5 minutes", async () => {
  renderChat();
  await screen.findByText("Uploading it now");
  chooseOwnAction("Uploading it now", "Edit");
  replaceText("<p>Uploading it now</p>", "<p>Uploaded</p>");
  fireEvent.click(screen.getByRole("button", { name: /save changes/i }));
  await waitFor(() =>
    expect(chatAPI.updateMessage).toHaveBeenCalledWith({ chatId: "c1", messageId: "m2", newMessage: "<p>Uploaded</p>" })
  );
  expect(mockToast.success.mock.calls[0][0]).toBe("Message updated successfully");
});

test("own messages can be deleted within 5 minutes", async () => {
  renderChat();
  await screen.findByText("Uploading it now");
  chooseOwnAction("Uploading it now", "Delete");
  await waitFor(() => expect(chatAPI.deleteMessageForClient).toHaveBeenCalledWith("c1", "m2"));
  expect(mockToast.success.mock.calls[0][0]).toBe("Message deleted successfully");
});

test("after 5 minutes, and for the firm's messages, there is no Edit or Delete", async () => {
  renderChat();
  await screen.findByText("Old note");
  expect(ownActions("Old note")).toEqual([]);
  expect(ownActions("Please upload the 1099-B")).toEqual([]);
});

test("ticking the last open task saves all tasks and posts the completion note", async () => {
  renderChat();
  await toggleTask("Upload W-2");
  await waitFor(() =>
    expect(chatAPI.updateTaskCheckedStatus).toHaveBeenCalledWith({
      chatId: "c1",
      taskUpdates: [
        { id: "t1", text: "Upload W-2", checked: true },
        { id: "t2", text: "Sign 8879", checked: true },
      ],
    })
  );
  await waitFor(() => expect(chatAPI.sendMessageFromClient).toHaveBeenCalled());
  expect(chatAPI.sendMessageFromClient.mock.calls[0][1].newDescriptions[0].message).toMatch(/^completed client tasks/);
});

test("unticking a task saves it without posting a note", async () => {
  renderChat();
  await toggleTask("Sign 8879");
  await waitFor(() => expect(chatAPI.updateTaskCheckedStatus).toHaveBeenCalled());
  expect(chatAPI.updateTaskCheckedStatus.mock.calls[0][0].taskUpdates[1]).toEqual({ id: "t2", text: "Sign 8879", checked: false });
  expect(chatAPI.sendMessageFromClient).not.toHaveBeenCalled();
});

test("an empty chat says so", async () => {
  chatAPI.getChatById.mockResolvedValue({
    data: { chat: { ...chatFixture().chat, description: [], clienttasks: [] } },
  });
  renderChat();
  expect(await screen.findByText("No messages yet")).toBeInTheDocument();
  expect(screen.getByText("No tasks assigned")).toBeInTheDocument();
});

// A request that answers only when the test says so.
const later = () => {
  let answer;
  const promise = new Promise((resolve) => {
    answer = resolve;
  });
  return { promise, answer: (value) => act(async () => answer(value)) };
};

test("an opening chat shows a skeleton, not 'No messages yet' or 'No tasks assigned'", async () => {
  const res = later();
  chatAPI.getChatById.mockReturnValue(res.promise);
  renderChat();
  expect(screen.getByRole("status", { name: "Loading messages" })).toBeInTheDocument();
  expect(screen.queryByText("No messages yet")).not.toBeInTheDocument();
  expect(screen.queryByText("No tasks assigned")).not.toBeInTheDocument();
  await res.answer({ data: chatFixture() });
  await waitFor(() => expect(screen.queryByRole("status", { name: "Loading messages" })).not.toBeInTheDocument());
  expect(screen.queryByText("No messages yet")).not.toBeInTheDocument();
});

test("a chat that fails to load stops showing the skeleton", async () => {
  chatAPI.getChatById.mockRejectedValue(new Error("down"));
  renderChat();
  await waitFor(() => expect(screen.queryByRole("status", { name: "Loading messages" })).not.toBeInTheDocument());
});
