// New client design, phase 3: the sign-in screens get a new look, but each must
// validate, call the same API and go to the same place as before. These tests
// were written against the old screens first and pass on both.
import { TextEncoder, TextDecoder } from "util";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";

import { contactsAPI } from "../services/api";

// react-router v7 needs these, and jsdom does not provide them
global.TextEncoder = global.TextEncoder || TextEncoder;
global.TextDecoder = global.TextDecoder || TextDecoder;

// Create React App's Jest 27 does not read package "exports" (see Navbar.test.js)
jest.mock("react-router-dom", () => jest.requireActual("react-router-dom/dist/index.js"), { virtual: true });
jest.mock("react-router/dom", () => jest.requireActual("react-router/dist/development/dom-export.js"), { virtual: true });

jest.mock("../services/api", () => ({
  contactsAPI: {
    ContCtForgotPassword: jest.fn(),
    ContCtVerifyResetToken: jest.fn(),
    ContCtResetPassword: jest.fn(),
    verifyActivationToken: jest.fn(),
    activateAndSetPassword: jest.fn(),
  },
}));

const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn(), warning: jest.fn() };
jest.mock("../hooks/useToast", () => ({ useToast: () => mockToast }));

const mockAuth = {};
jest.mock("../context/Context", () => ({ useContactAuth: () => mockAuth }));

const { MemoryRouter, Routes, Route, useLocation } = require("react-router-dom");
const LoginPage = require("./Signin").default;
const ForgotPassword = require("./ForgotPassword").default;
const ResetPassword = require("./ResetPassword").default;
const UpdatePassword = require("./ActivateAccount").default;

function Landed() {
  const { pathname } = useLocation();
  return <p data-testid="landed">{pathname}</p>;
}

// Only the screen under test is mounted (at its App.js route); wherever it
// navigates to shows the "landed" marker with the path.
const SCREENS = [
  ["/login", LoginPage],
  ["/forgot-password", ForgotPassword],
  ["/reset-password/:token", ResetPassword],
  ["/updatepassword/:token", UpdatePassword],
];

function renderRoute(path) {
  const [pattern, Screen] = SCREENS.find(([p]) => path.startsWith(p.split("/:")[0]));
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={pattern} element={<Screen />} />
        <Route path="*" element={<Landed />} />
      </Routes>
    </MemoryRouter>
  );
}

const type = (el, value) => fireEvent.change(el, { target: { value } });
const STRONG = "Str0ng!pass";

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
  Object.assign(mockAuth, {
    login: jest.fn(),
    isAuthenticated: false,
    loading: false,
    setSelectedAccount: jest.fn(),
    accountId: null,
  });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

