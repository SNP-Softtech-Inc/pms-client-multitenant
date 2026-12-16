// Behaviour of Billing (layout, Invoices tab, Payments tab). Written against
// the old pages first, then run unchanged against the restyled ones.
import React from "react";
import { formatUSDate } from "../../lib/usDate"; // US date, local day (v1.51.0)
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { TextEncoder, TextDecoder } from "util";

global.TextEncoder = global.TextEncoder || TextEncoder;
global.TextDecoder = global.TextDecoder || TextDecoder;
jest.mock("react-router-dom", () => jest.requireActual("react-router-dom/dist/index.js"), { virtual: true });
jest.mock("react-router/dom", () => jest.requireActual("react-router/dist/development/dom-export.js"), { virtual: true });
const { MemoryRouter, Routes, Route, useLocation } = require("react-router-dom");

jest.mock("axios", () => ({ __esModule: true, default: {} }));
jest.mock("jspdf", () => ({ __esModule: true, default: function JsPDF() {} }));
jest.mock("jspdf-autotable", () => ({ __esModule: true, default: () => {} }));
jest.mock("./invoiceDocuments", () => ({ buildInvoicePDF: jest.fn(), buildInvoicePrintHTML: jest.fn() }));
const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn(), warning: jest.fn() };
jest.mock("../../hooks/useToast", () => ({ useToast: () => mockToast }));
jest.mock("../../hooks/useAutoRefresh", () => ({ useAutoRefresh: () => {} }));
jest.mock("./InvoiceViewDialog", () => (props) => <p>viewing invoice {props.invoiceNumber}</p>);
jest.mock("../../lib/invoiceDocument", () => ({
  isNewInvoiceRenderer: () => true,
  invoiceFilename: (n) => `Invoice-${n}.pdf`,
  downloadBlob: jest.fn(),
  printPdfBlob: jest.fn(),
}));
jest.mock("../../services/api", () => ({
  invoiceAPI: {
    getInvoiceListByAccountId: jest.fn(),
    getOfflinePaymentsByAccountId: jest.fn(),
    getInvoicePdf: jest.fn(),
    updateInvoiceStatus: jest.fn(),
  },
  accountsAPI: { getAccountById: jest.fn() },
}));
const { invoiceAPI, accountsAPI } = require("../../services/api");

const BillingLayout = require("./Billing").default;
const Invoices = require("./Invoice").default;
const Payment = require("./Payment").default;

function Landed() {
  const loc = useLocation();
  return (
    <p>
      landed {loc.pathname} {JSON.stringify(loc.state)}
    </p>
  );
}

const INVOICES = [
  { _id: "i1", invoicenumber: "INV-7", invoiceStatus: "Unpaid", invoicedate: "2026-01-05T12:00:00Z", summary: { total: 150 }, paidAmount: 0, description: "Tax prep" },
  { _id: "i2", invoicenumber: "INV-8", invoiceStatus: "Paid", invoicedate: "2026-02-05T12:00:00Z", summary: { total: 90 }, paidAmount: 90, lastPaid: "Feb 6", description: "Bookkeeping" },
];

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  sessionStorage.setItem("accountId", "acc1");
  invoiceAPI.getInvoiceListByAccountId.mockResolvedValue({ data: { invoice: INVOICES } });
  invoiceAPI.getOfflinePaymentsByAccountId.mockResolvedValue({ data: { payments: [] } });
  accountsAPI.getAccountById.mockResolvedValue({ data: { accountName: "Acme", creaditAval: 10 } });
});

const renderAt = (path, element) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/billing" element={<BillingLayout />}>
          <Route path="invoices" element={element} />
          <Route path="payments" element={<p>payments tab</p>} />
        </Route>
        <Route path="*" element={<Landed />} />
      </Routes>
    </MemoryRouter>
  );

describe("Billing layout", () => {
  test("title, the two tabs and the tab content", async () => {
    renderAt("/billing/invoices", <p>invoices tab</p>);
    expect(screen.getByRole("heading", { level: 1, name: "Billing" })).toBeInTheDocument();
    expect(screen.getByText("invoices tab")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: /Payments/ }));
    expect(await screen.findByText("payments tab")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Invoices/ })).toHaveAttribute("href", "/billing/invoices");
  });

  test("the tab bar scrolls sideways only (no vertical scrollbar beside the tabs)", () => {
    renderAt("/billing/invoices", <p>invoices tab</p>);
    // The tabs sit 1px over the divider (-mb-px); with overflow-x auto that
    // 1px made the bar scroll vertically and showed a scrollbar.
    expect(screen.getByRole("navigation", { name: "Billing" })).toHaveClass("overflow-x-auto", "overflow-y-hidden");
  });
});

