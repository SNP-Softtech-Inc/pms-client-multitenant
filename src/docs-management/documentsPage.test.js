/* eslint-disable testing-library/no-node-access --
   the helpers reach a row's menu button by its data-doc-path so the same
   tests run on the old screen (unlabelled headlessui button) and the new one
   (labelled Radix menu). Assertions use roles and text. */
// Behaviour of the Documents page (/document). Written against the old
// expandable-tree screen first, then run unchanged against the new design
// (folder sidebar, breadcrumbs, list/grid). Tests marked "bug" failed on
// the old screen on purpose: they are the fixes in this change.
import { TextEncoder, TextDecoder } from "util";
import React from "react";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";

global.TextEncoder = global.TextEncoder || TextEncoder;
global.TextDecoder = global.TextDecoder || TextDecoder;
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
window.URL.createObjectURL = jest.fn(() => "blob:fake");
window.URL.revokeObjectURL = jest.fn();

jest.mock("react-router-dom", () => jest.requireActual("react-router-dom/dist/index.js"), { virtual: true });
jest.mock("react-router/dom", () => jest.requireActual("react-router/dist/development/dom-export.js"), { virtual: true });
const { MemoryRouter, Routes, Route } = require("react-router-dom");

jest.mock("../hooks/useAutoRefresh", () => ({ useAutoRefresh: () => {} }));

// Toasts: old screen used hooks/useToast (and alert), the new one sonner.
const mockToast = Object.assign(jest.fn(), { success: jest.fn(), error: jest.fn(), warning: jest.fn(), info: jest.fn() });
jest.mock("../hooks/useToast", () => ({ useToast: () => mockToast }));
jest.mock("sonner", () => ({ toast: mockToast, Toaster: () => null }));

jest.mock("axios", () => ({ __esModule: true, default: {} }));
jest.mock("@docuseal/react", () => ({ DocusealForm: ({ src }) => <div data-testid="docuseal">{src}</div> }));
jest.mock("../pages/Billing/PayInvoice", () => () => <div>Pay form</div>);

// Drawers: stand-ins that show which one is open and for which folder.
const mockDrawer = (name) => (props) =>
  props.isOpen ? (
    <div role="dialog" aria-label={name}>
      target:{props.selectedFolderForMenu?.path || "none"}
      <button type="button" onClick={() => { props.fetchFolderTree(); props.onMoveComplete && props.onMoveComplete("x"); }}>
        finish {name}
      </button>
    </div>
  ) : null;
jest.mock("./drawers/FileUploadDrawer", () => mockDrawer("upload file"));
jest.mock("./drawers/CreteFolderDrawer", () => mockDrawer("new folder"));
jest.mock("./drawers/FolderUploadDrawer", () => mockDrawer("upload folder"));
jest.mock("./drawers/RenameDrawer", () => mockDrawer("rename"));
jest.mock("./drawers/MoveDrawer", () => (props) => mockDrawer(props.isBulkOperation ? "bulk move" : "move")(props));

jest.mock("../services/api", () => ({
  accountsAPI: { getAccountById: jest.fn() },
  invoiceAPI: { getInvoiceListById: jest.fn() },
  esignAPI: { getSignatureById: jest.fn(), updateSubmitterStatus: jest.fn(), notifyAdmin: jest.fn() },
  accountDocsAPI: {
    clientListFoldersAndFiles: jest.fn(),
    removeNewTag: jest.fn(),
    viewDocument: jest.fn(),
    getApprovalById: jest.fn(),
    updateApprovalStatus: jest.fn(),
    updateStatus: jest.fn(),
    trashItem: jest.fn(),
    bulkTrashItems: jest.fn(),
    downloadItems: jest.fn(),
    setFolderReadOnly: jest.fn(),
    setFileReadOnly: jest.fn(),
  },
}));
const { accountsAPI, accountDocsAPI, invoiceAPI, esignAPI } = require("../services/api");
const DocsFolderTree = require("./DocsFolderTree").default;

