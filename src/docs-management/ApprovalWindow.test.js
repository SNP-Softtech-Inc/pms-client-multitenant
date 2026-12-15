// The approve / disapprove window (v1.46.0).
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import ApprovalWindow, { composeReason } from "./ApprovalWindow";

const doc = {
  _id: "a1",
  filename: "Engagement summary.pdf",
  fileUrl: "https://f/uploads/accounts/Tax/summary.pdf",
  description: "Please check the rent figures.",
};

const open = (props = {}) => {
  const handlers = { onApprove: jest.fn(), onDisapprove: jest.fn(), onClose: jest.fn() };
  render(<ApprovalWindow doc={doc} busy={false} {...handlers} {...props} />);
  return handlers;
};

describe("composeReason", () => {
  it("puts the quick reasons first, then the details", () => {
    expect(composeReason(["Information is missing"], "  October rent  ")).toBe("Information is missing. October rent");
    expect(composeReason([], "")).toBe("");
  });
});

describe("ApprovalWindow", () => {
  it("shows nothing without a document", () => {
    const { container } = render(<ApprovalWindow doc={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the document, the firm's note, a preview and an Open link", () => {
    open();
    expect(screen.getByRole("dialog", { name: "Review and approve" })).toBeInTheDocument();
    expect(screen.getByText("Engagement summary.pdf")).toBeInTheDocument();
    expect(screen.getByText("Please check the rent figures.")).toBeInTheDocument();
    expect(screen.getByTitle("Preview of Engagement summary.pdf")).toHaveAttribute("src", `${doc.fileUrl}#view=FitH`);
    const link = screen.getByRole("link", { name: "Open Engagement summary.pdf" });
    expect(link).toHaveAttribute("href", doc.fileUrl);
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });

  it("approves", () => {
    const h = open();
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(h.onApprove).toHaveBeenCalled();
  });

  it("closes with Not now and with Escape", () => {
    const h = open();
    fireEvent.click(screen.getByRole("button", { name: "Not now" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(h.onClose).toHaveBeenCalledTimes(2);
  });

  it("asks for a reason of at least 10 characters before disapproving", () => {
    const h = open();
    fireEvent.click(screen.getByRole("button", { name: "Disapprove" }));
    expect(screen.getByRole("dialog", { name: "Why are you disapproving?" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Send disapproval" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a reason or describe what needs to change.");

    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Too short" } });
    fireEvent.click(screen.getByRole("button", { name: "Send disapproval" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/at least 10 characters/);
    expect(h.onDisapprove).not.toHaveBeenCalled();
  });

  it("sends the quick reasons and the details together", () => {
    const h = open();
    fireEvent.click(screen.getByRole("button", { name: "Disapprove" }));
    const quick = screen.getByRole("button", { name: "Information is missing" });
    fireEvent.click(quick);
    expect(quick).toHaveAttribute("aria-pressed", "true");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "October rent" } });
    fireEvent.click(screen.getByRole("button", { name: "Send disapproval" }));
    expect(h.onDisapprove).toHaveBeenCalledWith("Information is missing. October rent");
  });

  it("goes back to the document from the reason step", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "Disapprove" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
  });

  it("can't be closed or answered twice while saving", () => {
    const h = open({ busy: true });
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Disapprove" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(h.onClose).not.toHaveBeenCalled();
  });
});
