/* eslint-disable testing-library/no-node-access --
   file inputs have no role; they are reached with querySelector on both the
   old drawers and the new windows. Assertions use roles and text. */
// Behaviour of the Documents drawers (new folder, rename, upload file,
// upload folder, move). Written against the old drawers first, then run
// unchanged against the design's windows. "bug" / "change" tests failed on
// the old drawers on purpose: they are the fixes in this change.
import { TextEncoder, TextDecoder } from "util";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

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

const mockToast = Object.assign(jest.fn(), { success: jest.fn(), error: jest.fn(), warning: jest.fn(), info: jest.fn() });
jest.mock("../../hooks/useToast", () => ({ useToast: () => mockToast }));
jest.mock("sonner", () => ({ toast: mockToast, Toaster: () => null }));

// Zipping and the read check are not what is tested here. Plain functions,
// not jest.fn: CRA resets mock implementations before every test.
jest.mock("jszip", () =>
  class {
    file() {}
    generateAsync() {
      return Promise.resolve(new Blob(["zip"]));
    }
  },
);
jest.mock("../../lib/fileReadCheck", () => ({
  ...jest.requireActual("../../lib/fileReadCheck"),
  findUnreadableFiles: () => Promise.resolve([]),
}));

jest.mock("../../services/api", () => ({
  accountDocsAPI: {
    createFolder: jest.fn(),
    renameItem: jest.fn(),
    uploadFile: jest.fn(),
    uploadFolderZip: jest.fn(),
    uploadMultiFolderZip: jest.fn(),
    moveItem: jest.fn(),
    bulkMoveItems: jest.fn(),
  },
}));
const { accountDocsAPI } = require("../../services/api");
const CreateFolder = require("./CreteFolderDrawer").default;
const Rename = require("./RenameDrawer").default;
const UploadFile = require("./FileUploadDrawer").default;
const UploadFolder = require("./FolderUploadDrawer").default;
const Move = require("./MoveDrawer").default;

const tree = () => [
  {
    type: "folder", name: "Client Uploaded Documents", path: "Client Uploaded Documents", meta: {},
    children: [
      { type: "file", name: "a.pdf", path: "Client Uploaded Documents/a.pdf", meta: {} },
    ],
  },
  { type: "folder", name: "Firm docs shared with client", path: "Firm docs shared with client", meta: {}, children: [] },
  { type: "folder", name: "Sealed box", path: "Sealed box", meta: { readOnly: true }, children: [] },
  { type: "folder", name: "Tax", path: "Tax", meta: {}, children: [] },
];

/** Chooses a folder in the picker: a radio in the new windows, a row before. */
const pickFolder = (name) => {
  const radio = screen.queryByRole("radio", { name: new RegExp(`^${name}$`) });
  fireEvent.click(radio || screen.getByText(name, { exact: false, selector: "span, div" }));
};
const offered = (name) =>
  Boolean(screen.queryByRole("radio", { name: new RegExp(`^${name}$`) }) || screen.queryByText(name, { exact: false }));
const pickable = (name) => {
  const radio = screen.queryByRole("radio", { name: new RegExp(`^${name}$`) });
  return radio ? !radio.disabled : null;
};

const pdf = (name = "w2.pdf", size = 1000, type = "application/pdf") => {
  const f = new File(["x"], name, { type });
  Object.defineProperty(f, "size", { value: size });
  return f;
};

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.setItem("accountId", "acc1");
  window.alert = jest.fn();
});