const tree = () => [
  {
    type: "folder", name: "Tax", path: "Tax", meta: { uploadedBy: "Ana Patel" },
    children: [
      { type: "file", name: "Form 8879.pdf", path: "Tax/8879.pdf", meta: { signStatus: "pendingSignature", esignRequestId: "e1", uploadedBy: "Ana Patel" } },
      { type: "file", name: "Engagement summary.pdf", path: "Tax/summary.pdf", meta: { authStatus: "pendingApproval", approvalId: "a1", uploadedBy: "Ana Patel" } },
      { type: "file", name: "Invoice INV-1042.pdf", path: "Tax/inv.pdf", meta: { invoiceLock: ["i1"], lockInvoiceStatus: "pendingpayment" } },
      { type: "file", name: "W-2 2025.pdf", path: "Tax/w2.pdf", meta: { readOnly: true } },
      { type: "file", name: "Brokerage 1099.pdf", path: "Tax/1099.pdf", meta: { uploadedBy: "Jordan", newTags: [{ tagName: "New", isSystemTag: true, tagColour: "#2563eb" }] } },
      { type: "folder", name: "Receipts", path: "Tax/Receipts", meta: {}, children: [] },
    ],
  },
  { type: "folder", name: "Client Uploaded Documents", path: "Client Uploaded Documents", meta: {}, children: [] },
  {
    type: "folder", name: "Firm docs shared with client", path: "Firm docs shared with client", meta: {},
    children: [{ type: "file", name: "Engagement letter.pdf", path: "Firm docs shared with client/letter.pdf", meta: {} }],
  },
];

const renderPage = (url = "/document") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/document" element={<DocsFolderTree />} />
        <Route path="/trashDocs" element={<p>Trash page</p>} />
      </Routes>
    </MemoryRouter>,
  );

const rowOf = (path) => document.querySelector(`[data-doc-path="${CSS.escape(path)}"]`);

/** Opens a folder from the main list (old: expands it in place). */
const openFolder = async (path, name) => {
  await waitFor(() => expect(rowOf(path)).toBeTruthy());
  fireEvent.click(within(rowOf(path)).getByText(name));
};

const clickFile = (path, name) => fireEvent.click(within(rowOf(path)).getByText(name));

const openMenu = async (path, name) => {
  await waitFor(() => expect(rowOf(path)).toBeTruthy());
  const labelled = within(rowOf(path)).queryByRole("button", { name: `Actions for ${name}` });
  if (labelled) {
    fireEvent.keyDown(labelled, { key: "Enter" });
    return;
  }
  fireEvent.click(rowOf(path).querySelector('[id^="headlessui-popover-button"]'));
};
const menuItem = (name) =>
  waitFor(() => screen.queryByRole("menuitem", { name }) || screen.getByRole("button", { name }));
const isDisabled = (el) => el.disabled || el.getAttribute("aria-disabled") === "true" || el.hasAttribute("data-disabled");
const pickMenu = (el) => {
  if (el.getAttribute("role") === "menuitem") fireEvent.click(el);
  else fireEvent.click(el);
};

/** Ticks a row's checkbox. */
const tick = (path) => {
  const box = within(rowOf(path)).getByRole("checkbox");
  fireEvent.click(box);
};

/** Accepts a trash confirmation, whether the browser's or a dialog. */
const confirmTrash = async () => {
  const btn = await waitFor(() => {
    const b = screen.queryByRole("button", { name: /move to trash/i });
    if (!b && !window.confirm.mock.calls.length) throw new Error("no confirm yet");
    return b;
  });
  if (btn) fireEvent.click(btn);
};

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.setItem("accountId", "acc1");
  sessionStorage.setItem("email", "jordan@example.com");
  accountsAPI.getAccountById.mockResolvedValue({ data: { accountName: "Acme", adminUserId: { emailSyncEmail: "firm@x.com" } } });
  accountDocsAPI.clientListFoldersAndFiles.mockResolvedValue({ status: 200, data: { contents: tree() } });
  accountDocsAPI.viewDocument.mockResolvedValue({});
  accountDocsAPI.removeNewTag.mockResolvedValue({});
  accountDocsAPI.downloadItems.mockResolvedValue({ data: new Blob(["x"]) });
  window.open = jest.fn(() => ({}));
  window.confirm = jest.fn(() => true);
  window.alert = jest.fn();
});

