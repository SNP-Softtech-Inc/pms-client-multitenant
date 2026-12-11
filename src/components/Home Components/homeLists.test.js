// New client design, phase 4 (Home): the Home lists get a new look, but each
// must load the same data, show the same items and do the same thing when an
// item is clicked. Written against the old lists first; passes on both.
import { TextEncoder, TextDecoder } from "util";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import {
  organizerAPI,
  chatAPI,
  proposalAPI,
  invoiceAPI,
  accountDocsAPI,
  jobAPI,
  accountsAPI,
} from "../../services/api";
import { documentsLockedBy } from "../../lib/lockedDocs";

// react-router v7 needs these, and jsdom does not provide them
global.TextEncoder = global.TextEncoder || TextEncoder;
global.TextDecoder = global.TextDecoder || TextDecoder;

// Create React App's Jest 27 does not read package "exports" (see Navbar.test.js)
jest.mock("react-router-dom", () => jest.requireActual("react-router-dom/dist/index.js"), { virtual: true });
jest.mock("react-router/dom", () => jest.requireActual("react-router/dist/development/dom-export.js"), { virtual: true });

jest.mock("../../services/api", () => ({
  organizerAPI: { getPendingOrganizersByAccountId: jest.fn(), getActiveOrganizerByAccountId: jest.fn() },
  chatAPI: { getUnreadMessages: jest.fn(), markAllAsRead: jest.fn() },
  proposalAPI: { getPendingAccountProposalsByAccountId: jest.fn(), getAccountProposalsByAccountIds: jest.fn() },
  invoiceAPI: { getPendingInvoicesByAccountId: jest.fn(), getInvoiceListByAccountId: jest.fn() },
  accountDocsAPI: { clientListFoldersAndFiles: jest.fn() },
  jobAPI: { getJobsByAccount: jest.fn() },
  accountsAPI: { getAccountById: jest.fn() },
}));
// ProposalsList imports axios (unused); Jest 27 cannot load axios's ES-module build
jest.mock("axios", () => ({ __esModule: true, default: {} }));
jest.mock("../../hooks/useAutoRefresh", () => ({ useAutoRefresh: () => {} }));
const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn() };
jest.mock("../../hooks/useToast", () => ({ useToast: () => mockToast }));
jest.mock("../../lib/lockedDocs", () => ({ documentsLockedBy: jest.fn() }));

// Heavy dialogs are stood in for: what matters here is that they open with the right item
jest.mock("../../pages/Organizers/OrganizerDialog", () => ({ open, handleClose, organizer }) =>
  open ? (
    <div>
      <p>organizer dialog: {organizer?.organizerName}</p>
      <button onClick={handleClose}>close organizer</button>
    </div>
  ) : null
);
jest.mock("../../pages/Proposals/ProposalPreviewDialog", () => ({ open, handleClose, proposal }) =>
  open ? (
    <div>
      <p>proposal dialog: {proposal?.general?.proposalName}</p>
      <button onClick={handleClose}>close proposal</button>
    </div>
  ) : null
);
jest.mock("../../pages/Billing/PayInvoice", () => ({ invoices }) => (
  <p>pay form: {invoices?.[0]?.invoicenumber}</p>
));

// Home's children, for the Home page test only (each list has its own tests above)
jest.mock("./DocuSealWrapper", () => ({ onSummary }) => {
  const React = require("react");
  React.useEffect(() => onSummary?.({ count: 2 }), [onSummary]);
  return <p>signing panel</p>;
});

const { MemoryRouter, Routes, Route, useLocation } = require("react-router-dom");
const OrganizersList = require("./OrganizersList").default;
const ChatsList = require("./ChatsList").default;
const ProposalsList = require("./ProposalsList").default;
const BillingList = require("./BillingList").default;
const ClientFacingJobs = require("./ClientFacingJobs").default;
const Home = require("../../pages/Home").default;
const { buildRecentlyCompleted } = require("../home/RecentlyCompleted");