// ===================== Sign in =====================
describe("Sign in", () => {
  const fill = (email, password) => {
    type(screen.getByPlaceholderText("you@example.com"), email);
    type(screen.getByPlaceholderText("Enter your password"), password);
  };
  const submit = () => fireEvent.click(screen.getByRole("button", { name: /^Sign in/i }));

  it("checks the email and password before calling login", () => {
    renderRoute("/login");
    fill("not-an-email", "123");
    submit();
    expect(screen.getByText("Please enter a valid email address")).toBeInTheDocument();
    expect(screen.getByText("Password must be at least 6 characters")).toBeInTheDocument();
    expect(mockAuth.login).not.toHaveBeenCalled();
  });

  it("one account: logs in, selects it and goes Home", async () => {
    mockAuth.login.mockResolvedValue({ success: true, accounts: [{ _id: "a1", accountName: "Acme" }] });
    renderRoute("/login");
    fill("jo@example.com", "secret1");
    submit();
    expect(mockAuth.login).toHaveBeenCalledWith("jo@example.com", "secret1");
    await waitFor(() => expect(mockAuth.setSelectedAccount).toHaveBeenCalledWith("a1"));
    expect(await screen.findByTestId("landed")).toHaveTextContent("/home");
  });

  it("several accounts: asks which one, then selects it and goes Home", async () => {
    mockAuth.login.mockResolvedValue({
      success: true,
      accounts: [
        { _id: "a1", accountName: "Acme Holdings", clientType: "Business" },
        { _id: "a2", accountName: "Jordan Personal", clientType: "Individual" },
      ],
    });
    renderRoute("/login");
    fill("jo@example.com", "secret1");
    submit();
    expect(await screen.findByText("Jordan Personal")).toBeInTheDocument();
    expect(screen.getByText("Acme Holdings")).toBeInTheDocument();
    expect(mockAuth.setSelectedAccount).not.toHaveBeenCalled();

    const cont = screen.getByRole("button", { name: /Continue/ });
    expect(cont).toBeDisabled();
    fireEvent.click(screen.getByText("Jordan Personal"));
    expect(cont).toBeEnabled();
    fireEvent.click(cont);
    expect(mockAuth.setSelectedAccount).toHaveBeenCalledWith("a2");
    expect(mockToast.success).toHaveBeenCalledWith("Account selected successfully!");
    expect(screen.getByTestId("landed")).toHaveTextContent("/home");
  });

  it("Cancel closes the account choice without selecting", async () => {
    mockAuth.login.mockResolvedValue({
      success: true,
      accounts: [{ _id: "a1", accountName: "Acme Holdings" }, { _id: "a2", accountName: "Jordan Personal" }],
    });
    renderRoute("/login");
    fill("jo@example.com", "secret1");
    submit();
    await screen.findByText("Jordan Personal");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Jordan Personal")).not.toBeInTheDocument();
    expect(mockAuth.setSelectedAccount).not.toHaveBeenCalled();
  });

  it("shows the server's error when login fails", async () => {
    mockAuth.login.mockResolvedValue({ success: false, error: "Invalid credentials" });
    renderRoute("/login");
    fill("jo@example.com", "secret1");
    submit();
    expect(await screen.findByText("Invalid credentials")).toBeInTheDocument();
    expect(mockToast.error).toHaveBeenCalledWith("Invalid credentials");
  });

  it("links to Forgot password", () => {
    renderRoute("/login");
    fireEvent.click(screen.getByText("Forgot password?"));
    expect(screen.getByTestId("landed")).toHaveTextContent("/forgot-password");
  });

  it("already signed in with an account: goes straight Home", () => {
    Object.assign(mockAuth, { isAuthenticated: true, accountId: "a1" });
    renderRoute("/login");
    expect(screen.getByTestId("landed")).toHaveTextContent("/home");
  });
});

// ===================== Forgot password =====================
describe("Forgot password", () => {
  it("sends the email to the API and confirms", async () => {
    contactsAPI.ContCtForgotPassword.mockResolvedValue({});
    renderRoute("/forgot-password");
    type(screen.getByPlaceholderText("you@example.com"), "jo@example.com");
    fireEvent.click(screen.getByRole("button", { name: /Send Reset Instructions/i }));
    expect(await screen.findByText("Password reset instructions have been sent to your email.")).toBeInTheDocument();
    expect(contactsAPI.ContCtForgotPassword).toHaveBeenCalledWith({ email: "jo@example.com" });
  });

  it("shows the server's error", async () => {
    contactsAPI.ContCtForgotPassword.mockRejectedValue({ response: { data: { error: "No such contact" } } });
    renderRoute("/forgot-password");
    type(screen.getByPlaceholderText("you@example.com"), "jo@example.com");
    fireEvent.click(screen.getByRole("button", { name: /Send Reset Instructions/i }));
    expect(await screen.findByText("No such contact")).toBeInTheDocument();
  });

  it("goes back to login", () => {
    renderRoute("/forgot-password");
    fireEvent.click(screen.getByText("Back to Login"));
    expect(screen.getByTestId("landed")).toHaveTextContent("/login");
  });
});