describe("New folder", () => {
  const open = (props = {}) =>
    render(
      <CreateFolder isOpen onClose={props.onClose || jest.fn()} accountId="acc1" folderTree={tree()}
        fetchFolderTree={props.fetch || jest.fn()} selectedFolderForMenu={props.start || null} />,
    );

  it("creates the folder in the chosen place, then refreshes and closes", async () => {
    accountDocsAPI.createFolder.mockResolvedValue({ data: { metaData: { name: "Receipts" } } });
    const onClose = jest.fn();
    const fetch = jest.fn();
    open({ onClose, fetch, start: tree()[3] });
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Receipts" } });
    fireEvent.click(screen.getByRole("button", { name: /create folder/i }));
    await waitFor(() =>
      expect(accountDocsAPI.createFolder).toHaveBeenCalledWith({ name: "Receipts", parentPath: "Tax", accountId: "acc1" }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(fetch).toHaveBeenCalled();
  });

  it("can still create at the top level", async () => {
    accountDocsAPI.createFolder.mockResolvedValue({ data: { metaData: { name: "2026" } } });
    open();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "2026" } });
    fireEvent.click(screen.getByRole("button", { name: /create folder/i }));
    await waitFor(() =>
      expect(accountDocsAPI.createFolder).toHaveBeenCalledWith({ name: "2026", parentPath: "", accountId: "acc1" }),
    );
  });

  it("asks for a name before creating", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: /create folder/i }));
    expect(await screen.findByText(/name is required|enter a folder name/i)).toBeInTheDocument();
    expect(accountDocsAPI.createFolder).not.toHaveBeenCalled();
  });

  it("shows the server's reason when it fails", async () => {
    accountDocsAPI.createFolder.mockRejectedValue({ response: { data: { error: "Folder already exists" } } });
    open();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Tax" } });
    fireEvent.click(screen.getByRole("button", { name: /create folder/i }));
    expect(await screen.findByText(/Folder already exists/)).toBeInTheDocument();
  });

  it("bug: does not offer the firm's shared folder", () => {
    open();
    expect(offered("Tax")).toBe(true);
    expect(offered("Firm docs shared with client")).toBe(false);
  });

  it("change: a sealed folder cannot be chosen", () => {
    open();
    expect(pickable("Sealed box")).toBe(false);
  });
});

describe("Rename", () => {
  const item = { type: "file", name: "a.pdf", path: "Client Uploaded Documents/a.pdf", meta: {} };

  it("renames the item and refreshes", async () => {
    accountDocsAPI.renameItem.mockResolvedValue({ data: { message: "Renamed" } });
    const onClose = jest.fn();
    const fetch = jest.fn();
    render(<Rename isOpen onClose={onClose} fetchFolderTree={fetch} selectedFolderForMenu={item} />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveValue("a.pdf");
    fireEvent.change(input, { target: { value: "b.pdf" } });
    fireEvent.click(screen.getByRole("button", { name: /^rename$/i }));
    await waitFor(() =>
      expect(accountDocsAPI.renameItem).toHaveBeenCalledWith({ currentPath: "Client Uploaded Documents/a.pdf", newName: "b.pdf" }),
    );
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(onClose).toHaveBeenCalled();
  });

  it("says so when the rename fails", async () => {
    accountDocsAPI.renameItem.mockRejectedValue({ response: { data: { error: "Name taken" } } });
    render(<Rename isOpen onClose={jest.fn()} fetchFolderTree={jest.fn()} selectedFolderForMenu={item} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "b.pdf" } });
    fireEvent.click(screen.getByRole("button", { name: /^rename$/i }));
    await waitFor(() => expect(mockToast.error).toHaveBeenCalled());
    expect(await screen.findByText(/Name taken/)).toBeInTheDocument();
  });
});

describe("Upload file", () => {
  const open = (props = {}) =>
    render(
      <UploadFile isOpen onClose={props.onClose || jest.fn()} folderTree={tree()}
        fetchFolderTree={props.fetch || jest.fn()} selectedFolderForMenu={props.start === undefined ? tree()[3] : props.start} />,
    );
  const choose = (...files) => fireEvent.change(document.querySelector('input[type="file"]'), { target: { files } });
  const uploadButton = () => screen.getByRole("button", { name: /upload (files|\d+ files?)/i });

  it("uploads the chosen files to the chosen folder", async () => {
    accountDocsAPI.uploadFile.mockResolvedValue({ data: { message: "Files uploaded successfully" } });
    const onClose = jest.fn();
    const fetch = jest.fn();
    open({ onClose, fetch });
    choose(pdf("w2.pdf"), pdf("1099.pdf"));
    expect(await screen.findByText("w2.pdf", { exact: false })).toBeInTheDocument();
    fireEvent.click(uploadButton());
    await waitFor(() => expect(accountDocsAPI.uploadFile).toHaveBeenCalled());
    const [form, folder] = accountDocsAPI.uploadFile.mock.calls[0];
    expect(folder).toBe("Tax");
    expect(form.getAll("files").map((f) => f.name)).toEqual(["w2.pdf", "1099.pdf"]);
    expect(form.get("accountId")).toBe("acc1");
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(fetch).toHaveBeenCalled();
  });

  it("refuses files over 50 MB and audio or video", async () => {
    open();
    choose(pdf("huge.pdf", 51 * 1024 * 1024), pdf("song.mp3", 10, "audio/mpeg"), pdf("ok.pdf"));
    expect(await screen.findByText("ok.pdf", { exact: false })).toBeInTheDocument();
    accountDocsAPI.uploadFile.mockResolvedValue({ data: {} });
    fireEvent.click(uploadButton());
    await waitFor(() => expect(accountDocsAPI.uploadFile).toHaveBeenCalled());
    expect(accountDocsAPI.uploadFile.mock.calls[0][0].getAll("files").map((f) => f.name)).toEqual(["ok.pdf"]);
  });

  it("bug: does not offer the firm's shared folder", () => {
    open({ start: null });
    expect(offered("Tax")).toBe(true);
    expect(offered("Firm docs shared with client")).toBe(false);
  });

  it("change: a sealed folder cannot be chosen", () => {
    open({ start: null });
    expect(pickable("Sealed box")).toBe(false);
  });
});

