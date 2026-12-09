// New client design, phase 2: the top bar got a new look, but must load and do
// exactly what it did before - the menu from the sidebar API, the account from
// the account API, switching account, Settings and Logout.
import { TextEncoder, TextDecoder } from "util";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";

import { sidebarAPI, accountsAPI } from "./services/api";

// react-router v7 needs these, and jsdom does not provide them
global.TextEncoder = global.TextEncoder || TextEncoder;
global.TextDecoder = global.TextDecoder || TextDecoder;

// Create React App's Jest 27 does not read package "exports", and
// react-router-dom 7's "main" names a file it does not ship - that is what
// blocked render tests here. Point both router modules at their real CommonJS
// builds, for this test file only.
jest.mock("react-router-dom", () => jest.requireActual("react-router-dom/dist/index.js"), { virtual: true });
jest.mock("react-router/dom", () => jest.requireActual("react-router/dist/development/dom-export.js"), { virtual: true });

const { MemoryRouter, Routes, Route, useLocation } = require("react-router-dom");
const Navbar = require("./Navbar").default;

jest.mock("./services/api", () => ({
  sidebarAPI: { getSidebar: jest.fn() },
  accountsAPI: { getAccountById: jest.fn() },
}));

const mockLogout = jest.fn();
const mockSetSelectedAccount = jest.fn();
let mockAccounts = [];
jest.mock("./context/Context", () => ({
  useContactAuth: () => ({
    logout: mockLogout,
    accounts: mockAccounts,
    setSelectedAccount: mockSetSelectedAccount,
  }),
}));

afterEach(() => jest.restoreAllMocks());

const MENUS = [
  { _id: "m1", label: "Home", path: "/home", icon: "HomeFilledIcon" },
  { _id: "m2", label: "Documents", path: "/document", icon: "DescriptionIcon" },
  { _id: "m3", label: "Billing", path: "/billing", icon: "PaymentsIcon" },
];

function ShowPath() {
  const { pathname } = useLocation();
  return <p data-testid="path">{pathname}</p>;
}

function renderAt(path = "/home") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Navbar />
      <Routes>
        <Route path="*" element={<ShowPath />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  // Navbar logs the loaded account (logger prints in tests); keep the output clean
  jest.spyOn(console, "log").mockImplementation(() => {});
  sessionStorage.clear();
  sessionStorage.setItem("accountId", "acc1");
  sessionStorage.setItem("email", "client@example.com");
  mockAccounts = [
    { _id: "acc1", accountName: "Acme Holdings" },
    { _id: "acc2", accountName: "Personal" },
  ];
  sidebarAPI.getSidebar.mockResolvedValue({ data: MENUS });
  accountsAPI.getAccountById.mockResolvedValue({
    data: { accountName: "Acme Holdings" },
  });
});

it("loads the menu from the sidebar API and links each item to its path", async () => {
  renderAt();
  const nav = screen.getAllByRole("navigation", { name: "Main" })[0];
  const docs = await within(nav).findByRole("link", { name: /Documents/ });
  expect(docs).toHaveAttribute("href", "/document");
  expect(within(nav).getByRole("link", { name: /Billing/ })).toHaveAttribute("href", "/billing");
  expect(sidebarAPI.getSidebar).toHaveBeenCalledTimes(1);
});

it("marks the current page, including its sub-pages", async () => {
  renderAt("/billing/payments");
  const nav = screen.getAllByRole("navigation", { name: "Main" })[0];
  const billing = await within(nav).findByRole("link", { name: /Billing/ });
  expect(billing).toHaveAttribute("aria-current", "page");
  expect(within(nav).getByRole("link", { name: /Home/ })).not.toHaveAttribute("aria-current");
});

it("loads the open account by its id and shows its name", async () => {
  renderAt();
  expect(await screen.findByRole("button", { name: "Account menu for Acme Holdings" })).toBeInTheDocument();
  expect(accountsAPI.getAccountById).toHaveBeenCalledWith("acc1");
});

it("switches to another account and goes Home", async () => {
  renderAt("/billing");
  fireEvent.click(await screen.findByRole("button", { name: "Account menu for Acme Holdings" }));
  fireEvent.click(screen.getByRole("menuitem", { name: /Personal/ }));
  expect(mockSetSelectedAccount).toHaveBeenCalledWith("acc2");
  expect(screen.getByTestId("path")).toHaveTextContent("/home");
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

it("does nothing when the already open account is picked", async () => {
  renderAt("/billing");
  fireEvent.click(await screen.findByRole("button", { name: "Account menu for Acme Holdings" }));
  fireEvent.click(screen.getByRole("menuitem", { name: /Acme Holdings/ }));
  expect(mockSetSelectedAccount).not.toHaveBeenCalled();
  expect(screen.getByTestId("path")).toHaveTextContent("/billing");
});

it("hides Switch Account when the contact has one account", async () => {
  mockAccounts = [{ _id: "acc1", accountName: "Acme Holdings" }];
  renderAt();
  fireEvent.click(await screen.findByRole("button", { name: "Account menu for Acme Holdings" }));
  expect(screen.queryByText("Switch Account")).not.toBeInTheDocument();
});

it("Settings opens the settings page", async () => {
  renderAt();
  fireEvent.click(await screen.findByRole("button", { name: "Account menu for Acme Holdings" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Settings" }));
  expect(screen.getByTestId("path")).toHaveTextContent("/settings");
});

it("Logout calls the context's logout", async () => {
  renderAt();
  fireEvent.click(await screen.findByRole("button", { name: "Account menu for Acme Holdings" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Logout" }));
  expect(mockLogout).toHaveBeenCalledTimes(1);
});

it("the phone menu opens, lists the same pages, and closes after navigating", async () => {
  renderAt();
  await screen.findAllByRole("link", { name: /Documents/ });
  expect(screen.getAllByRole("navigation", { name: "Main" })).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
  expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
  // the phone panel is the second "Main" navigation, after the desktop one
  const panel = screen.getAllByRole("navigation", { name: "Main" })[1];
  fireEvent.click(within(panel).getByRole("link", { name: /Documents/ }));
  await waitFor(() => expect(screen.getAllByRole("navigation", { name: "Main" })).toHaveLength(1));
  expect(screen.getByTestId("path")).toHaveTextContent("/document");
});

it("Escape closes the account menu", async () => {
  renderAt();
  fireEvent.click(await screen.findByRole("button", { name: "Account menu for Acme Holdings" }));
  expect(screen.getByRole("menu")).toBeInTheDocument();
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

it("still shows the bar when the menu request fails", async () => {
  sidebarAPI.getSidebar.mockRejectedValue(new Error("network"));
  const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  renderAt();
  expect(await screen.findByRole("button", { name: "Account menu for Acme Holdings" })).toBeInTheDocument();
  expect(errorSpy).toHaveBeenCalledWith("Failed to fetch menu:", expect.any(Error));
});
