// Trash while its list is loading: a skeleton, not "Trash is empty.".
import React from "react";
import { render, screen, act } from "@testing-library/react";

jest.mock("react-router-dom", () => ({ useParams: () => ({}) }), { virtual: true });
const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn(), warning: jest.fn() };
jest.mock("../hooks/useToast", () => ({ useToast: () => mockToast }));
jest.mock("../hooks/useAutoRefresh", () => ({ useAutoRefresh: () => {} }));
jest.mock("../services/api", () => ({
  accountDocsAPI: { listTrashedItems: jest.fn() },
  accountsAPI: { getAccountById: jest.fn() },
}));
const { accountDocsAPI, accountsAPI } = require("../services/api");
const TrashedDocs = require("./TrashedDocs").default;

const later = () => {
  let answer;
  const promise = new Promise((resolve) => {
    answer = resolve;
  });
  return { promise, answer: (value) => act(async () => answer(value)) };
};

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.setItem("accountId", "acc1");
  accountsAPI.getAccountById.mockResolvedValue({ data: { accountName: "Acme" } });
});

test("shows a skeleton, not 'Trash is empty.', until the list arrives", async () => {
  const res = later();
  accountDocsAPI.listTrashedItems.mockReturnValue(res.promise);
  render(<TrashedDocs />);
  expect(screen.getByRole("status", { name: "Loading trash" })).toBeInTheDocument();
  expect(screen.queryByText("Trash is empty.")).not.toBeInTheDocument();
  await res.answer({ status: 200, data: { contents: { Client: [] } } });
  expect(await screen.findByText("Trash is empty.")).toBeInTheDocument();
  expect(screen.queryByRole("status", { name: "Loading trash" })).not.toBeInTheDocument();
});

test("lists what is in Trash once loaded", async () => {
  accountDocsAPI.listTrashedItems.mockResolvedValue({
    status: 200,
    data: { contents: { Client: [{ type: "file", name: "old.pdf", path: "old.pdf", meta: {} }] } },
  });
  render(<TrashedDocs />);
  expect(await screen.findByRole("checkbox", { name: "Select old.pdf" })).toBeInTheDocument();
});

test("stops loading when the request fails", async () => {
  accountDocsAPI.listTrashedItems.mockRejectedValue(new Error("down"));
  render(<TrashedDocs />);
  expect(await screen.findByText("Trash is empty.")).toBeInTheDocument();
  expect(screen.queryByRole("status", { name: "Loading trash" })).not.toBeInTheDocument();
});