function Landed() {
  const { pathname, state } = useLocation();
  return (
    <p data-testid="landed">
      {pathname} {state ? JSON.stringify(state) : ""}
    </p>
  );
}

function renderAtHome(ui) {
  return render(
    <MemoryRouter initialEntries={["/home"]}>
      <Routes>
        <Route path="/home" element={ui} />
        <Route path="*" element={<Landed />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

// ===================== Organizers =====================
describe("Organizers list", () => {
  beforeEach(() => {
    organizerAPI.getPendingOrganizersByAccountId.mockResolvedValue({
      data: { pendingOrganizers: [{ _id: "o1", organizerName: "2025 Tax Organizer" }] },
    });
  });

  it("loads the account's pending organizers", async () => {
    renderAtHome(<OrganizersList accountId="acc1" />);
    expect(await screen.findByText("2025 Tax Organizer")).toBeInTheDocument();
    expect(organizerAPI.getPendingOrganizersByAccountId).toHaveBeenCalledWith("acc1");
  });

  it("opens the organizer, and reloads the list when it closes", async () => {
    renderAtHome(<OrganizersList accountId="acc1" />);
    fireEvent.click(await screen.findByText("2025 Tax Organizer"));
    expect(screen.getByText("organizer dialog: 2025 Tax Organizer")).toBeInTheDocument();
    fireEvent.click(screen.getByText("close organizer"));
    await waitFor(() => expect(organizerAPI.getPendingOrganizersByAccountId).toHaveBeenCalledTimes(2));
    expect(screen.queryByText(/organizer dialog/)).not.toBeInTheDocument();
  });

  // New client design (v1.35.0): an empty category still shows, marked "All done".
  it("shows the section as all done when there are none", async () => {
    organizerAPI.getPendingOrganizersByAccountId.mockResolvedValue({ data: { pendingOrganizers: [] } });
    renderAtHome(<OrganizersList accountId="acc1" />);
    expect(await screen.findByText("No organizers to fill in.")).toBeInTheDocument();
    expect(screen.getByText("All done")).toBeInTheDocument();
  });

  it("shows nothing if the list cannot be loaded", async () => {
    organizerAPI.getPendingOrganizersByAccountId.mockRejectedValue(new Error("down"));
    const { container } = renderAtHome(<OrganizersList accountId="acc1" />);
    await waitFor(() => expect(organizerAPI.getPendingOrganizersByAccountId).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});

// ===================== Chats =====================
describe("Chats list", () => {
  beforeEach(() => {
    chatAPI.getUnreadMessages.mockResolvedValue({
      data: {
        chats: [
          { chatId: "c1", chatSubject: "Q4 documents", unreadCount: 3, messages: [{ sender: "Ana", message: "<p>Please upload</p>" }] },
          { chatId: "c2", chatSubject: "Address change", unreadCount: 1, messages: [{ sender: "Ben", message: "Done" }] },
        ],
      },
    });
    chatAPI.markAllAsRead.mockResolvedValue({});
  });

  it("loads unread chats with the latest message, and the count when more than one is unread", async () => {
    renderAtHome(<ChatsList accountId="acc1" />);
    expect(await screen.findByText("Q4 documents")).toBeInTheDocument();
    expect(screen.getByText("“Ana: Please upload”")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.queryByText("1")).not.toBeInTheDocument();
    expect(chatAPI.getUnreadMessages).toHaveBeenCalledWith("acc1", "Admin");
  });

  it("marks the chat read and opens it", async () => {
    renderAtHome(<ChatsList accountId="acc1" />);
    fireEvent.click(await screen.findByText("Q4 documents"));
    await waitFor(() => expect(screen.getByTestId("landed")).toHaveTextContent("/updatechat/c1"));
    expect(chatAPI.markAllAsRead).toHaveBeenCalledWith("c1", "acc1", "Admin");
  });
});

// ===================== Proposals =====================
describe("Proposals list", () => {
  beforeEach(() => {
    proposalAPI.getPendingAccountProposalsByAccountId.mockResolvedValue({
      data: { proposallist: [{ _id: "p1", general: { proposalName: "2025 Engagement Letter" } }] },
    });
  });

  it("loads proposals waiting to be signed", async () => {
    renderAtHome(<ProposalsList accountId="acc1" />);
    expect(await screen.findByText("2025 Engagement Letter")).toBeInTheDocument();
    expect(proposalAPI.getPendingAccountProposalsByAccountId).toHaveBeenCalledWith("acc1");
  });

  it("opens the proposal, and reloads the list when it closes", async () => {
    renderAtHome(<ProposalsList accountId="acc1" />);
    fireEvent.click(await screen.findByText("2025 Engagement Letter"));
    expect(screen.getByText("proposal dialog: 2025 Engagement Letter")).toBeInTheDocument();
    fireEvent.click(screen.getByText("close proposal"));
    await waitFor(() => expect(proposalAPI.getPendingAccountProposalsByAccountId).toHaveBeenCalledTimes(2));
  });
});

// ===================== Billing =====================
describe("Billing list", () => {
  const INVOICE = { _id: "i1", invoicenumber: "INV-7", summary: { total: 150 }, account: { accountName: "Acme" } };
  beforeEach(() => {
    invoiceAPI.getPendingInvoicesByAccountId.mockResolvedValue({ data: { invoice: [INVOICE] } });
    accountDocsAPI.clientListFoldersAndFiles.mockResolvedValue({ data: { contents: [] } });
  });

  it("loads unpaid invoices with their number and total", async () => {
    renderAtHome(<BillingList accountId="acc1" />);
    expect(await screen.findByText(/INV-7/)).toBeInTheDocument();
    expect(screen.getByText(/\$150/)).toBeInTheDocument();
    expect(invoiceAPI.getPendingInvoicesByAccountId).toHaveBeenCalledWith("acc1");
  });

  it("an invoice that locks no document goes to the pay page with that invoice", async () => {
    documentsLockedBy.mockReturnValue({ unlocks: [], stillLocked: [] });
    renderAtHome(<BillingList accountId="acc1" />);
    fireEvent.click(await screen.findByText(/INV-7/));
    await waitFor(() => expect(screen.getByTestId("landed")).toHaveTextContent("/payinvoice"));
    expect(accountDocsAPI.clientListFoldersAndFiles).toHaveBeenCalledWith("acc1");
    expect(screen.getByTestId("landed")).toHaveTextContent('"selectedInvoices":[{"_id":"i1"');
    expect(screen.getByTestId("landed")).toHaveTextContent('"accountName":"Acme"');
  });

  it("an invoice that locks a document is paid in a dialog on Home (PMS-38)", async () => {
    documentsLockedBy.mockReturnValue({ unlocks: [{ name: "Return.pdf", path: "a/Return.pdf" }], stillLocked: [] });
    renderAtHome(<BillingList accountId="acc1" />);
    fireEvent.click(await screen.findByText(/INV-7/));
    expect(await screen.findByText("pay form: INV-7")).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Pay invoice" })).toHaveTextContent("Return.pdf");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByText("pay form: INV-7")).not.toBeInTheDocument();
  });

  it("if the documents cannot be checked, goes to the pay page as before", async () => {
    accountDocsAPI.clientListFoldersAndFiles.mockRejectedValue(new Error("down"));
    renderAtHome(<BillingList accountId="acc1" />);
    fireEvent.click(await screen.findByText(/INV-7/));
    await waitFor(() => expect(screen.getByTestId("landed")).toHaveTextContent("/payinvoice"));
  });
});

// ===================== Work in progress =====================
describe("Work in progress (client-facing jobs)", () => {
  it("shows only jobs visible to the client, with their status", async () => {
    jobAPI.getJobsByAccount.mockResolvedValue({
      data: {
        jobList: [
          { id: "j1", Name: "Internal name", jobnameforclient: "2025 Tax Return", visibilityForClient: true, ClientFacingStatus: { statusName: "In review", statusColor: "#f00" }, Description: "<p>We are reviewing.</p>" },
          { id: "j2", Name: "Hidden job", visibilityForClient: false },
        ],
      },
    });
    renderAtHome(<ClientFacingJobs accountId="acc1" />);
    expect(await screen.findByText("2025 Tax Return")).toBeInTheDocument();
    expect(screen.getByText("In review")).toBeInTheDocument();
    expect(screen.getByText("We are reviewing.")).toBeInTheDocument();
    expect(screen.queryByText("Hidden job")).not.toBeInTheDocument();
    expect(jobAPI.getJobsByAccount).toHaveBeenCalledWith("acc1", true);
  });

  it("shows nothing when there are no client-facing jobs", async () => {
    jobAPI.getJobsByAccount.mockResolvedValue({ data: { jobList: [] } });
    const { container } = renderAtHome(<ClientFacingJobs accountId="acc1" />);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});

// ===================== Home page =====================
describe("Home page", () => {
  beforeEach(() => {
    sessionStorage.setItem("accountId", "acc1");
    accountsAPI.getAccountById.mockResolvedValue({ data: { accountName: "Acme Holdings", adminUserId: { emailSyncEmail: "" } } });
    organizerAPI.getPendingOrganizersByAccountId.mockResolvedValue({ data: { pendingOrganizers: [{ organizerName: "2025 Tax Organizer" }] } });
    chatAPI.getUnreadMessages.mockResolvedValue({ data: { chats: [] } });
    proposalAPI.getPendingAccountProposalsByAccountId.mockResolvedValue({ data: { proposallist: [] } });
    invoiceAPI.getPendingInvoicesByAccountId.mockResolvedValue({ data: { invoice: [] } });
    jobAPI.getJobsByAccount.mockResolvedValue({ data: { jobList: [] } });
    invoiceAPI.getInvoiceListByAccountId.mockResolvedValue({
      data: { invoice: [{ _id: "p1", invoicenumber: 41, invoiceStatus: "Paid", lastPaid: "Nov 30, 2026", summary: { total: 450 } }] },
    });
    proposalAPI.getAccountProposalsByAccountIds.mockResolvedValue({ data: { proposallist: [] } });
    organizerAPI.getActiveOrganizerByAccountId.mockResolvedValue({ data: { organizerAccountWise: [] } });
  });
  afterEach(() => sessionStorage.clear());

  it("greets the open account by name and loads every section for it", async () => {
    renderAtHome(<Home />);
    expect(await screen.findByText(/Acme Holdings/, { selector: "h1" })).toBeInTheDocument();
    expect(screen.getByText(/^Good (morning|afternoon|evening)/, { selector: "h1" })).toBeInTheDocument();
    expect(accountsAPI.getAccountById).toHaveBeenCalledWith("acc1");
    expect(await screen.findByText("2025 Tax Organizer")).toBeInTheDocument();
    expect(screen.getByText("signing panel")).toBeInTheDocument();
    expect(screen.queryByText(/Quick Links/)).not.toBeInTheDocument();
    expect(chatAPI.getUnreadMessages).toHaveBeenCalledWith("acc1", "Admin");
    expect(proposalAPI.getPendingAccountProposalsByAccountId).toHaveBeenCalledWith("acc1");
    expect(invoiceAPI.getPendingInvoicesByAccountId).toHaveBeenCalledWith("acc1");
    expect(jobAPI.getJobsByAccount).toHaveBeenCalledWith("acc1", true);
  });
});

// ===================== Home: design count cards and Recently completed (v1.37.0) =====================
describe("Home count cards (display only)", () => {
  beforeEach(() => {
    sessionStorage.setItem("accountId", "acc1");
    accountsAPI.getAccountById.mockResolvedValue({ data: { accountName: "Acme Holdings", adminUserId: { emailSyncEmail: "" } } });
    organizerAPI.getPendingOrganizersByAccountId.mockResolvedValue({ data: { pendingOrganizers: [{ _id: "o1", organizerName: "2025 Tax Organizer" }] } });
    chatAPI.getUnreadMessages.mockResolvedValue({
      data: { chats: [{ chatId: "c1", chatSubject: "Q4", unreadCount: 3, messages: [{ sender: "Ana", message: "Hi" }] }] },
    });
    proposalAPI.getPendingAccountProposalsByAccountId.mockResolvedValue({ data: { proposallist: [] } });
    invoiceAPI.getPendingInvoicesByAccountId.mockResolvedValue({
      data: { invoice: [{ _id: "i1", invoicenumber: 7, summary: { total: 150 }, paidAmount: 50 }, { _id: "i2", invoicenumber: 8, balanceDueAmount: 20 }] },
    });
    jobAPI.getJobsByAccount.mockResolvedValue({ data: { jobList: [] } });
    invoiceAPI.getInvoiceListByAccountId.mockResolvedValue({ data: { invoice: [] } });
    proposalAPI.getAccountProposalsByAccountIds.mockResolvedValue({ data: { proposallist: [] } });
    organizerAPI.getActiveOrganizerByAccountId.mockResolvedValue({ data: { organizerAccountWise: [] } });
  });
  afterEach(() => sessionStorage.clear());

  it("shows each category's count from the lists already on Home, and the total", async () => {
    renderAtHome(<Home />);
    const cards = await screen.findByRole("region", { name: "Pending work by category" });
    // invoices: (150 - 50) + 20 owed
    await waitFor(() => expect(cards).toHaveTextContent("$120.00due"));
    expect(cards).toHaveTextContent("3unread");
    expect(cards).toHaveTextContent("0to sign");
    expect(cards).toHaveTextContent("1to finish");
    expect(cards).toHaveTextContent("2to sign or approve");
    // 1 chat + 2 invoices + 0 proposals + 1 organizer + 2 documents
    expect(await screen.findByText("6 things")).toBeInTheDocument();
    // display only: nothing in the cards is a link or button
    expect(cards.querySelectorAll("a, button")).toHaveLength(0);
  });

  it("lists recently completed work from the existing pages' data", async () => {
    invoiceAPI.getInvoiceListByAccountId.mockResolvedValue({
      data: { invoice: [{ _id: "p1", invoicenumber: 41, invoiceStatus: "Paid", lastPaid: "Nov 30, 2026", summary: { total: 450 } }] },
    });
    renderAtHome(<Home />);
    expect(await screen.findByText(/Paid Invoice # 41 · \$450\.00/)).toBeInTheDocument();
  });
});

describe("buildRecentlyCompleted", () => {
  it("keeps only finished items, newest first, at most five", () => {
    const items = buildRecentlyCompleted({
      invoices: [
        { _id: "a", invoicenumber: 1, invoiceStatus: "Paid", lastPaid: "2026-11-01", summary: { total: 10 } },
        { _id: "b", invoicenumber: 2, invoiceStatus: "Unpaid", lastPaid: "2026-11-05", summary: { total: 10 } },
      ],
      proposals: [
        { _id: "c", status: "Signed", signedAt: "2026-11-03", general: { proposalName: "EL 2026" } },
        { _id: "d", status: "Pending", updatedAt: "2026-11-09", general: { proposalName: "Not yet" } },
      ],
      organizers: [
        { _id: "e", status: "Completed", updatedAt: "2026-11-02", organizerName: "2025 Organizer" },
        { _id: "f", status: "Completed", organizerName: "No date" },
      ],
    });
    expect(items.map((i) => i.title)).toEqual(["Signed EL 2026", "Completed 2025 Organizer", "Paid Invoice # 1 · $10.00"]);
  });
});
