// Behaviour of the Proposals & ELs page. Written against the old page first,
// then run unchanged against the restyled one.
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

jest.mock("axios", () => ({ __esModule: true, default: {} }));
const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn(), warning: jest.fn() };
jest.mock("../../hooks/useToast", () => ({ useToast: () => mockToast }));
jest.mock("../../hooks/useAutoRefresh", () => ({ useAutoRefresh: () => {} }));
jest.mock("./ProposalPreviewDialog", () => (props) =>
  props.open ? (
    <div>
      <p>proposal dialog: {props.proposal?.general?.proposalName}</p>
      <button onClick={props.handleClose}>close proposal</button>
    </div>
  ) : null
);
jest.mock("../../services/api", () => ({
  proposalAPI: { getAccountProposalsByAccountIds: jest.fn() },
}));
const { proposalAPI } = require("../../services/api");
const Proposals = require("./Proposals").default;

const LIST = [
  { _id: "p1", status: "Pending", createdAt: "2026-01-05T12:00:00Z", general: { proposalName: "2025 Tax Engagement" } },
  { _id: "p2", status: "Signed", createdAt: "2025-12-01T12:00:00Z", general: { proposalName: "Bookkeeping Proposal" } },
  { _id: "p3", status: "Partially Signed", createdAt: "2026-02-10T12:00:00Z", general: {} },
];

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  sessionStorage.setItem("accountId", "acc1");
  proposalAPI.getAccountProposalsByAccountIds.mockResolvedValue({ data: { proposallist: LIST } });
});

test("title", async () => {
  render(<Proposals />);
  expect(screen.getByRole("heading", { level: 1, name: "Proposals & ELs" })).toBeInTheDocument();
  await screen.findByText("2025 Tax Engagement");
});

test("lists the account's proposals with status and date", async () => {
  render(<Proposals />);
  expect(await screen.findByText("2025 Tax Engagement")).toBeInTheDocument();
  expect(proposalAPI.getAccountProposalsByAccountIds).toHaveBeenCalledWith(["acc1"]);
  expect(screen.getByText("Bookkeeping Proposal")).toBeInTheDocument();
  expect(screen.getByText("Untitled")).toBeInTheDocument();
  expect(screen.getByText("Pending")).toBeInTheDocument();
  expect(screen.getByText("Signed")).toBeInTheDocument();
  expect(screen.getByText("Partially Signed")).toBeInTheDocument();
  expect(screen.getByText("Jan 5, 2026")).toBeInTheDocument();
  expect(screen.getByText("Dec 1, 2025")).toBeInTheDocument();
});

test("clicking a proposal opens it; closing refetches the list", async () => {
  render(<Proposals />);
  fireEvent.click(await screen.findByText("2025 Tax Engagement"));
  expect(screen.getByText("proposal dialog: 2025 Tax Engagement")).toBeInTheDocument();
  fireEvent.click(screen.getByText("close proposal"));
  expect(screen.queryByText(/proposal dialog:/)).not.toBeInTheDocument();
  await waitFor(() => expect(proposalAPI.getAccountProposalsByAccountIds).toHaveBeenCalledTimes(2));
});

test("no proposals shows the empty message", async () => {
  proposalAPI.getAccountProposalsByAccountIds.mockResolvedValue({ data: { proposallist: [] } });
  render(<Proposals />);
  expect(await screen.findByText("No proposals found")).toBeInTheDocument();
});

test("a load failure shows an error toast", async () => {
  proposalAPI.getAccountProposalsByAccountIds.mockRejectedValue(new Error("down"));
  render(<Proposals />);
  await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Failed to fetch proposals"));
});