describe("Invoices tab", () => {
  const rowFor = (num) => screen.getByRole("row", { name: new RegExp(num) });

  test("lists the account's invoices", async () => {
    renderAt("/billing/invoices", <Invoices />);
    expect(await screen.findByText("INV-7")).toBeInTheDocument();
    expect(invoiceAPI.getInvoiceListByAccountId).toHaveBeenCalledWith("acc1");
    const row = rowFor("INV-7");
    expect(within(row).getByText("Unpaid")).toBeInTheDocument();
    expect(within(row).getByText("$150.00")).toBeInTheDocument();
    expect(within(row).getByText("Tax prep")).toBeInTheDocument();
    expect(within(row).getByText(formatUSDate("2026-01-05T12:00:00Z"))).toBeInTheDocument();
    expect(within(rowFor("INV-8")).getByText("Paid")).toBeInTheDocument();
    // total and amount paid
    expect(within(rowFor("INV-8")).getAllByText("$90.00")).toHaveLength(2);
  });

  test("no invoices shows the empty message", async () => {
    invoiceAPI.getInvoiceListByAccountId.mockResolvedValue({ data: { invoice: [] } });
    renderAt("/billing/invoices", <Invoices />);
    expect(await screen.findByText("No invoices found")).toBeInTheDocument();
  });

  test("selecting an unpaid invoice and Pay Invoice goes to /payinvoice with it", async () => {
    renderAt("/billing/invoices", <Invoices />);
    await screen.findByText("INV-7");
    expect(screen.queryByRole("button", { name: /Pay Invoice/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("INV-7"));
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Pay Invoice/ }));
    const landed = await screen.findByText(/landed \/payinvoice/);
    expect(landed.textContent).toContain('"invoicenumber":"INV-7"');
    expect(landed.textContent).not.toContain('"invoicenumber":"INV-8"');
  });

  test("a paid invoice in the selection disables Pay Invoice; select-all selects every row", async () => {
    renderAt("/billing/invoices", <Invoices />);
    await screen.findByText("INV-7");
    const boxes = screen.getAllByRole("checkbox");
    fireEvent.click(boxes[0]);
    expect(screen.getByText("2 selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pay Invoice/ })).toBeDisabled();
    fireEvent.click(boxes[0]);
    expect(screen.queryByText(/selected/)).not.toBeInTheDocument();
  });

  test("the row menu offers View, Download and Print; View opens the invoice", async () => {
    renderAt("/billing/invoices", <Invoices />);
    await screen.findByText("INV-7");
    fireEvent.click(within(rowFor("INV-7")).getByRole("button"));
    expect(screen.getByRole("button", { name: "Download" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Print" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    expect(screen.getByText("viewing invoice INV-7")).toBeInTheDocument();
    // opening the menu does not select the row
    expect(screen.queryByText(/selected/)).not.toBeInTheDocument();
  });
});

describe("Payments tab", () => {
  test("lists payments with their details", async () => {
    invoiceAPI.getOfflinePaymentsByAccountId.mockResolvedValue({
      data: {
        payments: [
          { _id: "p1", paymentNumber: "PAY-1", paymentDate: "2026-01-05T12:00:00Z", status: "Successful", amount: 100, paymentMode: "Check", invoices: [{ invoicenumber: "INV-7" }, { invoicenumber: "INV-8" }], refundAmt: 0, description: "January" },
        ],
      },
    });
    render(<Payment />);
    expect(await screen.findByText("PAY-1")).toBeInTheDocument();
    expect(invoiceAPI.getOfflinePaymentsByAccountId).toHaveBeenCalledWith("acc1");
    const row = screen.getByRole("row", { name: /PAY-1/ });
    expect(within(row).getByText(formatUSDate("2026-01-05T12:00:00Z"))).toBeInTheDocument();
    expect(within(row).getByText("Successful")).toBeInTheDocument();
    expect(within(row).getByText("$100.00")).toBeInTheDocument();
    expect(within(row).getByText("Check")).toBeInTheDocument();
    expect(within(row).getByText("INV-7, INV-8")).toBeInTheDocument();
    expect(within(row).getByText("Offline")).toBeInTheDocument();
    expect(within(row).getByText("January")).toBeInTheDocument();
  });

  test("no payments shows the empty message", async () => {
    render(<Payment />);
    expect(await screen.findByText("No payments found")).toBeInTheDocument();
  });
});

// A request that answers only when the test says so.
const later = () => {
  let answer;
  const promise = new Promise((resolve) => {
    answer = resolve;
  });
  return { promise, answer: (value) => act(async () => answer(value)) };
};

// While the first answer is on its way: a skeleton, never the "nothing here"
// message (it used to say "No invoices found" until the list arrived).
describe("loading", () => {
  test("Invoices shows a skeleton, not the empty message, until the list arrives", async () => {
    const res = later();
    invoiceAPI.getInvoiceListByAccountId.mockReturnValue(res.promise);
    renderAt("/billing/invoices", <Invoices />);
    expect(screen.getByRole("status", { name: "Loading invoices" })).toBeInTheDocument();
    expect(screen.queryByText("No invoices found")).not.toBeInTheDocument();
    await res.answer({ data: { invoice: [] } });
    expect(await screen.findByText("No invoices found")).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Loading invoices" })).not.toBeInTheDocument();
  });

  test("Invoices stops loading when the request fails", async () => {
    invoiceAPI.getInvoiceListByAccountId.mockRejectedValue(new Error("down"));
    renderAt("/billing/invoices", <Invoices />);
    expect(await screen.findByText("No invoices found")).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Loading invoices" })).not.toBeInTheDocument();
  });

  test("Payments shows a skeleton with the column headings, not 'Loading...'", async () => {
    const res = later();
    invoiceAPI.getOfflinePaymentsByAccountId.mockReturnValue(res.promise);
    render(<Payment />);
    expect(screen.getByRole("status", { name: "Loading payments" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Payment #" })).toBeInTheDocument();
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    expect(screen.queryByText("No payments found")).not.toBeInTheDocument();
    await res.answer({ data: { payments: [] } });
    expect(await screen.findByText("No payments found")).toBeInTheDocument();
  });
});
