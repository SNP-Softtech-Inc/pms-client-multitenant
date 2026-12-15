import {
  isFirmFolder,
  itemAtPath,
  folderChain,
  childrenAt,
  sortItems,
  isInsideFirm,
  isSelectable,
  itemsLabel,
  waitingFor,
  waitingForClient,
} from "./docsTree";

const tree = [
  {
    type: "folder", name: "Tax", path: "Tax", meta: {},
    children: [
      { type: "folder", name: "Receipts", path: "Tax/Receipts", meta: {}, children: [
        { type: "file", name: "b.pdf", path: "Tax/Receipts/b.pdf", meta: { authStatus: "pendingApproval", approvalId: "a1" } },
      ] },
      { type: "file", name: "a.pdf", path: "Tax/a.pdf", meta: { esignRequestId: "e1", signStatus: "pendingSignature" } },
    ],
  },
  { type: "folder", name: " Firm Docs Shared With Client ", path: "Firm", meta: {}, children: [] },
  { type: "folder", name: "Tax 2024", path: "Tax 2024", meta: {}, children: [] },
];

describe("docsTree", () => {
  it("recognises the firm's folder whatever its case or spacing", () => {
    expect(isFirmFolder(tree[1])).toBe(true);
    expect(isFirmFolder(tree[0])).toBe(false);
    expect(isFirmFolder({ type: "file", name: "Firm docs shared with client" })).toBe(false);
  });

  it("finds items and the folders above them", () => {
    expect(itemAtPath(tree, "Tax/Receipts/b.pdf").name).toBe("b.pdf");
    expect(itemAtPath(tree, "nope")).toBeNull();
    expect(folderChain(tree, "Tax/Receipts").map((f) => f.name)).toEqual(["Tax", "Receipts"]);
    expect(folderChain(tree, "")).toEqual([]);
    expect(folderChain(tree, "Tax/Missing")).toBeNull();
    // "Tax 2024" must not be read as inside "Tax"
    expect(folderChain(tree, "Tax 2024").map((f) => f.name)).toEqual(["Tax 2024"]);
  });

  it("lists a folder's contents, folders first", () => {
    expect(childrenAt(tree, null)).toBe(tree);
    expect(sortItems(childrenAt(tree, "Tax")).map((i) => i.name)).toEqual(["Receipts", "a.pdf"]);
    expect(childrenAt(tree, "Tax/a.pdf")).toEqual([]);
  });

  it("only lets the client select what they may change", () => {
    expect(isInsideFirm([tree[0], tree[1]])).toBe(true);
    expect(isSelectable(tree[0])).toBe(true);
    expect(isSelectable(tree[1])).toBe(false);
    expect(isSelectable({ type: "file", meta: { readOnly: true } })).toBe(false);
    expect(isSelectable({ type: "file", meta: {} }, true)).toBe(false);
  });

  it("counts a folder's items", () => {
    expect(itemsLabel(tree[0])).toBe("2 items");
    expect(itemsLabel(tree[0].children[0])).toBe("1 item");
    expect(itemsLabel(tree[1])).toBe("0 items");
  });

  it("knows what is waiting for the client", () => {
    const signed = { type: "file", meta: { esignRequestId: "e", signStatus: "partiallySigned", signers: [{ email: "Jo@X.com ", signed: true }] } };
    const notYet = { type: "file", meta: { esignRequestId: "e", signStatus: "partiallySigned", signers: [{ email: "jo@x.com", signed: false }] } };
    expect(waitingFor(signed, "jo@x.com")).toBeNull();
    expect(waitingFor(notYet, "jo@x.com")).toBe("signature");
    expect(waitingFor({ type: "file", meta: { authStatus: "pendingApproval" } })).toBeNull();
    expect(waitingFor({ type: "file", meta: { signStatus: "signatureCompleted", esignRequestId: "e" } })).toBeNull();

    const found = waitingForClient(tree, "jo@x.com");
    expect(found.map((w) => [w.item.name, w.kind, w.chain.map((f) => f.name).join("/")])).toEqual([
      ["b.pdf", "approval", "Tax/Receipts"],
      ["a.pdf", "signature", "Tax"],
    ]);
  });
});
