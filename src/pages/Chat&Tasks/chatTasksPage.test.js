// Behaviour of the Chats & Tasks page (thread list + open conversation).
// Written against the old page first, then run unchanged against the new one.
import { TextEncoder, TextDecoder } from "util";
import React from "react";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";

global.TextEncoder = global.TextEncoder || TextEncoder;
global.TextDecoder = global.TextDecoder || TextDecoder;

// Same router workaround as src/Navbar.test.js (CRA's Jest can't read
// react-router 7's package "exports"). The page keeps the open chat in the
// address (?chat=<id>), so it now needs a router.
jest.mock("react-router-dom", () => jest.requireActual("react-router-dom/dist/index.js"), { virtual: true });
jest.mock("react-router/dom", () => jest.requireActual("react-router/dist/development/dom-export.js"), { virtual: true });
const { MemoryRouter, Routes, Route, useLocation } = require("react-router-dom");

jest.mock("../../hooks/useAutoRefresh", () => ({ useAutoRefresh: () => {} }));
jest.mock("./UpdateChat", () => (props) => (
  <p>
    conversation {props.chatId} {props.embedded ? "embedded" : ""}
  </p>
));
jest.mock("./NewChat", () => (props) =>
  props.open ? (
    <div>
      <p>new chat for {props.accountName} {props.accId}</p>
      <button onClick={props.close}>close new chat</button>
    </div>
  ) : null
);
jest.mock("../../services/api", () => ({
  chatAPI: { getChatsByAccountAndStatus: jest.fn(), markAllAsRead: jest.fn() },
  accountsAPI: { getAccountById: jest.fn() },
}));
const { chatAPI, accountsAPI } = require("../../services/api");
const ChatsTasks = require("./ChatTasks").default;
const { UpdateChatRedirect } = require("./ChatTasks");

const Where = () => {
  const loc = useLocation();
  return <p data-testid="where">{loc.pathname + loc.search}</p>;
};

const renderPage = (url = "/chatstasks") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/chatstasks" element={<ChatsTasks />} />
        <Route path="/updatechat/:_id" element={<UpdateChatRedirect />} />
      </Routes>
      <Where />
    </MemoryRouter>
  );

const CHATS = [
  {
    _id: "c1",
    chatsubject: "Missing 1099-B",
    updatedAt: "2026-01-05T12:00:00Z",
    accountid: { accountName: "Acme" },
    description: [
      { message: "<p>Please upload the 1099-B form from your brokerage&nbsp;account today</p>", fromwhome: "Admin", senderid: "Ana", isRead: false },
      { message: "Second note", fromwhome: "Admin", senderid: "Ana", isRead: false },
    ],
  },
  {
    _id: "c2",
    chatsubject: "Q4 estimate",
    updatedAt: "2026-02-10T12:00:00Z",
    accountid: { accountName: "Acme" },
    description: [{ message: "Thanks!", fromwhome: "client", isRead: true }],
  },
  { _id: "c3", chatsubject: "Empty thread", updatedAt: "2026-02-11T12:00:00Z", accountid: { accountName: "Acme" }, description: [] },
];

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  sessionStorage.setItem("accountId", "acc1");
  chatAPI.getChatsByAccountAndStatus.mockResolvedValue({ data: { chataccountwise: CHATS } });
  chatAPI.markAllAsRead.mockResolvedValue({});
  accountsAPI.getAccountById.mockResolvedValue({ data: { accountName: "Acme Holdings" } });
});

test("title and the thread list", async () => {
  renderPage();
  expect(screen.getByRole("heading", { level: 1, name: "Chats & Tasks" })).toBeInTheDocument();
  expect(await screen.findByText("Missing 1099-B")).toBeInTheDocument();
  expect(chatAPI.getChatsByAccountAndStatus).toHaveBeenCalledWith("acc1", true, "client");
  expect(accountsAPI.getAccountById).toHaveBeenCalledWith("acc1");
  expect(screen.getAllByText("Chat with Acme")).toHaveLength(3);
  expect(screen.getByText("Jan 05")).toBeInTheDocument();
  // two unread messages from the firm
  expect(screen.getByText("2")).toBeInTheDocument();
  expect(screen.getByText("Ana: Second note")).toBeInTheDocument();
  expect(screen.getByText("You: Thanks!")).toBeInTheDocument();
  expect(screen.getByText("No messages yet")).toBeInTheDocument();
  expect(screen.getByText("Select a chat")).toBeInTheDocument();
});

