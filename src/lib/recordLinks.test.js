import fs from "fs";
import path from "path";
import {
  isPlainLeftClick,
  ancestorPaths,
  withQuery,
  opensDirectly,
} from "./recordLinks";
import { previewUrl, isOfficeFile, officeViewerUrl } from "./filePreview";

describe("isPlainLeftClick", () => {
  it("is true only for an unmodified left click", () => {
    expect(isPlainLeftClick({ button: 0 })).toBe(true);
    expect(isPlainLeftClick({ button: 0, ctrlKey: true })).toBe(false);
    expect(isPlainLeftClick({ button: 0, metaKey: true })).toBe(false);
    expect(isPlainLeftClick({ button: 0, shiftKey: true })).toBe(false);
    expect(isPlainLeftClick({ button: 1 })).toBe(false);
    expect(isPlainLeftClick(null)).toBe(false);
  });
});

describe("ancestorPaths", () => {
  it("lists every folder from the top down", () => {
    expect(ancestorPaths("acc/Firm docs/E-File")).toEqual([
      "acc",
      "acc/Firm docs",
      "acc/Firm docs/E-File",
    ]);
    expect(ancestorPaths("")).toEqual([]);
  });
});

describe("withQuery", () => {
  it("encodes the value", () => {
    expect(withQuery("/client/document", "folder", "a b/c&d")).toBe(
      "/client/document?folder=a%20b%2Fc%26d",
    );
  });
});

describe("opensDirectly", () => {
  it("is true for an ordinary document", () => {
    expect(opensDirectly({})).toBe(true);
    expect(opensDirectly(undefined)).toBe(true);
    expect(opensDirectly({ signStatus: "signed", esignRequestId: "x" })).toBe(true);
  });

  it("is false while an invoice lock, approval or signature comes first", () => {
    expect(opensDirectly({ invoiceLock: ["inv1"] })).toBe(false);
    expect(opensDirectly({ authStatus: "pendingApproval", approvalId: "a" })).toBe(false);
    expect(opensDirectly({ esignRequestId: "e", signStatus: "pendingSignature" })).toBe(false);
    expect(opensDirectly({ esignRequestId: "e", signStatus: "partiallySigned" })).toBe(false);
  });
});

describe("previewUrl", () => {
  const url = "https://example.test/uploads/accounts/acc/Book 1.xlsx";

  it("sends Excel and Word through the Office viewer", () => {
    expect(isOfficeFile("Book 1.XLSX")).toBe(true);
    expect(previewUrl(url, "Book 1.xlsx")).toBe(officeViewerUrl(url));
    expect(previewUrl(url, "Letter.docx")).toContain("view.officeapps.live.com");
  });

  it("opens what a browser shows as it is", () => {
    expect(previewUrl("https://x/a.pdf", "a.pdf")).toBe("https://x/a.pdf");
    expect(previewUrl("https://x/a.png", "a.png")).toBe("https://x/a.png");
  });

  it("is null for files that can only download", () => {
    expect(previewUrl("https://x/a.zip", "a.zip")).toBeNull();
    expect(previewUrl("", "a.pdf")).toBeNull();
  });
});

// Render tests are blocked in this repo, so the wiring is checked in the source.
const liveCode = (src) =>
  src
    .split(/\r?\n/)
    .filter((l) => !l.trim().startsWith("//"))
    .join("\n");
const tree = liveCode(
  fs.readFileSync(path.join(__dirname, "../docs-management/DocsFolderTree.js"), "utf8"),
);

describe("Documents tree wiring", () => {
  it("uses the shared helpers", () => {
    expect(tree).toMatch(/from "\.\.\/lib\/recordLinks"/);
    expect(tree).toMatch(/from "\.\.\/lib\/filePreview"/);
  });

  it("renders file and folder names as links", () => {
    expect(tree).toContain("opensDirectly(meta)");
    expect(tree).toMatch(/href=\{fileHref\}/);
    expect(tree).toMatch(/href=\{folderHref\}/);
    expect(tree).toContain("isPlainLeftClick(e)");
  });

  it("no longer has the row's Open in new tab arrow", () => {
    expect(tree).not.toMatch(/aria-label="Open in new tab"/);
  });

  it("opens Office files in the viewer instead of downloading them", () => {
    expect(tree).toContain("previewUrl(fileUrl, fileName)");
  });

  it("expands the folder named in ?folder=", () => {
    expect(tree).toContain('searchParams.get("folder")');
    expect(tree).toContain("ancestorPaths(");
  });
});
