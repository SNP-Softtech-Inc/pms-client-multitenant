// The organizer window must follow the theme: on dark mode a hard-coded white
// panel left un-coloured text (section title, plain editor text, options)
// white-on-white, and editor HTML with inline black text would vanish on a
// dark panel. These check the window uses theme colours, not fixed ones.
import React from "react";
import { render, screen } from "@testing-library/react";

jest.mock("../../services/api", () => {
  const ok = () => Promise.resolve({ data: {} });
  return {
    organizerAPI: { updateOrganizerAccountWise: ok, completeAndNotifyOrganizer: ok },
    accountsAPI: { getAccountById: () => Promise.resolve({ data: { accountName: "Acme" } }) },
    docAPI: {},
    authAPI: {},
    accountDocsAPI: { clientListFoldersAndFiles: () => Promise.resolve({ data: { contents: [] } }) },
  };
});
// One stable object, like the real hook (a new one each render loops effects).
jest.mock("../../hooks/useToast", () => {
  const toast = { success() {}, error() {}, warning() {}, info() {} };
  return { useToast: () => toast };
});
jest.mock("./FileUploadDrawer", () => () => null);

const OrganizerDialog = require("./OrganizerDialog").default;

const ORGANIZER = {
  _id: "o1",
  organizerName: "2025 Individual Tax Organizer",
  issealed: false,
  sections: [
    {
      id: "s1",
      text: "Personal information",
      formElements: [
        { id: 1, type: "Text Editor", text: '<p><span style="color: rgb(0,0,0)">Black editor text</span></p>' },
        { id: 2, type: "Free Entry", text: "Full legal name" },
      ],
    },
  ],
};

const FIXED_NEUTRALS = /\b(bg-white|text-gray-[4-9]00|bg-gray-(50|100|200)|border-gray-[23]00)\b/;

const renderDialog = () =>
  render(<OrganizerDialog open handleClose={() => {}} organizer={ORGANIZER} />);

test("the window and its fields use theme colours, not fixed light ones", () => {
  const { container } = renderDialog();
  const title = screen.getByRole("heading", { name: "2025 Individual Tax Organizer" });
  const offenders = [...container.querySelectorAll("[class]")]
    .map((el) => el.getAttribute("class"))
    .filter((c) => FIXED_NEUTRALS.test(c));
  expect(offenders).toEqual([]);
  expect(title.closest(".bg-card")).not.toBeNull();
  expect(title.closest(".text-foreground")).not.toBeNull();
});

test("editor text with an inline dark colour is marked for dark mode", () => {
  renderDialog();
  expect(screen.getByText("Black editor text")).toHaveAttribute("data-ink", "dark");
});