describe("Documents page", () => {
  it("loads the client's tree for the signed-in account", async () => {
    renderPage();
    await waitFor(() => expect(rowOf("Tax")).toBeTruthy());
    expect(accountDocsAPI.clientListFoldersAndFiles).toHaveBeenCalledWith("acc1");
    expect(rowOf("Client Uploaded Documents")).toBeTruthy();
    expect(rowOf("Firm docs shared with client")).toBeTruthy();
  });

  it("opens a folder to show what is inside it", async () => {
    renderPage();
    await openFolder("Tax", "Tax");
    await waitFor(() => expect(rowOf("Tax/summary.pdf")).toBeTruthy());
    expect(within(rowOf("Tax/1099.pdf")).getByText("Brokerage 1099.pdf")).toBeInTheDocument();
  });

  it("opens the folder named in ?folder=", async () => {
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/summary.pdf")).toBeTruthy());
  });

  it("shows each document's status", async () => {
    // (the new page shows a status twice: under the name on phones, and in
    // its own column on wide screens)
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/8879.pdf")).toBeTruthy());
    expect(within(rowOf("Tax/8879.pdf")).getAllByText(/waiting for signature|needs signature/i)[0]).toBeInTheDocument();
    expect(within(rowOf("Tax/summary.pdf")).getAllByText(/waiting for approval|needs approval/i)[0]).toBeInTheDocument();
    expect(within(rowOf("Tax/inv.pdf")).getAllByText(/pending payment|needs payment/i)[0]).toBeInTheDocument();
    expect(within(rowOf("Tax/w2.pdf")).getByText("Sealed")).toBeInTheDocument();
  });

  it("opens a plain document in a new tab and records the view", async () => {
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/w2.pdf")).toBeTruthy());
    clickFile("Tax/w2.pdf", "W-2 2025.pdf");
    await waitFor(() => expect(window.open).toHaveBeenCalled());
    expect(window.open.mock.calls[0][0]).toMatch(/\/uploads\/accounts\/Tax\/w2\.pdf$/);
    expect(accountDocsAPI.viewDocument).toHaveBeenCalledWith({ filePath: "Tax/w2.pdf", accountId: "acc1", accountName: "Acme" });
  });

  it("bug: opens the tab before waiting on the server, so no popup blocker stops it", async () => {
    accountDocsAPI.viewDocument.mockReturnValue(new Promise(() => {}));
    accountDocsAPI.removeNewTag.mockReturnValue(new Promise(() => {}));
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/1099.pdf")).toBeTruthy());
    clickFile("Tax/1099.pdf", "Brokerage 1099.pdf");
    expect(window.open).toHaveBeenCalledTimes(1);
    expect(accountDocsAPI.removeNewTag).toHaveBeenCalledWith({ filePath: "Tax/1099.pdf" });
  });

  it("shows the invoice first for a document locked behind one", async () => {
    invoiceAPI.getInvoiceListById.mockResolvedValue({ data: { invoice: { _id: "i1", invoicenumber: "INV-1042", summary: { total: 120 } } } });
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/inv.pdf")).toBeTruthy());
    clickFile("Tax/inv.pdf", "Invoice INV-1042.pdf");
    expect(await screen.findByText("INV-1042")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pay Invoice" })).toBeInTheDocument();
    expect(window.open).not.toHaveBeenCalled();
  });

  it("opens the approval window for a document waiting on approval", async () => {
    accountDocsAPI.getApprovalById.mockResolvedValue({ data: { approval: { _id: "a1", filename: "Engagement summary.pdf", fileUrl: "https://f/uploads/accounts/Tax/summary.pdf" } } });
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/summary.pdf")).toBeTruthy());
    clickFile("Tax/summary.pdf", "Engagement summary.pdf");
    expect(await screen.findByRole("button", { name: /^approve( document)?$/i })).toBeInTheDocument();
    expect(accountDocsAPI.getApprovalById).toHaveBeenCalledWith("a1");
  });

  const openApproval = async () => {
    accountDocsAPI.getApprovalById.mockResolvedValue({ data: { approval: { _id: "a1", filename: "Engagement summary.pdf", fileUrl: "https://f/uploads/accounts/Tax/summary.pdf" } } });
    accountDocsAPI.updateApprovalStatus.mockResolvedValue({ data: {} });
    accountDocsAPI.updateStatus.mockResolvedValue({ data: { message: "Status updated" } });
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/summary.pdf")).toBeTruthy());
    clickFile("Tax/summary.pdf", "Engagement summary.pdf");
    await screen.findByRole("button", { name: /^approve( document)?$/i });
  };

  it("approves a document", async () => {
    await openApproval();
    fireEvent.click(screen.getByRole("button", { name: /^approve( document)?$/i }));
    await waitFor(() =>
      expect(accountDocsAPI.updateApprovalStatus).toHaveBeenCalledWith("a1", expect.objectContaining({ action: "approve", accountId: "acc1" })),
    );
    await waitFor(() =>
      expect(accountDocsAPI.updateStatus).toHaveBeenCalledWith(
        expect.objectContaining({ targetPath: "Tax/summary.pdf", status: { authStatus: "approvalCompleted" } }),
      ),
    );
  });

  it("disapproves a document with a reason", async () => {
    await openApproval();
    fireEvent.click(screen.getByRole("button", { name: /disapprove/i }));
    const box = await screen.findByRole("textbox");
    fireEvent.change(box, { target: { value: "Rent for October is missing" } });
    fireEvent.click(screen.getByRole("button", { name: /^submit$|send disapproval/i }));
    await waitFor(() =>
      expect(accountDocsAPI.updateApprovalStatus).toHaveBeenCalledWith(
        "a1",
        expect.objectContaining({ action: "cancel", description: expect.stringContaining("Rent for October is missing") }),
      ),
    );
    await waitFor(() =>
      expect(accountDocsAPI.updateStatus).toHaveBeenCalledWith(
        expect.objectContaining({
          targetPath: "Tax/summary.pdf",
          status: { authStatus: "canceledApproval", cancelReason: expect.stringContaining("Rent for October is missing") },
        }),
      ),
    );
  });

  it("keeps the approval window open when approving fails", async () => {
    await openApproval();
    accountDocsAPI.updateApprovalStatus.mockRejectedValue({ response: { status: 500, data: {} } });
    fireEvent.click(screen.getByRole("button", { name: /^approve( document)?$/i }));
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith(expect.stringMatching(/couldn.t approve/i)));
    expect(accountDocsAPI.updateStatus).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /^approve( document)?$/i })).toBeEnabled();
  });

  it("pays a locked document's invoice in the same window", async () => {
    invoiceAPI.getInvoiceListById.mockResolvedValue({ data: { invoice: { _id: "i1", invoicenumber: "INV-1042", summary: { total: 120 } } } });
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/inv.pdf")).toBeTruthy());
    clickFile("Tax/inv.pdf", "Invoice INV-1042.pdf");
    fireEvent.click(await screen.findByRole("button", { name: "Pay Invoice" }));
    expect(await screen.findByText("Pay form")).toBeInTheDocument();
  });

  it("opens the signing window when the client still has to sign", async () => {
    esignAPI.getSignatureById.mockResolvedValue({ data: { submitters: [{ email: "jordan@example.com", slug: "abc", completed_at: null }] } });
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/8879.pdf")).toBeTruthy());
    clickFile("Tax/8879.pdf", "Form 8879.pdf");
    expect(await screen.findByTestId("docuseal")).toHaveTextContent("https://docuseal.com/s/abc");
  });

  it("says plainly when a signature request no longer exists", async () => {
    esignAPI.getSignatureById.mockRejectedValue({ response: { status: 404, data: { error: "Signature record not found" } } });
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/8879.pdf")).toBeTruthy());
    clickFile("Tax/8879.pdf", "Form 8879.pdf");
    await waitFor(() =>
      expect(mockToast.info).toHaveBeenCalledWith(
        "This signature request is no longer available.",
        expect.objectContaining({ description: expect.stringMatching(/contact your firm/i) }),
      ),
    );
    expect(mockToast.error).not.toHaveBeenCalled();
    expect(screen.queryByTestId("docuseal")).toBeNull();
  });

  it("still reports other signature loading failures as errors", async () => {
    esignAPI.getSignatureById.mockRejectedValue({ response: { status: 500 } });
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/8879.pdf")).toBeTruthy());
    clickFile("Tax/8879.pdf", "Form 8879.pdf");
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Error loading signature request."));
  });

  it("offers only New folder on a top-level folder", async () => {
    renderPage();
    await openMenu("Tax", "Tax");
    expect(await menuItem("Create New Folder")).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Delete" }) || screen.queryByRole("button", { name: "Delete" })).toBeNull();
  });

  it("keeps a sealed document readable but not changeable", async () => {
    renderPage("/document?folder=Tax");
    await openMenu("Tax/w2.pdf", "W-2 2025.pdf");
    expect(isDisabled(await menuItem("Rename"))).toBe(true);
    expect(isDisabled(await menuItem("Move"))).toBe(true);
    expect(isDisabled(await menuItem("Delete"))).toBe(true);
    expect(isDisabled(await menuItem("Download"))).toBe(false);
  });

  it("gives files the firm shared no menu, only a download", async () => {
    renderPage("/document?folder=Firm%20docs%20shared%20with%20client");
    await waitFor(() => expect(rowOf("Firm docs shared with client/letter.pdf")).toBeTruthy());
    const row = rowOf("Firm docs shared with client/letter.pdf");
    expect(within(row).queryByRole("button", { name: /actions for/i })).toBeNull();
    expect(row.querySelector('[id^="headlessui-popover-button"]')).toBeNull();
    expect(within(row).getByRole("checkbox")).toBeDisabled();
  });

  it("moves a document to trash after the client confirms", async () => {
    accountDocsAPI.trashItem.mockResolvedValue({ data: { success: true, message: "Moved to trash" } });
    renderPage("/document?folder=Tax");
    await openMenu("Tax/1099.pdf", "Brokerage 1099.pdf");
    pickMenu(await menuItem("Delete"));
    await confirmTrash();
    await waitFor(() =>
      expect(accountDocsAPI.trashItem).toHaveBeenCalledWith({ targetPath: "Tax/1099.pdf", trashedBy: "Client", accountId: "acc1", accountName: "Acme" }),
    );
  });

  it("downloads a document from its menu", async () => {
    renderPage("/document?folder=Tax");
    await openMenu("Tax/1099.pdf", "Brokerage 1099.pdf");
    pickMenu(await menuItem("Download"));
    await waitFor(() => expect(accountDocsAPI.downloadItems).toHaveBeenCalledWith({ paths: "Tax/1099.pdf", accountId: "acc1", accountName: "Acme" }));
  });

  it("opens rename for the chosen document", async () => {
    renderPage("/document?folder=Tax");
    await openMenu("Tax/1099.pdf", "Brokerage 1099.pdf");
    pickMenu(await menuItem("Rename"));
    expect(await screen.findByRole("dialog", { name: "rename" })).toHaveTextContent("target:Tax/1099.pdf");
  });

  it("bug: Upload Folder in a folder's menu opens the folder upload", async () => {
    renderPage("/document?folder=Tax");
    await openMenu("Tax/Receipts", "Receipts");
    try {
      pickMenu(await menuItem("Upload Folder"));
    } catch (e) {
      // the old screen threw here
    }
    expect(await screen.findByRole("dialog", { name: "upload folder" })).toHaveTextContent("target:Tax/Receipts");
  });

  it("moves several selected items to trash at once", async () => {
    accountDocsAPI.bulkTrashItems.mockResolvedValue({ data: { success: true, trashedItems: ["Tax/1099.pdf"], failedItems: [] } });
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/1099.pdf")).toBeTruthy());
    tick("Tax/1099.pdf");
    expect(await screen.findByText(/1 item\(s\) selected/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^delete$/i }));
    await confirmTrash();
    await waitFor(() =>
      expect(accountDocsAPI.bulkTrashItems).toHaveBeenCalledWith({ targetPaths: ["Tax/1099.pdf"], trashedBy: "Client", accountId: "acc1", accountName: "Acme" }),
    );
  });

  it("bug: a failed refresh does not lose the open folder or the selection", async () => {
    accountDocsAPI.bulkTrashItems.mockResolvedValue({
      data: { success: true, trashedItems: [], failedItems: [{ path: "Tax/1099.pdf", error: "Not found" }] },
    });
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/1099.pdf")).toBeTruthy());
    accountDocsAPI.clientListFoldersAndFiles.mockRejectedValue(new Error("offline"));
    tick("Tax/1099.pdf");
    fireEvent.click(await screen.findByRole("button", { name: /^delete$/i }));
    await confirmTrash();
    await waitFor(() => expect(accountDocsAPI.clientListFoldersAndFiles).toHaveBeenCalledTimes(2));
    // let the failed refresh land before looking
    await new Promise((r) => setTimeout(r, 0));
    expect(rowOf("Tax/1099.pdf")).toBeTruthy();
    expect(screen.getByText(/1 item\(s\) selected/)).toBeInTheDocument();
  });

  it("bug: select all leaves out what the client cannot change", async () => {
    renderPage();
    await waitFor(() => expect(rowOf("Tax")).toBeTruthy());
    const header = screen.getAllByRole("checkbox").find((b) => !b.closest("[data-doc-path]"));
    fireEvent.click(header);
    expect(await screen.findByText(/2 item\(s\) selected/)).toBeInTheDocument();
  });

  it("bug: a bulk move refreshes this account's tree", async () => {
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/1099.pdf")).toBeTruthy());
    tick("Tax/1099.pdf");
    fireEvent.click(await screen.findByRole("button", { name: /^move$/i }));
    fireEvent.click(await screen.findByRole("button", { name: "finish bulk move" }));
    await waitFor(() => expect(accountDocsAPI.clientListFoldersAndFiles).toHaveBeenCalledTimes(2));
    expect(accountDocsAPI.clientListFoldersAndFiles).toHaveBeenLastCalledWith("acc1");
  });

  it("goes to Trash", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /trash/i }));
    expect(await screen.findByText("Trash page")).toBeInTheDocument();
  });
});

