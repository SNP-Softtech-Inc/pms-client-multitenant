// Behaviour of the Organizers page. Written against the old page first,
// then run unchanged against the restyled one.
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

jest.mock("../../hooks/useAutoRefresh", () => ({ useAutoRefresh: () => {} }));
jest.mock("./OrganizerDialog", () => (props) =>
  props.open ? (
    <div>
      <p>organizer dialog: {props.organizer?.organizerName}</p>
      <button onClick={props.handleClose}>close organizer</button>
    </div>
  ) : null
);
jest.mock("../../services/api", () => ({
  organizerAPI: { getActiveOrganizerByAccountId: jest.fn() },
}));
const { organizerAPI } = require("../../services/api");
const Organizers = require("./Organizers").default;

const LIST = [
  { _id: "o1", organizerName: "2025 Individual Organizer", status: "Pending", issealed: false, createdAt: "2026-01-05T12:00:00Z" },
  { _id: "o2", organizerName: "2024 Business Organizer", status: "Completed", issealed: true, createdAt: "2025-03-01T12:00:00Z" },
  { _id: "o3", status: "In Progress", createdAt: "2026-02-10T12:00:00Z" },
];

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  sessionStorage.setItem("accountId", "acc1");
  organizerAPI.getActiveOrganizerByAccountId.mockResolvedValue({ data: { organizerAccountWise: LIST } });
});

test("title", async () => {
  render(<Organizers />);
  expect(screen.getByRole("heading", { level: 1, name: "Organizers" })).toBeInTheDocument();
  await screen.findByText("2025 Individual Organizer");
});

test("lists the account's active organizers with seal, status and date", async () => {
  render(<Organizers />);
  expect(await screen.findByText("2025 Individual Organizer")).toBeInTheDocument();
  expect(organizerAPI.getActiveOrganizerByAccountId).toHaveBeenCalledWith("acc1", true);
  expect(screen.getByText("2024 Business Organizer")).toBeInTheDocument();
  expect(screen.getByText("Untitled")).toBeInTheDocument();
  expect(screen.getByText("Pending")).toBeInTheDocument();
  expect(screen.getByText("Completed")).toBeInTheDocument();
  expect(screen.getByText("In Progress")).toBeInTheDocument();
  expect(screen.getAllByText("Sealed")).toHaveLength(1);
  expect(screen.getByText("Jan 5, 2026")).toBeInTheDocument();
  expect(screen.getByText("Mar 1, 2025")).toBeInTheDocument();
});

test("clicking an organizer opens it; closing refetches the list", async () => {
  render(<Organizers />);
  fireEvent.click(await screen.findByText("2025 Individual Organizer"));
  expect(screen.getByText("organizer dialog: 2025 Individual Organizer")).toBeInTheDocument();
  fireEvent.click(screen.getByText("close organizer"));
  expect(screen.queryByText(/organizer dialog:/)).not.toBeInTheDocument();
  await waitFor(() => expect(organizerAPI.getActiveOrganizerByAccountId).toHaveBeenCalledTimes(2));
});

test("no organizers shows the empty message", async () => {
  organizerAPI.getActiveOrganizerByAccountId.mockResolvedValue({ data: { organizerAccountWise: [] } });
  render(<Organizers />);
  expect(await screen.findByText("No organizers found")).toBeInTheDocument();
});
