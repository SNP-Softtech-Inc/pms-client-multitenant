// Behaviour of the Settings page. Written against the old page first, then
// run unchanged against the restyled one: the look may change, this may not.
import React from "react";
import { formatUSDate } from "../lib/usDate"; // US date, local day (v1.51.0)
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import UserProfile from "./Settings";

const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn(), warning: jest.fn() };
jest.mock("../hooks/useToast", () => ({ useToast: () => mockToast }));
jest.mock("../hooks/useAutoRefresh", () => ({ useAutoRefresh: () => {} }));
jest.mock("./ProfilePictureUpload", () => (props) => (
  <p>
    photo upload: {props.accountId} {props.currentImage}
  </p>
));
jest.mock("../services/api", () => ({
  accountsAPI: { getAccountById: jest.fn() },
  contactsAPI: { getContactById: jest.fn(), updateContactWithoutPassword: jest.fn() },
}));
const { accountsAPI, contactsAPI } = require("../services/api");

const ACCOUNT = {
  accountName: "Acme Holdings LLC",
  clientType: "Business",
  companyName: "Acme Inc",
  createdAt: "2024-03-05T00:00:00Z",
  country: { name: "United States" },
  streetAddress: "1 Main St",
  city: "Dublin",
  state: "CA",
  postalCode: "94568",
  profilePicture: "pic.png",
};
const CONTACT = { firstName: "Jordan", middleName: "Q", lastName: "Lee", phoneNumbers: ["555-0100"] };

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  sessionStorage.setItem("accountId", "acc1");
  sessionStorage.setItem("email", "jordan@example.com");
  sessionStorage.setItem("user", JSON.stringify({ id: "u1", firstName: "Jo", lastName: "L" }));
  accountsAPI.getAccountById.mockResolvedValue({ data: ACCOUNT });
  contactsAPI.getContactById.mockResolvedValue({ data: { success: true, data: CONTACT } });
  contactsAPI.updateContactWithoutPassword.mockResolvedValue({ data: { success: true } });
});

test("loads the account and the signed-in contact and shows their details", async () => {
  render(<UserProfile />);
  expect(await screen.findByText("Acme Holdings LLC")).toBeInTheDocument();
  expect(accountsAPI.getAccountById).toHaveBeenCalledWith("acc1");
  expect(contactsAPI.getContactById).toHaveBeenCalledWith("u1");
  expect(await screen.findByText("Jordan Lee")).toBeInTheDocument();
  expect(screen.getByText("Q")).toBeInTheDocument();
  expect(screen.getByText("555-0100")).toBeInTheDocument();
  expect(screen.getAllByText("jordan@example.com").length).toBeGreaterThan(0);
  expect(screen.getByText("Business")).toBeInTheDocument();
  expect(screen.getByText("Acme Inc")).toBeInTheDocument();
  expect(screen.getByText("United States")).toBeInTheDocument();
  expect(screen.getByText("1 Main St, Dublin, CA, 94568")).toBeInTheDocument();
  expect(screen.getByText(formatUSDate("2024-03-05T00:00:00Z"))).toBeInTheDocument();
  expect(screen.getByText("photo upload: acc1 pic.png")).toBeInTheDocument();
});

test("shows the page title", async () => {
  render(<UserProfile />);
  expect(await screen.findByRole("heading", { level: 1, name: "Account Settings" })).toBeInTheDocument();
});

test("Edit Profile fills the form; Save sends the contact update and leaves edit mode", async () => {
  render(<UserProfile />);
  await screen.findByText("Jordan Lee");
  fireEvent.click(screen.getByRole("button", { name: /Edit Profile/ }));

  expect(screen.getByLabelText("First Name")).toHaveValue("Jordan");
  expect(screen.getByLabelText("Middle Name")).toHaveValue("Q");
  expect(screen.getByLabelText("Last Name")).toHaveValue("Lee");
  expect(screen.getByLabelText("Phone")).toHaveValue("555-0100");

  fireEvent.change(screen.getByLabelText("First Name"), { target: { value: "Jordy" } });
  fireEvent.change(screen.getByLabelText("Phone"), { target: { value: "" } });
  fireEvent.click(screen.getByRole("button", { name: /Save/ }));

  await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith("Profile updated successfully"));
  expect(contactsAPI.updateContactWithoutPassword).toHaveBeenCalledWith("u1", {
    firstName: "Jordy",
    middleName: "Q",
    lastName: "Lee",
    phoneNumbers: [],
  });
  expect(JSON.parse(sessionStorage.getItem("user"))).toMatchObject({ id: "u1", firstName: "Jordy", lastName: "Lee" });
  expect(screen.queryByLabelText("First Name")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Edit Profile/ })).toBeInTheDocument();
});

test("Cancel leaves edit mode without saving", async () => {
  render(<UserProfile />);
  await screen.findByText("Jordan Lee");
  fireEvent.click(screen.getByRole("button", { name: /Edit Profile/ }));
  fireEvent.click(screen.getByRole("button", { name: /Cancel/ }));
  expect(screen.queryByLabelText("First Name")).not.toBeInTheDocument();
  expect(contactsAPI.updateContactWithoutPassword).not.toHaveBeenCalled();
});

test("a failed save shows an error and stays in edit mode", async () => {
  contactsAPI.updateContactWithoutPassword.mockRejectedValue(new Error("nope"));
  render(<UserProfile />);
  await screen.findByText("Jordan Lee");
  fireEvent.click(screen.getByRole("button", { name: /Edit Profile/ }));
  fireEvent.click(screen.getByRole("button", { name: /Save/ }));
  await waitFor(() =>
    expect(mockToast.error).toHaveBeenCalledWith("Could not update your profile. Please try again.")
  );
  expect(screen.getByLabelText("First Name")).toBeInTheDocument();
});

test("email cannot be edited", async () => {
  render(<UserProfile />);
  await screen.findByText("Jordan Lee");
  fireEvent.click(screen.getByRole("button", { name: /Edit Profile/ }));
  expect(screen.getByText("Email (contact your firm to change)")).toBeInTheDocument();
  expect(screen.queryByLabelText(/Email/)).not.toBeInTheDocument();
});

test("an account load failure shows the error", async () => {
  accountsAPI.getAccountById.mockRejectedValue(new Error("down"));
  render(<UserProfile />);
  expect(await screen.findByText("Failed to fetch account information")).toBeInTheDocument();
});

// A request that answers only when the test says so.
const later = () => {
  let answer;
  const promise = new Promise((resolve) => {
    answer = resolve;
  });
  return { promise, answer: (value) => act(async () => answer(value)) };
};

test("shows a skeleton of the page, not a spinner or a blank page, while loading", async () => {
  const res = later();
  accountsAPI.getAccountById.mockReturnValue(res.promise);
  const { container } = render(<UserProfile />);
  expect(screen.getByRole("status", { name: "Loading your settings" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 1, name: "Account Settings" })).toBeInTheDocument();
  expect(container.querySelector(".animate-spin")).toBeNull(); // eslint-disable-line testing-library/no-node-access, testing-library/no-container
  await res.answer({ data: ACCOUNT });
  expect(await screen.findByText("Acme Holdings LLC")).toBeInTheDocument();
  expect(screen.queryByRole("status", { name: "Loading your settings" })).not.toBeInTheDocument();
});