// New in the design: folder sidebar, breadcrumbs, list/grid and the
// "waiting for you" panel. These did not exist on the old screen.
describe("Documents page, new design", () => {
  it("lists what is waiting for the client's approval or signature", async () => {
    esignAPI.getSignatureById.mockResolvedValue({ data: { submitters: [{ email: "jordan@example.com", slug: "abc", completed_at: null }] } });
    accountDocsAPI.getApprovalById.mockResolvedValue({ data: { approval: { _id: "a1", filename: "Engagement summary.pdf", fileUrl: "https://f/uploads/accounts/Tax/summary.pdf" } } });
    renderPage();
    const panel = (await screen.findByRole("heading", { name: "Waiting for your approval or signature (2)" })).closest("section");
    expect(within(panel).getByText("Form 8879.pdf")).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole("button", { name: /review & sign/i }));
    expect(await screen.findByTestId("docuseal")).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole("button", { name: /review & approve/i }));
    await waitFor(() => expect(accountDocsAPI.getApprovalById).toHaveBeenCalledWith("a1"));
  });

  it("leaves a document out of the panel once this client has signed it", async () => {
    const t = tree();
    t[0].children[0].meta = { signStatus: "partiallySigned", esignRequestId: "e1", signers: [{ email: "jordan@example.com", signed: true }, { email: "sam@example.com", signed: false }] };
    accountDocsAPI.clientListFoldersAndFiles.mockResolvedValue({ status: 200, data: { contents: t } });
    renderPage();
    expect(await screen.findByRole("heading", { name: "Waiting for your approval or signature (1)" })).toBeInTheDocument();
  });

  it("opens folders from the sidebar and goes back up with the breadcrumbs", async () => {
    renderPage();
    const sidebar = await screen.findByRole("navigation", { name: "Folder tree" });
    await waitFor(() => expect(within(sidebar).getByRole("button", { name: "Tax" })).toBeInTheDocument());
    fireEvent.click(within(sidebar).getByRole("button", { name: "Tax" }));
    await waitFor(() => expect(rowOf("Tax/1099.pdf")).toBeTruthy());
    await openFolder("Tax/Receipts", "Receipts");
    expect(await screen.findByText("“Receipts” is empty")).toBeInTheDocument();
    const crumbs = screen.getByRole("navigation", { name: "Folder path" });
    fireEvent.click(within(crumbs).getByRole("button", { name: "Tax" }));
    await waitFor(() => expect(rowOf("Tax/1099.pdf")).toBeTruthy());
    fireEvent.click(within(crumbs).getByRole("button", { name: /all folders/i }));
    await waitFor(() => expect(rowOf("Client Uploaded Documents")).toBeTruthy());
  });

  it("switches between list and grid", async () => {
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/1099.pdf")).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: "Grid view" }));
    expect(screen.getByRole("button", { name: "Grid view" })).toHaveAttribute("aria-pressed", "true");
    expect(rowOf("Tax/1099.pdf").tagName).toBe("LI");
    clickFile("Tax/w2.pdf", "W-2 2025.pdf");
    await waitFor(() => expect(window.open).toHaveBeenCalled());
  });

  it("shows the firm's folder as read only", async () => {
    renderPage("/document?folder=Firm%20docs%20shared%20with%20client");
    expect(await screen.findByText(/shared with you by your firm/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /upload file/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /new folder/i })).toBeNull();
  });

  it("uploads into the folder being viewed", async () => {
    renderPage("/document?folder=Tax%2FReceipts");
    fireEvent.click(await screen.findByRole("button", { name: /upload file/i }));
    expect(await screen.findByRole("dialog", { name: "upload file" })).toHaveTextContent("target:Tax/Receipts");
  });

  it("clears the selection when another folder is opened", async () => {
    renderPage("/document?folder=Tax");
    await waitFor(() => expect(rowOf("Tax/1099.pdf")).toBeTruthy());
    tick("Tax/1099.pdf");
    expect(await screen.findByText(/1 item\(s\) selected/)).toBeInTheDocument();
    await openFolder("Tax/Receipts", "Receipts");
    await waitFor(() => expect(screen.queryByText(/item\(s\) selected/)).toBeNull());
  });

  it("tells the client when the documents could not be loaded", async () => {
    accountDocsAPI.clientListFoldersAndFiles.mockRejectedValue(new Error("offline"));
    renderPage();
    expect(await screen.findByText(/couldn’t load your documents/i)).toBeInTheDocument();
    accountDocsAPI.clientListFoldersAndFiles.mockResolvedValue({ status: 200, data: { contents: tree() } });
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    await waitFor(() => expect(rowOf("Tax")).toBeTruthy());
  });
});