test("long last messages are cut at 40 characters, HTML decoded", async () => {
  chatAPI.getChatsByAccountAndStatus.mockResolvedValue({ data: { chataccountwise: [{ ...CHATS[0], description: [CHATS[0].description[0]] }] } });
  renderPage();
  expect(await screen.findByText("Ana: Please upload the 1099-B form from your ...")).toBeInTheDocument();
});

test("clicking a thread marks it read and opens it in the right pane", async () => {
  renderPage();
  fireEvent.click(await screen.findByText("Missing 1099-B"));
  expect(screen.getByText("conversation c1 embedded")).toBeInTheDocument();
  expect(screen.queryByText("Select a chat")).not.toBeInTheDocument();
  await waitFor(() => expect(chatAPI.markAllAsRead).toHaveBeenCalledWith("c1", "acc1", "Admin"));
  await waitFor(() => expect(chatAPI.getChatsByAccountAndStatus).toHaveBeenCalledTimes(2));
});

test("New Chat opens the composer for this account; closing refetches", async () => {
  renderPage();
  await screen.findByText("Missing 1099-B");
  await waitFor(() => expect(accountsAPI.getAccountById).toHaveBeenCalled());
  fireEvent.click(screen.getByRole("button", { name: /New Chat/ }));
  expect(await screen.findByText("new chat for Acme Holdings acc1")).toBeInTheDocument();
  fireEvent.click(screen.getByText("close new chat"));
  await waitFor(() => expect(chatAPI.getChatsByAccountAndStatus).toHaveBeenCalledTimes(2));
});

test("no chats shows the empty message", async () => {
  chatAPI.getChatsByAccountAndStatus.mockResolvedValue({ data: { chataccountwise: [] } });
  renderPage();
  expect(await screen.findByText("No chats found")).toBeInTheDocument();
});

test("the open chat is kept in the address, so a refresh keeps it open", async () => {
  renderPage();
  fireEvent.click(await screen.findByText("Missing 1099-B"));
  expect(screen.getByTestId("where")).toHaveTextContent("/chatstasks?chat=c1");
});

test("a link with ?chat= opens that chat and marks it read", async () => {
  renderPage("/chatstasks?chat=c2");
  expect(await screen.findByText("conversation c2 embedded")).toBeInTheDocument();
  await waitFor(() => expect(chatAPI.markAllAsRead).toHaveBeenCalledWith("c2", "acc1", "Admin"));
});

test("the old /updatechat/:id address (Home) opens the chat here", async () => {
  renderPage("/updatechat/c1");
  expect(await screen.findByText("conversation c1 embedded")).toBeInTheDocument();
  expect(screen.getByTestId("where")).toHaveTextContent("/chatstasks?chat=c1");
});

// A request that answers only when the test says so.
const later = () => {
  let answer;
  const promise = new Promise((resolve) => {
    answer = resolve;
  });
  return { promise, answer: (value) => act(async () => answer(value)) };
};

test("the chat list shows its skeleton from the first paint, not the empty list", async () => {
  const res = later();
  chatAPI.getChatsByAccountAndStatus.mockReturnValue(res.promise);
  renderPage();
  expect(screen.getByRole("status", { name: "Loading chats" })).toBeInTheDocument();
  await res.answer({ data: { chataccountwise: CHATS } });
  expect(await screen.findByText("Missing 1099-B")).toBeInTheDocument();
  expect(screen.queryByRole("status", { name: "Loading chats" })).not.toBeInTheDocument();
});
