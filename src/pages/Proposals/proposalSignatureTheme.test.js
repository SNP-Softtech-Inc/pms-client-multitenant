// A drawn signature is a black-on-transparent PNG. On the dark theme it must
// be shown light (inverted on screen only); the saved image stays black so
// PDFs and light mode are unchanged.
import React from "react";
import { render, screen } from "@testing-library/react";

jest.mock("axios", () => ({ __esModule: true, default: {} }));
jest.mock("../../services/api", () => ({ proposalAPI: {} }));
// One stable object, like the real hook (a new one each render loops effects).
jest.mock("../../hooks/useToast", () => {
  const toast = { success() {}, error() {}, warning() {}, info() {} };
  return { useToast: () => toast };
});
jest.mock("react-signature-canvas", () => {
  const React = require("react");
  return React.forwardRef(({ penColor, canvasProps }, ref) => (
    <canvas data-testid="signature-pad" data-pen={penColor} {...canvasProps} />
  ));
});

const ProposalPreviewDialog = require("./ProposalPreviewDialog").default;

const base = {
  _id: "p1",
  general: { proposalName: "Engagement Letter", signatureEnabled: true },
};

test("a saved drawn signature is inverted on dark mode only, on a themed card", () => {
  render(
    <ProposalPreviewDialog
      open
      handleClose={() => {}}
      proposal={{ ...base, status: "Signed", signedAt: "2026-10-23T08:58:46Z", signature: "data:image/png;base64,AAAA" }}
    />
  );
  const img = screen.getByAltText("signature");
  expect(img).toHaveClass("dark:invert");
  // the card behind it must not be inverted with it
  expect(img).not.toHaveClass("bg-card");
  expect(img.parentElement).toHaveClass("bg-card");
});

test("the drawing pad shows the ink light on dark mode but still saves black", () => {
  render(<ProposalPreviewDialog open handleClose={() => {}} proposal={{ ...base, status: "Pending" }} />);
  const pad = screen.getByTestId("signature-pad");
  expect(pad).toHaveAttribute("data-pen", "black");
  expect(pad).toHaveClass("dark:invert");
});
