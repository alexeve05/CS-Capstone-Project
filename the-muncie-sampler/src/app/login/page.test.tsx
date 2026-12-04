import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "./page";

const { mockPush, mockReplace, mockUseSession, mockSignInEmail, mockSignUpEmail } = vi.hoisted(
  () => ({
    mockPush: vi.fn(),
    mockReplace: vi.fn(),
    mockUseSession: vi.fn(),
    mockSignInEmail: vi.fn(),
    mockSignUpEmail: vi.fn(),
  }),
);

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: mockUseSession,
    signIn: { email: mockSignInEmail },
    signUp: { email: mockSignUpEmail },
  },
}));

describe("LoginPage", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockReplace.mockReset();
    mockSignInEmail.mockReset();
    mockSignUpEmail.mockReset();
    mockUseSession.mockReturnValue({ data: null, isPending: false });
  });

  it("renders nothing while initial session check is pending", () => {
    mockUseSession.mockReturnValue({ data: null, isPending: true });
    const { container } = render(<LoginPage />);
    expect(container.firstChild).toBeNull();
  });

  it("redirects authenticated users to /account and renders nothing", () => {
    mockUseSession.mockReturnValue({
      data: { user: { id: "1", name: "Tester", email: "test@example.com" } },
      isPending: false,
    });
    const { container } = render(<LoginPage />);
    expect(container.firstChild).toBeNull();
    expect(mockReplace).toHaveBeenCalledWith("/account");
  });

  it("renders login form by default and toggles password visibility", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    expect(screen.getByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.queryByLabelText("Username")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  });

  it("switches between login and registration modes and clears errors", async () => {
    const user = userEvent.setup();
    mockSignInEmail.mockImplementation(async ({ fetchOptions }) => {
      fetchOptions.onError({ error: { message: "Invalid credentials" } });
    });

    render(<LoginPage />);

    await user.type(screen.getByLabelText("Email"), "user@example.com");
    await user.type(screen.getByLabelText("Password"), "wrongpass");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid credentials");

    await user.click(screen.getByRole("button", { name: "Create an account" }));

    expect(screen.getByRole("heading", { name: "Create an account" })).toBeInTheDocument();
    expect(screen.getByLabelText("Username")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign up" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(screen.getByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Username")).not.toBeInTheDocument();
  });

  it("validates username and password length in registration mode", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.click(screen.getByRole("button", { name: "Create an account" }));

    const emailInput = screen.getByLabelText("Email");
    const nameInput = screen.getByLabelText("Username");
    const passwordInput = screen.getByLabelText("Password");
    const form = emailInput.closest("form")!;

    await user.type(emailInput, "new@example.com");
    await user.type(nameInput, " ab ");
    await user.type(passwordInput, "12345678");

    expect(screen.getByText("Too short. Usernames need to be at least 3 characters.")).toBeInTheDocument();

    fireEvent.submit(form);
    expect(screen.getByRole("alert")).toHaveTextContent("Username must be at least 3 characters.");
    expect(mockSignUpEmail).not.toHaveBeenCalled();

    await user.clear(nameInput);
    await user.type(nameInput, "ValidUser");
    await user.clear(passwordInput);
    await user.type(passwordInput, "short");

    expect(screen.getByText("Too short. Passwords need to be at least 8 characters.")).toBeInTheDocument();

    fireEvent.submit(form);
    expect(screen.getByRole("alert")).toHaveTextContent("Password must be at least 8 characters.");
    expect(mockSignUpEmail).not.toHaveBeenCalled();
  });

  it("submits login credentials and redirects to /account on success", async () => {
    const user = userEvent.setup();
    mockSignInEmail.mockImplementation(async ({ fetchOptions }) => {
      fetchOptions.onSuccess();
    });

    render(<LoginPage />);

    await user.type(screen.getByLabelText("Email"), "band@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => {
      expect(mockSignInEmail).toHaveBeenCalledWith({
        email: "band@example.com",
        password: "password123",
        fetchOptions: expect.objectContaining({
          onSuccess: expect.any(Function),
          onError: expect.any(Function),
        }),
      });
      expect(mockPush).toHaveBeenCalledWith("/account");
    });
  });

  it("submits username on registration and redirects to /account on success", async () => {
    const user = userEvent.setup();
    mockSignUpEmail.mockImplementation(async ({ fetchOptions }) => {
      fetchOptions.onSuccess();
    });

    render(<LoginPage />);

    await user.click(screen.getByRole("button", { name: "Create an account" }));
    await user.type(screen.getByLabelText("Email"), "new@example.com");
    await user.type(screen.getByLabelText("Username"), "  MuncieBand  ");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Sign up" }));

    await waitFor(() => {
      expect(mockSignUpEmail).toHaveBeenCalledWith({
        email: "new@example.com",
        password: "password123",
        name: "MuncieBand",
        fetchOptions: expect.objectContaining({
          onSuccess: expect.any(Function),
          onError: expect.any(Function),
        }),
      });
      expect(mockPush).toHaveBeenCalledWith("/account");
    });
  });

  it("shows fallback error message when server error omits message and handles network errors", async () => {
    const user = userEvent.setup();
    mockSignInEmail.mockImplementationOnce(async ({ fetchOptions }) => {
      fetchOptions.onError({ error: {} });
    });

    render(<LoginPage />);

    await user.type(screen.getByLabelText("Email"), "user@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Something went wrong. Please try again.",
    );

    mockSignInEmail.mockRejectedValueOnce(new Error("Network down"));
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't reach the server. Check your connection and try again.",
    );
  });

  it("disables controls and ignores duplicate submit while request is pending", async () => {
    const user = userEvent.setup();
    let resolveRequest!: () => void;
    mockSignInEmail.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveRequest = resolve;
        }),
    );

    render(<LoginPage />);

    await user.type(screen.getByLabelText("Email"), "user@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    const submitBtn = screen.getByRole("button", { name: "Log in" });
    await user.click(submitBtn);

    expect(screen.getByRole("button", { name: "Please wait" })).toBeDisabled();
    expect(screen.getByLabelText("Email")).toBeDisabled();
    expect(screen.getByLabelText("Password")).toBeDisabled();

    fireEvent.submit(screen.getByLabelText("Email").closest("form")!);
    expect(mockSignInEmail).toHaveBeenCalledTimes(1);

    resolveRequest();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Log in" })).toBeEnabled();
    });
  });
});