describe("Upload folder", () => {
  const open = (props = {}) =>
    render(
      <UploadFolder isOpen onClose={props.onClose || jest.fn()} folderTree={tree()}
        fetchFolderTree={props.fetch || jest.fn()} selectedFolderForMenu={tree()[3]} />,
    );

  it("zips the chosen folder and uploads it under the chosen folder", async () => {
    accountDocsAPI.uploadFolderZip.mockResolvedValue({ data: {} });
    const onClose = jest.fn();
    open({ onClose });
    const f = pdf("q1.pdf");
    Object.defineProperty(f, "webkitRelativePath", { value: "Reports/q1.pdf" });
    fireEvent.change(document.querySelector("input[webkitdirectory]"), { target: { files: [f] } });
    expect(await screen.findByText("Reports")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /upload (folder|\d+ folders?)/i }));
    await waitFor(() => expect(accountDocsAPI.uploadFolderZip).toHaveBeenCalled());
    const form = accountDocsAPI.uploadFolderZip.mock.calls[0][0];
    expect(form.get("folderName")).toBe("Reports");
    expect(form.get("folderPath")).toBe("Tax/Reports");
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("bug: does not offer the firm's shared folder", () => {
    open();
    expect(offered("Firm docs shared with client")).toBe(false);
  });
});

// bug: the old Move drawer defaulted selectedPaths to a new [] on every
// render and set its source list from it in an effect, so with one item it
// re-rendered for ever (the single-item tests below hung on it).
describe("Move", () => {
  const file = { type: "file", name: "a.pdf", path: "Client Uploaded Documents/a.pdf", meta: {} };

  it("moves one item to the chosen folder", async () => {
    accountDocsAPI.moveItem.mockResolvedValue({ data: { message: "Moved" } });
    const fetch = jest.fn();
    render(<Move isOpen onClose={jest.fn()} folderTree={tree()} fetchFolderTree={fetch} selectedFolderForMenu={file} />);
    pickFolder("Tax");
    fireEvent.click(screen.getByRole("button", { name: /move (items|here)/i }));
    await waitFor(() =>
      expect(accountDocsAPI.moveItem).toHaveBeenCalledWith({ sourcePath: "Client Uploaded Documents/a.pdf", destinationPath: "Tax" }),
    );
    await waitFor(() => expect(fetch).toHaveBeenCalled());
  });

  it("moves several items at once", async () => {
    accountDocsAPI.bulkMoveItems.mockResolvedValue({ data: { message: "Moved" } });
    const done = jest.fn();
    render(
      <Move isOpen onClose={jest.fn()} folderTree={tree()} fetchFolderTree={jest.fn()} isBulkOperation
        selectedPaths={["Client Uploaded Documents/a.pdf", "Tax"]} onMoveComplete={done} />,
    );
    pickFolder("Client Uploaded Documents");
    fireEvent.click(screen.getByRole("button", { name: /move (items|here)/i }));
    await waitFor(() =>
      expect(accountDocsAPI.bulkMoveItems).toHaveBeenCalledWith({ paths: ["Client Uploaded Documents/a.pdf", "Tax"], targetPath: "Client Uploaded Documents" }),
    );
    expect(done).toHaveBeenCalledWith("Client Uploaded Documents");
  });

  it("does not move a folder into itself", () => {
    render(<Move isOpen onClose={jest.fn()} folderTree={tree()} fetchFolderTree={jest.fn()} selectedFolderForMenu={tree()[3]} />);
    pickFolder("Tax");
    expect(screen.getByRole("button", { name: /move (items|here)/i })).toBeDisabled();
  });

  it("bug: does not offer the firm's shared folder", () => {
    render(<Move isOpen onClose={jest.fn()} folderTree={tree()} fetchFolderTree={jest.fn()} selectedFolderForMenu={file} />);
    expect(offered("Firm docs shared with client")).toBe(false);
  });
});