// ===================== Reset password =====================
describe("Reset password", () => {
  const fill = (pw, confirm) => {
    type(screen.getByPlaceholderText("Enter new password"), pw);
    type(screen.getByPlaceholderText("Confirm new password"), confirm);
  };
  const submit = () => fireEvent.click(screen.getByRole("button", { name: /Reset Password/i }));

  it("an invalid link says so and offers a new one", async () => {
    contactsAPI.ContCtVerifyResetToken.mockRejectedValue(new Error("bad"));
    renderRoute("/reset-password/tok1");
    expect(await screen.findByText("Invalid or expired reset link. Please request a new password reset.")).toBeInTheDocument();
    expect(screen.getByText("Request New Reset Link")).toBeInTheDocument();
    expect(contactsAPI.ContCtVerifyResetToken).toHaveBeenCalledWith("tok1");
  });

  it("greets the contact, checks the passwords, then resets and returns to login", async () => {
    contactsAPI.ContCtVerifyResetToken.mockResolvedValue({ data: { user: { name: "Jordan" } } });
    contactsAPI.ContCtResetPassword.mockResolvedValue({});
    renderRoute("/reset-password/tok1");
    expect(await screen.findByText("Jordan")).toBeInTheDocument();

    fill(STRONG, STRONG + "x");
    submit();
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();

    fill("weakpass", "weakpass");
    expect(screen.getByText("Uppercase letter")).toBeInTheDocument();
    submit();
    expect(screen.getByText("Please ensure your password meets all the requirements below")).toBeInTheDocument();
    expect(contactsAPI.ContCtResetPassword).not.toHaveBeenCalled();

    jest.useFakeTimers();
    fill(STRONG, STRONG);
    submit();
    expect(contactsAPI.ContCtResetPassword).toHaveBeenCalledWith("tok1", { password: STRONG, confirmPassword: STRONG });
    expect(await screen.findByText("Password reset successfully! You can now login with your new password.")).toBeInTheDocument();
    act(() => jest.advanceTimersByTime(3000));
    expect(screen.getByTestId("landed")).toHaveTextContent("/login");
  });

  it("shows the server's error when the reset fails", async () => {
    contactsAPI.ContCtVerifyResetToken.mockResolvedValue({ data: { user: { name: "Jordan" } } });
    contactsAPI.ContCtResetPassword.mockRejectedValue({ response: { data: { message: "Link already used" } } });
    renderRoute("/reset-password/tok1");
    await screen.findByText("Jordan");
    fill(STRONG, STRONG);
    submit();
    expect(await screen.findByText("Link already used")).toBeInTheDocument();
  });
});

// ===================== Activate account (set password) =====================
describe("Activate account", () => {
  const fill = (pw, confirm) => {
    type(screen.getByPlaceholderText("Enter new password"), pw);
    type(screen.getByPlaceholderText("Confirm new password"), confirm);
  };
  const button = () => screen.getByRole("button", { name: /Set Password/i });

  it("an invalid link says so", async () => {
    contactsAPI.verifyActivationToken.mockRejectedValue(new Error("bad"));
    renderRoute("/updatepassword/act1");
    expect(await screen.findByText("Invalid or expired activation link. Please request a new one.")).toBeInTheDocument();
    expect(contactsAPI.verifyActivationToken).toHaveBeenCalledWith("act1");
  });

  it("enables Set Password only for a strong, matching password, then activates and returns to login", async () => {
    contactsAPI.verifyActivationToken.mockResolvedValue({ data: { contact: { name: "Jordan" } } });
    contactsAPI.activateAndSetPassword.mockResolvedValue({});
    renderRoute("/updatepassword/act1");
    expect(await screen.findByText("Jordan")).toBeInTheDocument();

    fill("weakpass", "weakpass");
    expect(button()).toBeDisabled();
    fill(STRONG, STRONG + "x");
    expect(button()).toBeDisabled();

    jest.useFakeTimers();
    fill(STRONG, STRONG);
    expect(button()).toBeEnabled();
    fireEvent.click(button());
    expect(contactsAPI.activateAndSetPassword).toHaveBeenCalledWith("act1", { password: STRONG });
    expect(await screen.findByText("Password set successfully. Redirecting...")).toBeInTheDocument();
    expect(mockToast.success).toHaveBeenCalledWith("Account activated successfully 🎉");
    act(() => jest.advanceTimersByTime(2000));
    expect(screen.getByTestId("landed")).toHaveTextContent("/login");
  });

  it("shows the server's error when activation fails", async () => {
    contactsAPI.verifyActivationToken.mockResolvedValue({ data: { contact: { name: "Jordan" } } });
    contactsAPI.activateAndSetPassword.mockRejectedValue({ response: { data: { error: "Already active" } } });
    renderRoute("/updatepassword/act1");
    await screen.findByText("Jordan");
    fill(STRONG, STRONG);
    fireEvent.click(button());
    expect(await screen.findByText("Already active")).toBeInTheDocument();
  });
});
